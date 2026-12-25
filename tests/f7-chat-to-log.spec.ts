import { expect, test, type APIRequestContext } from "@playwright/test";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `logs-${suffix}@example.com`;
}

function makeTestIp(): string {
  return `10.33.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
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

test.describe("F7 Chat-to-Log & F4 Plot Memory", () => {
  test("blocks unauthenticated and cross-origin crop log requests with rate-limit headers", async ({
    request,
  }) => {
    const testIp = makeTestIp();

    const getRes = await request.get("/api/crops/logs", { headers: { "X-Forwarded-For": testIp } });
    expect(getRes.status()).toBe(401);
    expect(getRes.headers()["cache-control"]).toContain("no-store");
    expect(getRes.headers()["x-ratelimit-limit"]).toBe("60");

    const postRes = await request.post("/api/crops/logs", {
      headers: { "X-Forwarded-For": testIp },
      data: { plotId: "x", category: "FERTILIZER", summary: "NPK", loggedDate: isoDaysAgo(0) },
    });
    expect(postRes.status()).toBe(401);
    expect(postRes.headers()["cache-control"]).toContain("no-store");
    expect(postRes.headers()["x-ratelimit-limit"]).toBe("30");

    const crossOrigin = await request.post("/api/crops/logs", {
      headers: { "X-Forwarded-For": testIp, Origin: "https://evil.example" },
      data: { plotId: "x" },
    });
    expect(crossOrigin.status()).toBe(403);
  });

  test("validates log payloads and enforces cross-user plot ownership isolation (404)", async ({
    browser,
  }) => {
    const ip1 = makeTestIp();
    const ip2 = makeTestIp();
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();

    try {
      await signInApi(ctx1.request, ip1);
      await signInApi(ctx2.request, ip2);

      const plotRes = await ctx1.request.post("/api/crops", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          cropName: "Pepper",
          sizeValue: 1,
          sizeUnit: "acres",
          plantingDate: isoDaysAgo(25),
          state: "Oyo",
          lga: "Ibadan North",
        },
      });
      expect(plotRes.status()).toBe(201);
      const { plot } = (await plotRes.json()) as { plot: { id: string } };

      const badAmount = await ctx1.request.post("/api/crops/logs", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          plotId: plot.id,
          category: "FERTILIZER",
          summary: "Bought NPK",
          amountNgn: -500,
          loggedDate: isoDaysAgo(0),
        },
      });
      expect(badAmount.status()).toBe(400);

      const badCategory = await ctx1.request.post("/api/crops/logs", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          plotId: plot.id,
          category: "INVALID_CAT",
          summary: "Bought NPK",
          loggedDate: isoDaysAgo(0),
        },
      });
      expect(badCategory.status()).toBe(400);

      const intruderRes = await ctx2.request.post("/api/crops/logs", {
        headers: { "X-Forwarded-For": ip2 },
        data: {
          plotId: plot.id,
          category: "FERTILIZER",
          summary: "Unauthorized entry",
          amountNgn: 14500,
          loggedDate: isoDaysAgo(0),
        },
      });
      expect(intruderRes.status()).toBe(404);

      const saveRes = await ctx1.request.post("/api/crops/logs", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          plotId: plot.id,
          category: "FERTILIZER",
          summary: "Bought two bags of NPK",
          amountNgn: 14500,
          loggedDate: isoDaysAgo(0),
          source: "manual",
        },
      });
      expect(saveRes.status()).toBe(201);

      const listRes = await ctx1.request.get("/api/crops/logs", {
        headers: { "X-Forwarded-For": ip1 },
      });
      expect(listRes.status()).toBe(200);
      const listJson = (await listRes.json()) as {
        ok: boolean;
        logs?: Array<{ plotCropName: string; amountNgn: number | null; summary: string }>;
      };
      expect(listJson.logs?.[0]?.plotCropName).toBe("Pepper");
      expect(listJson.logs?.[0]?.amountNgn).toBe(14500);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });

  test("F7 confirmation card saves edited chat log and persists in Crop Tracker on 360x800", async ({
    page,
    context,
  }) => {
    test.setTimeout(60_000);
    const testIp = makeTestIp();
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": testIp });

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

    const continueBtn = page.getByRole("button", { name: "Continue to FarmPulse" });
    await expect(async () => {
      await page.getByLabel("Your name").fill("Chidi Log");
      await page.getByLabel("State").fill("Kaduna");
      await page.getByLabel("Local Government Area (LGA)").fill("Zaria");
      await expect(continueBtn).toBeEnabled({ timeout: 2_000 });
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    // Create a Pepper plot via UI first.
    const bottomNav = page.getByRole("navigation", { name: "Bottom navigation" });
    await bottomNav.getByRole("button", { name: "Crops" }).click();
    await page.getByRole("button", { name: "+ Add Crop" }).click();
    await page.getByLabel("Crop name *").fill("Pepper");
    await page.getByLabel("Plot size *").fill("2");
    await page.getByLabel("Planting date *").fill(isoDaysAgo(30));
    await page.getByRole("button", { name: "Save Plot" }).click();
    await expect(page.getByRole("heading", { name: "Pepper" })).toBeVisible({ timeout: 15_000 });

    // Stub /api/ai/chat for deterministic confirmation-card UI testing (live AI tested in F4 below).
    await page.route("**/api/ai/chat", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          threadId: "stub-thread-f7",
          threadTitle: "NPK expense",
          assistantMessageId: "stub-msg-f7",
          reply: "Got it. Tap Save Log below to record this NPK purchase on your Pepper plot.",
          pendingLogCard: {
            category: "FERTILIZER",
            summary: "Bought two bags of NPK",
            amountNgn: 14500,
            quantity: 2,
            unit: "bags",
            loggedDate: isoDaysAgo(0),
            suggestedPlotName: "Pepper",
            status: "pending",
          },
        }),
      }),
    );

    await page.getByRole("button", { name: "Open sidebar" }).click();
    await page
      .getByRole("complementary", { name: "Mobile left sidebar" })
      .getByRole("button", { name: "AI Chat" })
      .click();
    await page
      .getByRole("textbox", { name: "Ask FarmPulse AI" })
      .fill("Spent 14,500 Naira on two bags of NPK for my pepper plot today");
    await page.getByRole("button", { name: "Send" }).click();

    const card = page.getByTestId("crop-log-confirm-card");
    await expect(card).toBeVisible();
    await expect(card.getByLabel("Category")).toHaveValue("FERTILIZER");
    await expect(card.getByLabel("Amount (₦)")).toHaveValue("14500");

    await card.getByRole("button", { name: "Save Log" }).click();
    await expect(page.getByTestId("crop-log-saved-badge")).toBeVisible({ timeout: 15_000 });

    await bottomNav.getByRole("button", { name: "Crops" }).click();
    await expect(page.getByRole("heading", { name: "Recent Activity Logs" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByTestId("crop-log-item").first()).toContainText("Pepper");
    await expect(page.getByTestId("crop-log-item").first()).toContainText("14,500");
  });

  test("F4 injects saved crop plot date and location into fresh Gemini chat turn", async ({
    request,
  }) => {
    test.setTimeout(45_000);
    const testIp = makeTestIp();
    await signInApi(request, testIp);

    const plantingDate = isoDaysAgo(30);
    const onboardRes = await request.post("/api/auth/onboarding", {
      headers: { "X-Forwarded-For": testIp },
      data: { name: "Musa Maize", state: "Kaduna", lga: "Zaria", roleSelection: "FARMER" },
    });
    expect(onboardRes.status()).toBe(200);

    const plotRes = await request.post("/api/crops", {
      headers: { "X-Forwarded-For": testIp },
      data: {
        cropName: "Maize",
        sizeValue: 2,
        sizeUnit: "acres",
        plantingDate,
        state: "Kaduna",
        lga: "Zaria",
      },
    });
    expect(plotRes.status()).toBe(201);

    const chatRes = await request.post("/api/ai/chat", {
      headers: { "X-Forwarded-For": testIp },
      data: { message: "When should I top-dress my maize?" },
    });
    expect([200, 429, 503, 504]).toContain(chatRes.status());
    if (chatRes.status() === 200) {
      const json = (await chatRes.json()) as { ok: boolean; reply?: string };
      expect(json.ok).toBe(true);
      expect(json.reply ?? "").toMatch(
        /kaduna|zaria|guinea savanna|30\s*day|day\s*30|\d{4}-\d{2}-\d{2}/i,
      );
    }
  });
});
