import { expect, test, type APIRequestContext } from "@playwright/test";

// Valid minimal WebM EBML header (1A 45 DF A3) padded to >= 64 bytes.
const VALID_WEBM_BASE64 = Buffer.concat([
  Buffer.from([0x1a, 0x45, 0xdf, 0xa3]),
  Buffer.alloc(96, 0x01),
]).toString("base64");

function makeTestIp(): string {
  return `10.26.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

async function signInApi(request: APIRequestContext, testIp: string): Promise<void> {
  const phone = makeTestPhone();
  const reqRes = await request.post("/api/auth/request-otp", {
    headers: { "X-Forwarded-For": testIp },
    data: { phone },
  });
  expect(reqRes.status()).toBe(200);
  const { devOtp } = (await reqRes.json()) as { devOtp?: string };
  expect(devOtp).toMatch(/^\d{6}$/);

  const verifyRes = await request.post("/api/auth/verify-otp", {
    headers: { "X-Forwarded-For": testIp },
    data: { phone, code: devOtp },
  });
  expect(verifyRes.status()).toBe(200);
}

test.describe("Voice prompt recording & server transcription (<=60s)", () => {
  test("backend enforces auth, origin, empty rejection, 60s cap, MIME, and magic bytes", async ({
    request,
  }) => {
    const testIp = makeTestIp();

    const csrfRes = await request.post("/api/ai/transcribe", {
      headers: { Origin: "https://evil.example", "X-Forwarded-For": testIp },
      data: { mimeType: "audio/webm", dataBase64: VALID_WEBM_BASE64, durationSeconds: 3 },
    });
    expect(csrfRes.status()).toBe(403);
    expect(csrfRes.headers()["cache-control"]).toContain("no-store");

    const unauthRes = await request.post("/api/ai/transcribe", {
      headers: { "X-Forwarded-For": testIp },
      data: { mimeType: "audio/webm", dataBase64: VALID_WEBM_BASE64, durationSeconds: 3 },
    });
    expect(unauthRes.status()).toBe(401);
    expect(unauthRes.headers()["x-ratelimit-limit"]).toBe("30");
    expect(unauthRes.headers()["cache-control"]).toContain("no-store");

    const unauthVoiceRes = await request.get("/api/ai/voice/nonexistent-id", {
      headers: { "X-Forwarded-For": testIp },
    });
    expect(unauthVoiceRes.status()).toBe(401);
    expect(unauthVoiceRes.headers()["cache-control"]).toContain("no-store");

    await signInApi(request, testIp);

    const emptyRes = await request.post("/api/ai/transcribe", {
      headers: { "X-Forwarded-For": testIp },
      data: { mimeType: "audio/webm", dataBase64: "", durationSeconds: 1 },
    });
    expect(emptyRes.status()).toBe(400);

    const tinyRes = await request.post("/api/ai/transcribe", {
      headers: { "X-Forwarded-For": testIp },
      data: {
        mimeType: "audio/webm",
        dataBase64: Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x00, 0x00]).toString("base64"),
        durationSeconds: 1,
      },
    });
    expect(tinyRes.status()).toBe(400);

    const overLimitRes = await request.post("/api/ai/transcribe", {
      headers: { "X-Forwarded-For": testIp },
      data: { mimeType: "audio/webm", dataBase64: VALID_WEBM_BASE64, durationSeconds: 75 },
    });
    expect(overLimitRes.status()).toBe(400);

    const badMimeRes = await request.post("/api/ai/transcribe", {
      headers: { "X-Forwarded-For": testIp },
      data: { mimeType: "audio/x-evil", dataBase64: VALID_WEBM_BASE64, durationSeconds: 3 },
    });
    expect(badMimeRes.status()).toBe(400);

    const spoofRes = await request.post("/api/ai/transcribe", {
      headers: { "X-Forwarded-For": testIp },
      data: {
        mimeType: "audio/webm",
        dataBase64: Buffer.alloc(96, 0x41).toString("base64"),
        durationSeconds: 3,
      },
    });
    expect(spoofRes.status()).toBe(400);

    const missingVoiceRes = await request.get("/api/ai/voice/nonexistent-id", {
      headers: { "X-Forwarded-For": testIp },
    });
    expect(missingVoiceRes.status()).toBe(404);
    expect(missingVoiceRes.headers()["cache-control"]).toContain("no-store");
  });

  test("mic inside input rejects empty clips and fills transcript into input before sending", async ({
    page,
    context,
  }) => {
    test.setTimeout(45_000);
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": makeTestIp() });

    await page.addInitScript(() => {
      let recordingCall = 0;
      const fakeTrack = { stop: () => {} };
      const fakeStream = { getTracks: () => [fakeTrack] };

      Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: {
          getUserMedia: async () => fakeStream,
        },
      });

      class MockMediaRecorder {
        static isTypeSupported(mime: string) {
          return mime === "audio/webm;codecs=opus";
        }
        state: "inactive" | "recording" = "inactive";
        mimeType = "audio/webm;codecs=opus";
        ondataavailable: ((e: { data: Blob }) => void) | null = null;
        onstop: (() => void) | null = null;
        onerror: (() => void) | null = null;
        private callIndex: number;

        constructor() {
          recordingCall += 1;
          this.callIndex = recordingCall;
        }

        start() {
          this.state = "recording";
        }

        stop() {
          if (this.state === "inactive") return;
          this.state = "inactive";
          // First recording simulates an empty clip; second produces a valid WebM clip.
          if (this.callIndex === 1) {
            this.ondataavailable?.({ data: new Blob([], { type: "audio/webm" }) });
          } else {
            const bytes = new Uint8Array(128);
            bytes.set([0x1a, 0x45, 0xdf, 0xa3], 0);
            this.ondataavailable?.({ data: new Blob([bytes], { type: "audio/webm" }) });
          }
          this.onstop?.();
        }
      }

      Object.defineProperty(window, "MediaRecorder", {
        configurable: true,
        value: MockMediaRecorder,
      });
    });

    await page.route("**/api/ai/threads*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, threads: [] }),
      }),
    );

    const transcribeState = { count: 0, mimeType: "", dataLength: 0, durationSeconds: 0 };
    await page.route("**/api/ai/transcribe", async (route) => {
      const payload = route.request().postDataJSON() as {
        mimeType: string;
        dataBase64: string;
        durationSeconds: number;
      };
      transcribeState.count += 1;
      transcribeState.mimeType = payload.mimeType;
      transcribeState.dataLength = payload.dataBase64.length;
      transcribeState.durationSeconds = payload.durationSeconds;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          transcript: "My tomato leaves have dark spots.",
          model: "gemini-3.5-flash-lite",
        }),
      });
    });

    const chatState = { count: 0, lastMessage: "" };
    await page.route("**/api/ai/chat", async (route) => {
      const payload = route.request().postDataJSON() as { message: string };
      chatState.count += 1;
      chatState.lastMessage = payload.message;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          threadId: "voice-thread-1",
          threadTitle: "Tomato dark spots",
          reply: "1. Remove the spotted leaves first.\n2. Water the soil, not the leaves.",
        }),
      });
    });

    const phone = makeTestPhone();
    await page.goto("/auth");
    const sendBtn = page.getByRole("button", { name: "Send 6-Digit SMS Code" });
    await expect(async () => {
      await page.getByLabel("Mobile phone number").fill(phone);
      await expect(sendBtn).toBeEnabled();
    }).toPass();
    await sendBtn.click();

    const otpCode = (await page.getByTestId("dev-otp-code").textContent())?.trim() ?? "";
    await page.getByLabel("6-digit SMS code").fill(otpCode);
    await page.getByRole("button", { name: "Verify & Continue" }).click();
    await expect(page).toHaveURL("/onboarding", { timeout: 15_000 });

    const nameInput = page.getByLabel("Your name");
    const stateInput = page.getByLabel("State");
    const lgaInput = page.getByLabel("Local Government Area (LGA)");
    const continueBtn = page.getByRole("button", { name: "Continue to FarmPulse" });
    await expect(async () => {
      await nameInput.fill("");
      await nameInput.fill("Ibrahim Danjuma");
      await stateInput.fill("");
      await stateInput.fill("Kaduna");
      await lgaInput.fill("");
      await lgaInput.fill("Sabon Gari");
      await expect(continueBtn).toBeEnabled({ timeout: 2_000 });
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    // Confirm mic button is rendered inside the chat input field wrapper.
    const wrapper = page.getByTestId("chat-input-wrapper");
    await expect(wrapper.getByRole("textbox", { name: "Ask FarmPulse AI" })).toBeVisible();
    const micBtn = wrapper.getByTestId("chat-mic-button");
    await expect(micBtn).toBeVisible();

    // First attempt: empty recording is rejected client-side without calling transcribe.
    await expect(async () => {
      await micBtn.click();
      await expect(page.getByTestId("chat-voice-bar")).toContainText("/ 1:00", {
        timeout: 2_000,
      });
    }).toPass();
    await page.getByRole("button", { name: "Stop & Transcribe" }).click();
    await expect(page.getByTestId("chat-voice-error")).toContainText("Recording was empty");
    expect(transcribeState.count).toBe(0);

    // Second attempt: valid recording transcribes via server base64 and fills the input field.
    await micBtn.click();
    await expect(page.getByTestId("chat-voice-bar")).toContainText("/ 1:00");
    await page.waitForTimeout(350);
    await page.getByRole("button", { name: "Stop & Transcribe" }).click();

    const chatInput = page.getByRole("textbox", { name: "Ask FarmPulse AI" });
    await expect(chatInput).toHaveValue("My tomato leaves have dark spots.");
    expect(transcribeState.count).toBe(1);
    expect(transcribeState.mimeType).toBe("audio/webm");
    expect(transcribeState.dataLength).toBeGreaterThan(64);
    expect(transcribeState.durationSeconds).toBeLessThanOrEqual(60);

    // Must NOT auto-send until the user reviews and taps Send.
    expect(chatState.count).toBe(0);
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByTestId("chat-assistant-message")).toContainText(
      "Remove the spotted leaves first.",
    );
    expect(chatState.count).toBe(1);
    expect(chatState.lastMessage).toBe("My tomato leaves have dark spots.");

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
