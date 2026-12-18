import { expect, test } from "@playwright/test";

const MARKETING_ROUTES = [
  { path: "/", heading: "Grow Smarter. Sell Every Harvest Safely." },
  { path: "/pricing", heading: "Simple, Transparent Pricing" },
  { path: "/testimonials", heading: "Built for Real Farmers & Buyers" },
  { path: "/about", heading: "About FarmPulse" },
  { path: "/faq", heading: "Frequently Asked Questions" },
] as const;

test.describe("Marketing pages & shared header (360x800)", () => {
  for (const route of MARKETING_ROUTES) {
    test(`${route.path} renders cleanly with zero horizontal overflow`, async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { name: route.heading })).toBeVisible();

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow).toBe(false);
    });
  }

  test("homepage contains only the shared header and a full-viewport hero", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("main")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(0);

    const cta = page.getByRole("link", { name: "Get Started Free" });
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("href", "/signup");

    const metrics = await page.evaluate(() => ({
      scrollHeight: document.documentElement.scrollHeight,
      viewportHeight: window.innerHeight,
    }));
    expect(metrics.scrollHeight).toBeGreaterThanOrEqual(metrics.viewportHeight);
    expect(metrics.scrollHeight).toBeLessThanOrEqual(metrics.viewportHeight + 2);
  });

  test("mobile menu opens and navigates across all marketing links", async ({ page }) => {
    await page.goto("/");

    const targets = [
      { label: "Pricing", url: "/pricing" },
      { label: "Testimonials", url: "/testimonials" },
      { label: "About", url: "/about" },
      { label: "FAQ", url: "/faq" },
      { label: "Home", url: "/" },
    ] as const;

    for (const target of targets) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
      await expect(mobileNav).toBeVisible();
      await mobileNav.getByRole("link", { name: target.label }).click();
      await expect(page).toHaveURL(target.url);
    }

    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const mobileNav = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(mobileNav.getByRole("link", { name: "Login" })).toHaveAttribute("href", "/login");
    await expect(mobileNav.getByRole("link", { name: "Sign Up" })).toHaveAttribute(
      "href",
      "/signup",
    );
  });
});
