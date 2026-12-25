import { expect, test, type APIRequestContext } from "@playwright/test";

// Valid 1x1 green PNG (89 50 4E 47 0D 0A 1A 0A header).
const VALID_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function makeTestIp(): string {
  return `10.25.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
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

test.describe("Crop image upload & analysis (PNG/WEBP/JPG, <=2MB, <=2000px)", () => {
  test("backend rejects unsupported formats, spoofed magic bytes, and width > 2000px", async ({
    request,
  }) => {
    const testIp = makeTestIp();
    await signInApi(request, testIp);

    const gifRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      data: {
        message: "Inspect this",
        image: {
          mimeType: "image/gif",
          dataBase64: VALID_PNG_BASE64,
          width: 100,
          height: 100,
        },
      },
    });
    expect(gifRes.status()).toBe(400);

    const spoofRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      data: {
        message: "Inspect this",
        image: {
          mimeType: "image/png",
          dataBase64: Buffer.from("not actually a png file at all").toString("base64"),
          width: 100,
          height: 100,
        },
      },
    });
    expect(spoofRes.status()).toBe(400);

    const wideRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      data: {
        message: "Inspect this",
        image: {
          mimeType: "image/png",
          dataBase64: VALID_PNG_BASE64,
          width: 2400,
          height: 1200,
        },
      },
    });
    expect(wideRes.status()).toBe(400);
  });

  test("stores uploaded images in Postgres, serves to owner, and blocks other users (404)", async ({
    browser,
    request,
  }) => {
    const unauthImg = await request.get("/api/ai/images/nonexistent-id");
    expect(unauthImg.status()).toBe(401);
    expect(unauthImg.headers()["cache-control"]).toContain("no-store");

    const ip1 = makeTestIp();
    const ip2 = makeTestIp();
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();

    try {
      await signInApi(ctx1.request, ip1);
      await signInApi(ctx2.request, ip2);

      // Uses a deterministic safety response so the DB BYTEA persistence test runs with zero LLM flakiness.
      const uploadRes = await ctx1.request.post("/api/ai/chat", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          message: "Can I spray fungicide on this leaf?",
          image: {
            mimeType: "image/png",
            dataBase64: VALID_PNG_BASE64,
            width: 1,
            height: 1,
            originalName: "leaf.png",
          },
        },
      });
      expect(uploadRes.status()).toBe(200);
      const uploaded = (await uploadRes.json()) as {
        ok: boolean;
        threadId?: string;
        imageUrl?: string;
      };
      expect(uploaded.ok).toBe(true);
      expect(uploaded.imageUrl).toMatch(/^\/api\/ai\/images\//);

      // Owner can download exact stored PNG bytes with nosniff header.
      const ownerImgRes = await ctx1.request.get(uploaded.imageUrl!, {
        headers: { "X-Forwarded-For": ip1 },
      });
      expect(ownerImgRes.status()).toBe(200);
      expect(ownerImgRes.headers()["content-type"]).toBe("image/png");
      expect(ownerImgRes.headers()["x-content-type-options"]).toBe("nosniff");
      const receivedBytes = await ownerImgRes.body();
      expect(receivedBytes.equals(Buffer.from(VALID_PNG_BASE64, "base64"))).toBe(true);

      // Thread history includes imageUrl without embedding raw base64 blobs.
      const threadRes = await ctx1.request.get(
        `/api/ai/threads?threadId=${encodeURIComponent(uploaded.threadId!)}`,
        { headers: { "X-Forwarded-For": ip1 } },
      );
      expect(threadRes.status()).toBe(200);
      const threadJson = (await threadRes.json()) as {
        ok: boolean;
        messages?: Array<{ role: string; imageUrl?: string | null }>;
      };
      expect(threadJson.messages?.[0]?.imageUrl).toBe(uploaded.imageUrl);

      // Another user cannot fetch someone else's stored image.
      const intruderImgRes = await ctx2.request.get(uploaded.imageUrl!, {
        headers: { "X-Forwarded-For": ip2 },
      });
      expect(intruderImgRes.status()).toBe(404);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });

  test("browser shrinks a 2600px PNG to <=2000px and <=2MB before uploading", async ({
    page,
    context,
  }) => {
    test.setTimeout(45_000);
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": makeTestIp() });

    await page.route("**/api/ai/threads*", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, threads: [] }),
      }),
    );

    const captured: {
      image?: { mimeType: string; dataBase64: string; width: number; height: number };
    } = {};

    await page.route("**/api/ai/chat", async (route) => {
      const payload = route.request().postDataJSON() as {
        message?: string;
        image?: { mimeType: string; dataBase64: string; width: number; height: number };
      };
      captured.image = payload.image;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          threadId: "img-thread-1",
          threadTitle: "Crop photo check",
          reply: "The leaf is too plain to diagnose. Take a sharp daylight photo 15-20 cm away.",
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
      await nameInput.fill("Sadiq Umar");
      await stateInput.fill("");
      await stateInput.fill("Kano");
      await lgaInput.fill("");
      await lgaInput.fill("Gwale");
      await expect(continueBtn).toBeEnabled({ timeout: 2_000 });
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    // Generate a real 2600x1300 PNG inside Chromium to test real browser canvas resizing.
    const largePngBase64 = await page.evaluate(async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 2600;
      canvas.height = 1300;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#2d7a47";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#d9c23b";
        ctx.fillRect(200, 200, 400, 400);
      }
      const dataUrl = canvas.toDataURL("image/png");
      return dataUrl.slice(dataUrl.indexOf(",") + 1);
    });

    const fileInput = page.getByTestId("chat-image-input");

    // Rejects unsupported format immediately with plain-English message.
    await expect(async () => {
      await fileInput.setInputFiles({
        name: "bad.gif",
        mimeType: "image/gif",
        buffer: Buffer.from("GIF89a"),
      });
      await expect(page.getByTestId("chat-image-error")).toContainText("PNG, WEBP, or JPG", {
        timeout: 2_000,
      });
    }).toPass();

    // Shrinks 2600x1300 PNG to <= 2000px wide and <= 2 MB.
    await fileInput.setInputFiles({
      name: "maize-leaf.png",
      mimeType: "image/png",
      buffer: Buffer.from(largePngBase64, "base64"),
    });

    await expect(page.getByTestId("chat-image-preview")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByTestId("chat-image-meta")).toContainText("2000×1000px");

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);

    // Send button is enabled for photo-only submission.
    const sendChatBtn = page.getByRole("button", { name: "Send" });
    await expect(sendChatBtn).toBeEnabled();
    await sendChatBtn.click();

    await expect(page.getByTestId("chat-assistant-message")).toContainText("sharp daylight photo");
    expect(captured.image).toBeDefined();
    const sentImage = captured.image!;
    expect(["image/png", "image/webp", "image/jpeg"]).toContain(sentImage.mimeType);
    expect(sentImage.width).toBe(2000);
    expect(sentImage.height).toBe(1000);
    const decodedBytes = Buffer.from(sentImage.dataBase64, "base64").byteLength;
    expect(decodedBytes).toBeGreaterThan(0);
    expect(decodedBytes).toBeLessThanOrEqual(2 * 1024 * 1024);
  });
});
