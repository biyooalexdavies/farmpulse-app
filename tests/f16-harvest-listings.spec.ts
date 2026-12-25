import { expect, test, type APIRequestContext } from "@playwright/test";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `listing-${suffix}@example.com`;
}

function makeTestIp(): string {
  return `10.41.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

// Valid 1x1 transparent PNG (68 bytes)
const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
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

test.describe("F16: Live-Verified Harvest Listing Creation", () => {
  test("blocks unauthenticated and cross-origin requests with rate-limit headers", async ({
    request,
  }) => {
    const testIp = makeTestIp();

    const getRes = await request.get("/api/commerce/listings", {
      headers: { "X-Forwarded-For": testIp },
    });
    expect(getRes.status()).toBe(401);
    expect(getRes.headers()["cache-control"]).toContain("no-store");
    expect(getRes.headers()["x-ratelimit-limit"]).toBe("60");

    const postRes = await request.post("/api/commerce/listings", {
      headers: { "X-Forwarded-For": testIp },
      data: { cropName: "Tomato" },
    });
    expect(postRes.status()).toBe(401);
    expect(postRes.headers()["x-ratelimit-limit"]).toBe("20");

    const crossOrigin = await request.post("/api/commerce/listings", {
      headers: { "X-Forwarded-For": testIp, Origin: "https://evil.example" },
      data: { cropName: "Tomato" },
    });
    expect(crossOrigin.status()).toBe(403);
  });

  test("enforces live photo, masks contact/bank info, checks reference price, and isolates ownership", async ({
    browser,
  }) => {
    const ip1 = makeTestIp();
    const ip2 = makeTestIp();
    const ctx1 = await browser.newContext();
    const ctx2 = await browser.newContext();

    try {
      await signInApi(ctx1.request, ip1);
      await signInApi(ctx2.request, ip2);

      // Missing live camera photo -> 400
      const noLivePhoto = await ctx1.request.post("/api/commerce/listings", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          cropName: "Tomato",
          grade: "GRADE_A",
          quantityAvailable: 20,
          unit: "crates",
          pricePerUnitNgn: 18000,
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
              isLiveCamera: false,
            },
          ],
        },
      });
      expect(noLivePhoto.status()).toBe(400);

      // Normal tomato price (18,000 matches ref_tomato 18,000) -> ACTIVE + phone/bank masked
      const activeRes = await ctx1.request.post("/api/commerce/listings", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          cropName: "Roma Tomato",
          grade: "GRADE_A",
          quantityAvailable: 40,
          unit: "crates",
          pricePerUnitNgn: 18000,
          harvestWindowStart: todayIso(),
          harvestWindowEnd: todayIso(),
          state: "Kaduna",
          lga: "Zaria",
          description: "Call 08031234567 or pay 0123456789 directly.",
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
      const activeJson = (await activeRes.json()) as {
        listing: {
          id: string;
          status: string;
          netPayoutPerUnitNgn: number;
          description: string;
          photos: Array<{ url: string }>;
        };
      };
      expect(activeJson.listing.status).toBe("ACTIVE");
      expect(activeJson.listing.netPayoutPerUnitNgn).toBe(17280);
      expect(activeJson.listing.description).not.toContain("08031234567");
      expect(activeJson.listing.description).not.toContain("0123456789");
      expect(activeJson.listing.description).toContain("[contact removed]");
      expect(activeJson.listing.description).toContain("[account removed]");

      // Outlier price (> 50% above 18,000 ref) -> PENDING_REVIEW
      const anomalyRes = await ctx1.request.post("/api/commerce/listings", {
        headers: { "X-Forwarded-For": ip1 },
        data: {
          cropName: "Tomato",
          grade: "GRADE_B",
          quantityAvailable: 10,
          unit: "crates",
          pricePerUnitNgn: 50000,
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
      expect(anomalyRes.status()).toBe(201);
      const anomalyJson = (await anomalyRes.json()) as {
        listing: {
          id: string;
          status: string;
          reviewReason: string | null;
          photos: Array<{ url: string }>;
        };
      };
      expect(anomalyJson.listing.status).toBe("PENDING_REVIEW");
      expect(anomalyJson.listing.reviewReason).toContain("50%");

      // Second user cannot edit first user's listing (404) or read non-active photo (404),
      // while ACTIVE listing photo is readable (200).
      const intruderPatch = await ctx2.request.patch(
        `/api/commerce/listings/${encodeURIComponent(activeJson.listing.id)}`,
        { headers: { "X-Forwarded-For": ip2 }, data: { status: "PAUSED" } },
      );
      expect(intruderPatch.status()).toBe(404);

      const buyerReadsActivePhoto = await ctx2.request.get(activeJson.listing.photos[0]!.url, {
        headers: { "X-Forwarded-For": ip2 },
      });
      expect(buyerReadsActivePhoto.status()).toBe(200);

      const buyerReadsPendingPhoto = await ctx2.request.get(anomalyJson.listing.photos[0]!.url, {
        headers: { "X-Forwarded-For": ip2 },
      });
      expect(buyerReadsPendingPhoto.status()).toBe(404);
    } finally {
      await ctx1.close();
      await ctx2.close();
    }
  });

  test("farmer publishes a live-photo listing with net payout preview on 360x800", async ({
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
      await nameInput.fill("Sani Seller");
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
      await bottomNav.getByRole("button", { name: "Listings" }).click();
      await expect(page.getByRole("heading", { name: "Harvest Listings" })).toBeVisible({
        timeout: 2_000,
      });
    }).toPass();

    await page.getByRole("button", { name: "+ New Listing" }).click();
    await page.getByLabel("Crop *").fill("Tomato");
    await page.getByLabel("Available qty *").fill("25");
    await page.getByLabel(/Price per crates/).fill("18000");
    await expect(page.getByTestId("listing-payout-preview")).toContainText("17,280");

    // Publish stays disabled until a live camera photo is attached.
    const publishBtn = page.getByRole("button", { name: "Publish Listing" });
    await expect(publishBtn).toBeDisabled();

    const pngBuffer = Buffer.from(TINY_PNG_BASE64, "base64");
    await page.getByTestId("listing-live-photo-input").setInputFiles({
      name: "tomato-live.png",
      mimeType: "image/png",
      buffer: pngBuffer,
    });
    await expect(publishBtn).toBeEnabled({ timeout: 10_000 });
    await publishBtn.click();

    await expect(page.getByTestId("harvest-listing-card").first()).toContainText("Tomato", {
      timeout: 15_000,
    });
    await expect(page.getByTestId("harvest-listing-card").first()).toContainText("Live");
    await expect(page.getByTestId("harvest-listing-card").first()).toContainText("17,280");

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
