import { expect, test, type APIRequestContext } from "@playwright/test";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `crops-${suffix}@example.com`;
}

function makeTestIp(): string {
  return `10.31.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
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

test.describe("F6: Multi-Crop Plot Registration (Any Crop)", () => {
  test("blocks unauthenticated and cross-origin crop requests with rate-limit headers", async ({
    request,
  }) => {
    const testIp = makeTestIp();

    const getRes = await request.get("/api/crops", { headers: { "X-Forwarded-For": testIp } });
    expect(getRes.status()).toBe(401);
    expect(getRes.headers()["cache-control"]).toContain("no-store");
    expect(getRes.headers()["x-ratelimit-limit"]).toBe("60");

    const postRes = await request.post("/api/crops", {
      headers: { "X-Forwarded-For": testIp },
      data: { cropName: "Maize" },
    });
    expect(postRes.status()).toBe(401);
    expect(postRes.headers()["cache-control"]).toContain("no-store");
    expect(postRes.headers()["x-ratelimit-limit"]).toBe("30");

    const crossOrigin = await request.post("/api/crops", {
      headers: { "X-Forwarded-For": testIp, Origin: "https://evil.example" },
      data: { cropName: "Maize" },
    });
    expect(crossOrigin.status()).toBe(403);
  });

  test("validates input with Zod and enforces cross-user ownership isolation (404)", async ({
    browser,
  }) => {
    const ip1 = makeTestIp();
    const ip2 = makeTestIp();
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();

    try {
      await signInApi(ctx1.request, ip1);
      await signInApi(ctx2.request, ip2);

      const badName = await ctx1.request.post("/api/crops", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          cropName: "   ",
          sizeValue: 2,
          sizeUnit: "acres",
          plantingDate: isoDaysAgo(10),
          state: "Kaduna",
          lga: "Zaria",
        },
      });
      expect(badName.status()).toBe(400);

      const badSize = await ctx1.request.post("/api/crops", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          cropName: "Egusi Melon",
          sizeValue: 0,
          sizeUnit: "acres",
          plantingDate: isoDaysAgo(10),
          state: "Kaduna",
          lga: "Zaria",
        },
      });
      expect(badSize.status()).toBe(400);

      const createdRes = await ctx1.request.post("/api/crops", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          cropName: "  Egusi Melon  ",
          variety: "  Serewe ",
          sizeValue: 2.5,
          sizeUnit: "acres",
          plantingDate: isoDaysAgo(14),
          state: "Kaduna",
          lga: "Zaria",
        },
      });
      expect(createdRes.status()).toBe(201);
      const created = (await createdRes.json()) as {
        ok: boolean;
        plot?: { id: string; cropName: string; variety: string | null; daysSincePlanting: number };
      };
      expect(created.ok).toBe(true);
      expect(created.plot?.cropName).toBe("Egusi Melon");
      expect(created.plot?.variety).toBe("Serewe");
      expect(created.plot?.daysSincePlanting).toBe(14);

      const plotId = created.plot!.id;

      const intruderGet = await ctx2.request.get(`/api/crops/${encodeURIComponent(plotId)}`, {
        headers: { "X-Forwarded-For": ip2 },
      });
      expect(intruderGet.status()).toBe(404);

      const intruderPatch = await ctx2.request.patch(`/api/crops/${encodeURIComponent(plotId)}`, {
        headers: { "X-Forwarded-For": ip2 },
        data: { archived: true },
      });
      expect(intruderPatch.status()).toBe(404);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });

  test("farmer creates, edits, archives, and restores any crop plot on 360x800", async ({
    page,
    context,
  }) => {
    test.setTimeout(60_000);
    await context.setExtraHTTPHeaders({ "X-Forwarded-For": makeTestIp() });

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
      await nameInput.fill("Amina Farmer");
      await stateInput.fill("");
      await stateInput.fill("Kaduna");
      await lgaInput.fill("");
      await lgaInput.fill("Zaria");
      await expect(continueBtn).toBeEnabled({ timeout: 2_000 });
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    const bottomNav = page.getByRole("navigation", { name: "Bottom navigation" });
    await expect(async () => {
      await bottomNav.getByRole("button", { name: "Crops" }).click();
      await expect(page.getByRole("heading", { name: "Crop Tracker" })).toBeVisible({
        timeout: 2_000,
      });
    }).toPass();
    await expect(page.getByText("No crop plots yet.")).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: "+ Add Crop" }).click();
    await page.getByLabel("Crop name *").fill("Bitter Leaf");
    await page.getByLabel("Plot size *").fill("1.5");
    await page.getByLabel("Unit *").selectOption("hectares");
    await page.getByLabel("Planting date *").fill(isoDaysAgo(20));
    await page.getByRole("button", { name: "Save Plot" }).click();

    await expect(page.getByRole("heading", { name: "Bitter Leaf" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("Day 20 (20 days since planting)")).toBeVisible();
    await expect(page.getByText("1.5 hectares")).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);

    await page.reload();
    await bottomNav.getByRole("button", { name: "Crops" }).click();
    await expect(page.getByRole("heading", { name: "Bitter Leaf" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("Day 20 (20 days since planting)")).toBeVisible();

    await page.getByRole("button", { name: "Edit" }).click();
    await page.getByLabel("Variety (optional)").fill("Broadleaf");
    await page.getByLabel("Plot size *").fill("3");
    await page.getByRole("button", { name: "Save Changes" }).click();
    await expect(page.getByText("Variety: Broadleaf")).toBeVisible();
    await expect(page.getByText("3 hectares")).toBeVisible();

    await page.getByRole("button", { name: "Archive" }).click();
    await expect(page.getByText("No crop plots yet.")).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: "Archived (1)" }).click();
    await expect(page.getByRole("heading", { name: "Bitter Leaf" })).toBeVisible();
    await page.getByRole("button", { name: "Restore" }).click();
    await expect(page.getByRole("heading", { name: "Bitter Leaf" })).toBeVisible();
    await expect(page.getByText("1 active plot")).toBeVisible();
  });
});
