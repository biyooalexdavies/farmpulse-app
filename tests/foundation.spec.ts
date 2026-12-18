import { expect, test } from "@playwright/test";

test.describe("Foundation smoke checks", () => {
  test("home page renders FarmPulse header on 360x800 with zero horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "FarmPulse" })).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test("applies Google Sans font and responsive letter spacing below -0.35px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");

    const mobile = await page.evaluate(() => {
      const bodyStyle = getComputedStyle(document.body);
      const h1 = document.querySelector("h1");
      const h1Style = h1 ? getComputedStyle(h1) : null;
      return {
        fontFamily: bodyStyle.fontFamily,
        bodySpacing: parseFloat(bodyStyle.letterSpacing),
        h1Spacing: h1Style ? parseFloat(h1Style.letterSpacing) : 0,
      };
    });

    expect(mobile.fontFamily.toLowerCase()).toContain("google sans");
    expect(mobile.bodySpacing).toBeLessThan(-0.35);
    expect(mobile.h1Spacing).toBeLessThan(-0.35);

    await page.setViewportSize({ width: 1280, height: 720 });
    const desktop = await page.evaluate(() => {
      const bodyStyle = getComputedStyle(document.body);
      const h1 = document.querySelector("h1");
      const h1Style = h1 ? getComputedStyle(h1) : null;
      return {
        bodySpacing: parseFloat(bodyStyle.letterSpacing),
        h1Spacing: h1Style ? parseFloat(h1Style.letterSpacing) : 0,
      };
    });

    expect(desktop.bodySpacing).toBeLessThan(mobile.bodySpacing);
    expect(desktop.h1Spacing).toBeLessThan(mobile.h1Spacing);
    expect(desktop.bodySpacing).toBeLessThan(-0.35);
    expect(desktop.h1Spacing).toBeLessThan(-0.35);
  });
});
