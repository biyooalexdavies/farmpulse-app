import { expect, test } from "@playwright/test";

function makeTestIp(): string {
  return `10.22.${Math.floor(1 + Math.random() * 250)}.${Math.floor(1 + Math.random() * 250)}`;
}

function makeTestPhone(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `+234800${suffix}`;
}

function makeTestEmail(): string {
  const suffix = String(Math.floor(1000000 + Math.random() * 8999999));
  return `roles-${suffix}@example.com`;
}

test.describe("F15: Dual-Role Account Switching (Farmer <-> Buyer)", () => {
  test("F15: user with both roles switches between Farmer and Buyer views in 2 taps", async ({
    page,
    context,
  }) => {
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
      await page.getByLabel("Your name").fill("Alhaji Sani");
      await page.getByLabel("State").fill("Kano");
      await page.getByLabel("Local Government Area (LGA)").fill("Nasarawa");
      await page.getByLabel(/Both Farmer & Buyer/).check();
      await expect(continueBtn).toBeEnabled();
    }).toPass();
    await continueBtn.click();
    await expect(page).toHaveURL("/dashboard", { timeout: 15_000 });

    // Starts in Farmer view with Farmer bottom nav tabs
    await expect(page.getByRole("heading", { name: "Farmer Dashboard" })).toBeVisible({
      timeout: 10_000,
    });
    const bottomNav = page.getByRole("navigation", { name: "Bottom navigation" });
    await expect(bottomNav).toContainText("AI Chat");
    await expect(bottomNav).toContainText("Crops");

    // 2 taps: Tap 1 -> Profile role menu, Tap 2 -> Buyer View
    const roleMenuBtn = page.getByRole("button", { name: "Profile role menu" });
    await expect(roleMenuBtn).toHaveAttribute("aria-haspopup", "menu");
    await expect(roleMenuBtn).toHaveAttribute("aria-controls", "profile-role-menu");
    await roleMenuBtn.click();
    await page.getByRole("menuitem", { name: "Buyer View" }).click();

    await expect(page.getByRole("heading", { name: "Buyer Marketplace" })).toBeVisible({
      timeout: 10_000,
    });
    await expect(bottomNav).toContainText("Marketplace");
    await expect(bottomNav).toContainText("Saved");
    await expect(bottomNav.getByRole("button", { name: "Marketplace" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    const buyerOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(buyerOverflow).toBe(false);

    // Persists Buyer role across page reload
    await page.reload();
    await expect(page.getByRole("heading", { name: "Buyer Marketplace" })).toBeVisible({
      timeout: 10_000,
    });

    // 2 taps back to Farmer View
    await page.getByRole("button", { name: "Profile role menu" }).click();
    await page.getByRole("menuitem", { name: "Farmer View" }).click();
    await expect(page.getByRole("heading", { name: "Farmer Dashboard" })).toBeVisible({
      timeout: 10_000,
    });
    await expect(bottomNav).toContainText("AI Chat");

    // Failed role switch surfaces an accessible error banner
    await page.route("**/api/auth/switch-role", (route) =>
      route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ ok: false, error: "Temporary server issue." }),
      }),
    );
    await page.getByRole("button", { name: "Profile role menu" }).click();
    await page.getByRole("menuitem", { name: "Buyer View" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Temporary server issue." }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Dismiss" }).click();

    // Expired session (401) redirects cleanly to /auth
    await page.unroute("**/api/auth/switch-role");
    await page.route("**/api/auth/switch-role", (route) =>
      route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ ok: false, error: "Session expired." }),
      }),
    );
    await page.getByRole("button", { name: "Profile role menu" }).click();
    await page.getByRole("menuitem", { name: "Buyer View" }).click();
    await expect(page).toHaveURL("/auth", { timeout: 15_000 });
  });
});
