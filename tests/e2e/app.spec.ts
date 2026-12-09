import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Threefold End-to-End & Accessibility Suite", () => {
  test("State A -> Live Send-back (State B) -> Approved Plan (State C) -> All 4 Tabs -> Refine ₹50,000 + 0 Axe Violations", async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // State A: Accessibility check (axe-core)
    const axeA = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(axeA.violations).toEqual([]);

    // Mobile overflow guard
    const docMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(docMetrics.scrollWidth).toBeLessThanOrEqual(docMetrics.clientWidth + 1);

    // Click College fest preset or submit directly
    await page.getByRole("button", { name: /Assemble the trio/i }).click();

    // State B: Wait for live SSE send-back card
    await expect(
      page.getByText(/Sent back to Workhorse · Round 1 of 2/i)
    ).toBeVisible({ timeout: 15000 });

    // State C: Wait for Approved verdict banner
    await expect(page.getByText(/issues? caught/i)).toBeVisible({
      timeout: 20000,
    });

    // Axe check on State C
    const axeC = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(axeC.violations).toEqual([]);

    // Walk all 4 tabs
    await page.getByRole("tab", { name: /Budget split/i }).click();
    await expect(
      page.getByRole("img", { name: /Budget split donut chart/i })
    ).toBeVisible();

    await page.getByRole("tab", { name: /Checklist/i }).click();
    const firstCheck = page.getByRole("checkbox").first();
    await firstCheck.check();
    await expect(page.getByText(/1\/7 done/i)).toBeVisible();

    await page.getByRole("tab", { name: /Review/i }).click();
    await expect(page.getByText(/Why this plan is ready to use/i)).toBeVisible();

    // P1 Refine: Cut budget to ₹50,000
    await page
      .getByLabel(/Ask the trio for a change/i)
      .fill("Cut the budget to ₹50,000");
    await page.getByRole("button", { name: /Apply change/i }).click();

    await expect(page.getByText("₹50,000").first()).toBeVisible({
      timeout: 15000,
    });

    // Visual regression snapshot of verified results view (per viewport)
    if (testInfo.project.name === "desktop-chrome") {
      await expect(page.locator("#studio")).toHaveScreenshot("studio-results-desktop.png", {
        maxDiffPixelRatio: 0.05,
      });
    }
  });

  test("Wireframe blueprint page has 0 Axe violations and switches states cleanly", async ({
    page,
  }) => {
    await page.goto("/wireframe");
    const axeWire = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(axeWire.violations).toEqual([]);

    await page.getByRole("button", { name: /State B: Live SSE Loop/i }).click();
    await expect(page.getByText(/SEND-BACK CARD/i)).toBeVisible();

    await page.getByRole("button", { name: /State C: Audited Plan/i }).click();
    await expect(page.getByText(/2 issues caught/i)).toBeVisible();
  });
});
