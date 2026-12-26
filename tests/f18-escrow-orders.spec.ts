import crypto from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { calculateOrderTotals } from "../src/lib/commerce/validation";
import { verifyBearerSecret, verifyHmacSha256Signature } from "../src/lib/commerce/payment-adapter";

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `order-${suffix}@example.com`;
}

function makeTestIp(): string {
  return `10.45.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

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

test.describe("F18: Escrow Orders, Atomic Stock & Webhooks", () => {
  test("verifies totals math and HMAC/Bearer signature guards", () => {
    const booked = calculateOrderTotals({
      unitPriceNgn: 18000,
      quantityOrdered: 2,
      deliveryMode: "BOOKED_LOGISTICS",
    });
    expect(booked.cropSubtotalNgn).toBe(36000);
    expect(booked.deliveryFeeNgn).toBe(2500);
    expect(booked.totalChargedNgn).toBe(38500);
    expect(booked.platformFeeNgn).toBe(1440);

    const pickup = calculateOrderTotals({
      unitPriceNgn: 18000,
      quantityOrdered: 2,
      deliveryMode: "SELF_PICKUP",
    });
    expect(pickup.deliveryFeeNgn).toBe(0);
    expect(pickup.totalChargedNgn).toBe(36000);

    const secret = "test-webhook-secret-123456";
    const body = JSON.stringify({ eventId: "evt_1", orderId: "ord_1" });
    const sig = crypto.createHmac("sha256", secret).update(body, "utf8").digest("hex");
    expect(verifyHmacSha256Signature(body, `sha256=${sig}`, secret)).toBe(true);
    expect(verifyHmacSha256Signature(`${body} `, `sha256=${sig}`, secret)).toBe(false);
    expect(verifyHmacSha256Signature(body, "bad-sig", secret)).toBe(false);
    expect(verifyBearerSecret(`Bearer ${secret}`, secret)).toBe(true);
    expect(verifyBearerSecret("Bearer wrong", secret)).toBe(false);
  });

  test("protects orders, webhooks, and expiry cron routes fail-closed with rate limits", async ({
    request,
  }) => {
    const testIp = makeTestIp();

    const getOrders = await request.get("/api/commerce/orders", {
      headers: { "X-Forwarded-For": testIp },
    });
    expect(getOrders.status()).toBe(401);
    expect(getOrders.headers()["cache-control"]).toContain("no-store");
    expect(getOrders.headers()["x-ratelimit-limit"]).toBe("60");

    const crossOrigin = await request.post("/api/commerce/orders", {
      headers: { "X-Forwarded-For": testIp, Origin: "https://evil.example" },
      data: { listingId: "x" },
    });
    expect(crossOrigin.status()).toBe(403);

    const payHook = await request.post("/api/commerce/webhooks/payment", {
      headers: { "X-Forwarded-For": testIp, "x-farmpulse-signature": "bad" },
      data: { eventId: "evt_1" },
    });
    expect([401, 503]).toContain(payHook.status());
    expect(payHook.headers()["x-ratelimit-limit"]).toBe("60");

    const smsHook = await request.post("/api/commerce/webhooks/sms", {
      headers: { "X-Forwarded-For": testIp, Authorization: "Bearer wrong" },
      data: { fromPhone: "+2348000000000", body: "YES" },
    });
    expect([401, 503]).toContain(smsHook.status());

    const expireCron = await request.post("/api/commerce/cron/expire-orders", {
      headers: { "X-Forwarded-For": testIp, Authorization: "Bearer wrong" },
    });
    expect([401, 503]).toContain(expireCron.status());
    expect(expireCron.headers()["x-ratelimit-limit"]).toBe("10");
  });

  test("enforces atomic stock deduction, idempotent checkout, self-order block, and confirm isolation", async ({
    browser,
  }) => {
    const farmerIp = makeTestIp();
    const buyerIp = makeTestIp();
    const farmerCtx = await browser.newContext();
    const buyerCtx = await browser.newContext();

    try {
      await signInApi(farmerCtx.request, farmerIp);
      await signInApi(buyerCtx.request, buyerIp);

      const listRes = await farmerCtx.request.post("/api/commerce/listings", {
        headers: { "X-Forwarded-For": farmerIp },
        data: {
          cropName: "Tomato",
          grade: "GRADE_A",
          quantityAvailable: 40,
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
              isLiveCamera: true,
            },
          ],
        },
      });
      expect(listRes.status()).toBe(201);
      const listingId = ((await listRes.json()) as { listing: { id: string } }).listing.id;

      // Farmer cannot buy own listing.
      const selfOrder = await farmerCtx.request.post("/api/commerce/orders", {
        headers: { "X-Forwarded-For": farmerIp },
        data: {
          listingId,
          idempotencyKey: crypto.randomUUID(),
          quantityOrdered: 5,
          deliveryMode: "SELF_PICKUP",
        },
      });
      expect(selfOrder.status()).toBe(400);

      // Buyer orders 20 crates with idempotency token.
      const idemKey = crypto.randomUUID();
      const order1 = await buyerCtx.request.post("/api/commerce/orders", {
        headers: { "X-Forwarded-For": buyerIp },
        data: {
          listingId,
          idempotencyKey: idemKey,
          quantityOrdered: 20,
          deliveryMode: "SELF_PICKUP",
        },
      });
      expect(order1.status()).toBe(201);
      const order1Json = (await order1.json()) as {
        order: {
          id: string;
          status: string;
          perishability: string;
          totalChargedNgn: number;
          counterpartyPhone: string | null;
        };
      };
      expect(order1Json.order.status).toBe("AWAITING_PAYMENT");
      expect(order1Json.order.perishability).toBe("PERISHABLE");
      expect(order1Json.order.totalChargedNgn).toBe(360000);
      expect(order1Json.order.counterpartyPhone).toBeNull();

      // Replay exact idempotencyKey -> returns same order without deducting twice.
      const replay = await buyerCtx.request.post("/api/commerce/orders", {
        headers: { "X-Forwarded-For": buyerIp },
        data: {
          listingId,
          idempotencyKey: idemKey,
          quantityOrdered: 20,
          deliveryMode: "SELF_PICKUP",
        },
      });
      expect(replay.status()).toBe(200);
      const replayJson = (await replay.json()) as { deduplicated: boolean; order: { id: string } };
      expect(replayJson.deduplicated).toBe(true);
      expect(replayJson.order.id).toBe(order1Json.order.id);

      // Over-stock order (25 > 20 left) rejected atomically (409).
      const tooMany = await buyerCtx.request.post("/api/commerce/orders", {
        headers: { "X-Forwarded-For": buyerIp },
        data: {
          listingId,
          idempotencyKey: crypto.randomUUID(),
          quantityOrdered: 25,
          deliveryMode: "BOOKED_LOGISTICS",
        },
      });
      expect(tooMany.status()).toBe(409);

      // Buyer cannot confirm farmer stock (404).
      const buyerConfirm = await buyerCtx.request.post(
        `/api/commerce/orders/${encodeURIComponent(order1Json.order.id)}/confirm`,
        { headers: { "X-Forwarded-For": buyerIp } },
      );
      expect(buyerConfirm.status()).toBe(404);

      // Farmer cannot confirm an unpaid AWAITING_PAYMENT order (409).
      const prematureConfirm = await farmerCtx.request.post(
        `/api/commerce/orders/${encodeURIComponent(order1Json.order.id)}/confirm`,
        { headers: { "X-Forwarded-For": farmerIp } },
      );
      expect(prematureConfirm.status()).toBe(409);
    } finally {
      await farmerCtx.close();
      await buyerCtx.close();
    }
  });

  test("buyer places escrow order via checkout modal and sees it in Orders tab on 360x800", async ({
    browser,
  }) => {
    test.setTimeout(60_000);
    const farmerIp = makeTestIp();
    const farmerCtx = await browser.newContext();
    const buyerCtx = await browser.newContext();
    const buyerPage = await buyerCtx.newPage();

    try {
      await signInApi(farmerCtx.request, farmerIp);
      const uniqueCrop = `Pepper-${Date.now()}`;
      const listRes = await farmerCtx.request.post("/api/commerce/listings", {
        headers: { "X-Forwarded-For": farmerIp },
        data: {
          cropName: uniqueCrop,
          grade: "GRADE_A",
          quantityAvailable: 10,
          unit: "bags",
          pricePerUnitNgn: 32000,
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
      expect(listRes.status()).toBe(201);

      await buyerCtx.setExtraHTTPHeaders({ "X-Forwarded-For": makeTestIp() });
      const phone = makeTestPhone();
      await buyerPage.goto("/auth");
      await buyerPage.getByRole("button", { name: "Sign Up" }).click();
      await buyerPage.getByLabel("Email address").fill(makeTestEmail());
      await buyerPage.getByLabel("Mobile phone number").fill(phone);
      await buyerPage.getByRole("button", { name: "Send 6-Digit SMS Code" }).click();
      const otpCode = (await buyerPage.getByTestId("dev-otp-code").textContent())?.trim() ?? "";
      await buyerPage.getByLabel("6-digit SMS code").fill(otpCode);
      await buyerPage.getByRole("button", { name: "Verify & Continue" }).click();
      await expect(buyerPage).toHaveURL("/onboarding", { timeout: 15_000 });

      const continueBtn = buyerPage.getByRole("button", { name: "Continue to FarmPulse" });
      await expect(async () => {
        await buyerPage.getByLabel("Your name").fill("");
        await buyerPage.getByLabel("Your name").fill("Tunde Order");
        await buyerPage.getByLabel("State").fill("");
        await buyerPage.getByLabel("State").fill("Lagos");
        await buyerPage.getByLabel("Local Government Area (LGA)").fill("");
        await buyerPage.getByLabel("Local Government Area (LGA)").fill("Ikeja");
        await buyerPage.locator('input[name="roleSelection"][value="BUYER"]').check();
        await expect(continueBtn).toBeEnabled({ timeout: 2_000 });
      }).toPass();
      await continueBtn.click();
      await expect(buyerPage).toHaveURL("/dashboard", { timeout: 15_000 });

      await buyerPage.getByLabel("Search crops or location").fill(uniqueCrop);
      await buyerPage.getByRole("button", { name: "Search" }).click();
      const card = buyerPage.getByTestId("marketplace-listing-card").first();
      await expect(card).toContainText(uniqueCrop, { timeout: 15_000 });
      await card.getByRole("button", { name: "Order with Escrow" }).click();

      const dialog = buyerPage.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByLabel(/Quantity/).fill("2");
      await dialog.getByLabel(/Self-Pickup/).check();
      await expect(dialog).toContainText("64,000");
      await dialog.getByRole("button", { name: "Place Escrow Order" }).click();

      await expect(buyerPage.getByRole("heading", { name: "My Orders" })).toBeVisible({
        timeout: 15_000,
      });
      await expect(buyerPage.getByTestId("order-card").first()).toContainText(uniqueCrop);
      await expect(buyerPage.getByTestId("order-card").first()).toContainText("Awaiting Payment");
    } finally {
      await farmerCtx.close();
      await buyerCtx.close();
    }
  });
});
