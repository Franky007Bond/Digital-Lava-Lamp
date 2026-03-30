const { test, expect } = require("@playwright/test");

test("homepage smoke test", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Digital Lava Lamp" })).toBeVisible();
    await expect(page.locator("#lavaCanvas")).toBeVisible();
    await expect(page.locator("#blobCount")).toBeVisible();
    await expect(page.locator("#speed")).toBeVisible();

    await page.locator("#blobCount").fill("8");
    await page.locator("#theme").selectOption("sunset-red");
    await page.reload();

    await expect(page.locator("#theme")).toHaveValue("sunset-red");
});
