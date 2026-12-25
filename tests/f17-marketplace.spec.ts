import { expect, test, type APIRequestContext } from "@playwright/test";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `mp-${suffix}@example.com`;
}

function makeTestIp(): string {
  return `10.43.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

async function signInApi(request: APIRequestContext, testIp: string): Promise<string> {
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
  return phone;
}

test.describe("F17: Buyer Marketplace Discovery & Filtering", () => {
  test("blocks unauthenticated calls, validates filters, hides non-active listings and private fields", async ({
    browser,
    request,
  }) => {
    const testIp = makeTestIp();

    const unauth = await request.get("/api/commerce/marketplace", {
      headers: { "X-Forwarded-For": testIp },
    });
    expect(unauth.status()).toBe(401);
    expect(unauth.headers()["cache-control"]).toContain("no-store");
    expect(unauth.headers()["x-ratelimit-limit"]).toBe("60");

    const farmerIp = makeTestIp();
    const buyerIp = makeTestIp();
    const farmerCtx = await browser.newContext();
    const buyerCtx = await browser.newContext();

    try {
      const farmerPhone = await signInApi(farmerCtx.request, farmerIp);
      await signInApi(buyerCtx.request, buyerIp);

      const badGrade = await buyerCtx.request.get("/api/commerce/marketplace?grade=GRADE_Z", {
        headers: { "X-Forwarded-For": buyerIp },
      });
      expect(badGrade.status()).toBe(400);

      const uniqueCrop = `Tomato-${Date.now()}`;
      const activeRes = await farmerCtx.request.post("/api/commerce/listings", {
        headers: { "X-Forwarded-For": farmerIp },
        data: {
          cropName: uniqueCrop,
          grade: "GRADE_A",
          quantityAvailable: 35,
          unit: "crates",
          pricePerUnitNgn: 18000,
          harvestWindowStart: todayIso(),
          harvestWindowEnd: todayIso(),
          state: "Kaduna",
          lga: "Zaria",
          description: "Fresh picked crates.",
          photos: [
            {
              mimeType: "image/png",
              dataBase64: TINY_PNG_BASE64,
              width: 1,
              height: 1,
              isLiveCamera: true,
            },
          ],
        },
      });
      expect(activeRes.status()).toBe(201);

      // Pending-review outlier must NOT appear in buyer marketplace.
      const pendingRes = await farmerCtx.request.post("/api/commerce/listings", {
        headers: { "X-Forwarded-For": farmerIp },
        data: {
          cropName: uniqueCrop,
          grade: "GRADE_A",
          quantityAvailable: 35,
          unit: "crates",
          pricePerUnitNgn: 60000,
          harvestWindowStart: todayIso(),
          harvestWindowEnd: todayIso(),
          state: "Kaduna",
          lga: "Zaria",
          photos: [
            {
              mimeType: "image/png",
              dataBase64: TINY_PNG_BASE64,
              width: 1,
              height: 1,
              isLiveCamera: true,
            },
          ],
        },
      });
      expect(pendingRes.status()).toBe(201);
      expect(((await pendingRes.json()) as { listing: { status: string } }).listing.status).toBe(
        "PENDING_REVIEW",
      );

      // 4 combined filters: keyword + grade + state + minQty + maxPrice
      const matchRes = await buyerCtx.request.get(
        `/api/commerce/marketplace?q=${encodeURIComponent(uniqueCrop)}&grade=GRADE_A&state=Kaduna&minQty=20&maxPrice=20000`,
        { headers: { "X-Forwarded-For": buyerIp } },
      );
      expect(matchRes.status()).toBe(200);
      const matchJson = (await matchRes.json()) as {
        ok: boolean;
        listings: Array<Record<string, unknown>>;
      };
      expect(matchJson.listings).toHaveLength(1);
      const card = matchJson.listings[0]!;
      expect(card.cropName).toBe(uniqueCrop);
      expect(card.hasLivePhoto).toBe(true);
      // Zero seller private or internal fee fields exposed.
      expect(JSON.stringify(card)).not.toContain(farmerPhone);
      expect(card).not.toHaveProperty("commissionRate");
      expect(card).not.toHaveProperty("netPayoutPerUnitNgn");
      expect(card).not.toHaveProperty("reviewReason");

      // Non-matching filter returns 0 items cleanly.
      const missRes = await buyerCtx.request.get(
        `/api/commerce/marketplace?q=${encodeURIComponent(uniqueCrop)}&grade=GRADE_B&state=Lagos&minQty=500`,
        { headers: { "X-Forwarded-For": buyerIp } },
      );
      expect(missRes.status()).toBe(200);
      expect(((await missRes.json()) as { listings: unknown[] }).listings).toHaveLength(0);
    } finally {
      await farmerCtx.close();
      await buyerCtx.close();
    }
  });

  test("buyer searches, filters, and clears filters in Buyer Marketplace on 360x800", async ({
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

    const continueBtn = page.getByRole("button", { name: "Continue to FarmPulse" });
    await expect(async () => {
      await page.getByLabel("Your name").fill("");
      await page.getByLabel("Your name").fill("Tunde Buyer");
      await page.getByLabel("State").fill("");
      await page.getByLabel("State").fill("Lagos");
      await page.getByLabel("Local Government Area (LGA)").fill("");
      await page.getByLabel("Local Government Area (LGA)").fill("Ikeja");
      await page.locator('input[name="roleSelection"][value="BUYER"]').check();
      await expect(continueBtn).toBeEnabled({ timeout: 2_000 });
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    await expect(page.getByRole("heading", { name: "Buyer Marketplace" })).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: /Filters/ }).click();
    await page.getByLabel("Grade").selectOption("GRADE_A");
    await page.getByLabel("State").fill("Kaduna");
    await page.getByLabel("Max price (₦)").fill("500");
    await page.getByRole("button", { name: "Apply Filters" }).click();
    await expect(page.getByText("No matching harvest listings.")).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: "Clear Filters" }).first().click();
    await expect(page.getByLabel("State")).toHaveValue("");

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
