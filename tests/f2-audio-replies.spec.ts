import { expect, test, type APIRequestContext } from "@playwright/test";
import {
  computeEvictionKeys,
  MAX_AUDIO_CACHE_BYTES,
  MAX_CACHED_REPLIES,
} from "../src/lib/offline/audio-cache";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `tts-${suffix}@example.com`;
}

function makeTestIp(): string {
  return `10.37.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

// Tiny valid 44-byte WAV header + 2 bytes of silence (base64).
const TINY_WAV_BASE64 = "UklGRiYAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQIAAAAAAA==";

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

test.describe("F2 Part 2: Spoken Audio Replies & Rolling Offline Audio Cache", () => {
  test("protects POST /api/ai/tts with auth, origin, rate limits, and Zod validation", async ({
    browser,
    request,
  }) => {
    const testIp = makeTestIp();

    const unauth = await request.post("/api/ai/tts", {
      headers: { "X-Forwarded-For": testIp },
      data: { messageId: "m1", text: "Water early in the morning." },
    });
    expect(unauth.status()).toBe(401);
    expect(unauth.headers()["cache-control"]).toContain("no-store");
    expect(unauth.headers()["x-ratelimit-limit"]).toBe("30");

    const crossOrigin = await request.post("/api/ai/tts", {
      headers: { "X-Forwarded-For": testIp, Origin: "https://evil.example" },
      data: { messageId: "m1", text: "Hello" },
    });
    expect(crossOrigin.status()).toBe(403);

    const ctx = await browser.newContext();
    try {
      await signInApi(ctx.request, testIp);

      const empty = await ctx.request.post("/api/ai/tts", {
        headers: { "X-Forwarded-For": testIp },
        data: { messageId: "m1", text: "   " },
      });
      expect(empty.status()).toBe(400);

      const tooLong = await ctx.request.post("/api/ai/tts", {
        headers: { "X-Forwarded-For": testIp },
        data: { messageId: "m1", text: "a".repeat(1201) },
      });
      expect(tooLong.status()).toBe(400);

      // When GEMINI_MODEL_TTS isn't configured, returns clean browser_tts fallback (no 500 crash).
      const valid = await ctx.request.post("/api/ai/tts", {
        headers: { "X-Forwarded-For": testIp },
        data: { messageId: "m1", text: "Check leaf undersides for whiteflies." },
      });
      expect([200, 503]).toContain(valid.status());
      if (valid.status() === 503) {
        const json = (await valid.json()) as { fallback?: string };
        expect(json.fallback).toBe("browser_tts");
      }
    } finally {
      await ctx.close();
    }
  });

  test("caches spoken audio in IndexedDB, enforces 20-reply / 15MB caps, and replays offline", async ({
    page,
    context,
  }) => {
    test.setTimeout(60_000);
    const testIp = makeTestIp();
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": testIp });

    let ttsCalls = 0;
    await page.route("**/api/ai/chat", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          threadId: "tts-thread-1",
          threadTitle: "Mulching advice",
          assistantMessageId: "tts-msg-1",
          reply: "Spread dry grass mulch around your tomato base to hold water.",
        }),
      }),
    );

    await page.route("**/api/ai/tts", (route) => {
      ttsCalls += 1;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          messageId: "tts-msg-1",
          mimeType: "audio/wav",
          audioBase64: TINY_WAV_BASE64,
          model: "stub-tts",
        }),
      });
    });

    const phone = makeTestPhone();
    await page.goto("/auth");
    await page.getByRole("button", { name: "Sign Up" }).click();
    await page.getByLabel("Email address").fill(makeTestEmail());
    await page.getByLabel("Mobile phone number").fill(phone);
    await page.getByRole("button", { name: "Send 6-Digit SMS Code" }).click();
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
      await nameInput.fill("Bala Audio");
      await stateInput.fill("");
      await stateInput.fill("Kano");
      await lgaInput.fill("");
      await lgaInput.fill("Nassarawa");
      await expect(continueBtn).toBeEnabled({ timeout: 2_000 });
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    // Send a prompt and verify Voice Mode toggle works.
    const voiceToggle = page.getByTestId("voice-mode-toggle");
    await expect(voiceToggle).toBeVisible();
    await expect(async () => {
      await voiceToggle.click();
      await expect(voiceToggle).toHaveAttribute("aria-pressed", "true", { timeout: 2_000 });
    }).toPass();
    await voiceToggle.click();
    await expect(voiceToggle).toHaveAttribute("aria-pressed", "false");

    await page.getByRole("textbox", { name: "Ask FarmPulse AI" }).fill("How do I mulch tomatoes?");
    await page.getByRole("button", { name: "Send" }).click();

    const listenBtn = page.getByTestId("chat-listen-button");
    await expect(listenBtn).toBeVisible();
    await listenBtn.click();

    await expect(page.getByTestId("chat-audio-cached-badge")).toBeVisible({ timeout: 10_000 });
    expect(ttsCalls).toBe(1);

    // Go offline and replay: served strictly from IndexedDB with zero extra /api/ai/tts call.
    await context.setOffline(true);
    await listenBtn.click();
    await page.waitForTimeout(300);
    expect(ttsCalls).toBe(1);
    await context.setOffline(false);

    // Verify real eviction helper enforces both 20-reply and 15 MB caps.
    const countEntries = Array.from({ length: 25 }, (_, idx) => ({
      messageId: `cap-msg-${idx + 1}`,
      sizeBytes: 1024,
      cachedAt: 1000 + idx,
    }));
    expect(computeEvictionKeys(countEntries, MAX_CACHED_REPLIES, MAX_AUDIO_CACHE_BYTES)).toEqual([
      "cap-msg-1",
      "cap-msg-2",
      "cap-msg-3",
      "cap-msg-4",
      "cap-msg-5",
    ]);

    const sizeEntries = [
      { messageId: "big-1", sizeBytes: 6 * 1024 * 1024, cachedAt: 1 },
      { messageId: "big-2", sizeBytes: 6 * 1024 * 1024, cachedAt: 2 },
      { messageId: "big-3", sizeBytes: 6 * 1024 * 1024, cachedAt: 3 },
    ];
    expect(computeEvictionKeys(sizeEntries, MAX_CACHED_REPLIES, MAX_AUDIO_CACHE_BYTES)).toEqual([
      "big-1",
    ]);
  });
});
