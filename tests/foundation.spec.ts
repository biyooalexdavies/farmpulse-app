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
});
