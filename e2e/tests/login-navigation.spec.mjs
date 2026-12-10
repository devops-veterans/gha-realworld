import { test, expect } from "@playwright/test";

const DEMO_EMAIL = process.env.E2E_EMAIL || "demo@realworld.demo";
const DEMO_PASSWORD = process.env.E2E_PASSWORD || "demo1234";
const DEMO_USERNAME = process.env.E2E_USERNAME || "demo";

test.describe("RealWorld Conduit · Flujo crítico E2E (Gate Pre-Deploy)", () => {
  test("login exitoso y navegación por Feed, Artículo, Settings y Perfil", async ({
    page,
  }) => {
    // 1. Abrir la página principal y navegar a Sign in
    await page.goto("/");
    const navbar = page.locator("nav.navbar");
    await expect(navbar).toContainText("conduit");

    await navbar.getByRole("link", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

    // 2. Iniciar sesión con el usuario demo sembrado
    await page.locator('input[name="email"]').fill(DEMO_EMAIL);
    await page.locator('input[name="password"]').fill(DEMO_PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(
      navbar.getByRole("link", { name: DEMO_USERNAME }),
    ).toBeVisible();

    // 3. Click 1: Cambiar entre Your Feed y Global Feed
    const feedToggle = page.locator(".feed-toggle");
    await feedToggle.getByRole("link", { name: "Your Feed" }).click();
    await expect(
      feedToggle.getByRole("link", { name: "Your Feed" }),
    ).toHaveClass(/active/);

    await feedToggle.getByRole("link", { name: "Global Feed" }).click();
    await expect(
      feedToggle.getByRole("link", { name: "Global Feed" }),
    ).toHaveClass(/active/);

    // 4. Click 2: Abrir un artículo del Global Feed y verificar su contenido
    const firstArticle = page.locator(".article-preview a.preview-link").first();
    await expect(firstArticle).toBeVisible();
    const articleTitle = (await firstArticle.locator("h1").textContent())?.trim();
    expect(articleTitle).toBeTruthy();

    await firstArticle.click();
    await expect(page.locator(".article-page .banner h1")).toHaveText(
      articleTitle,
    );

    // 5. Click 3: Ir a Settings y luego al Perfil del usuario autenticado
    await navbar.getByRole("link", { name: "Settings" }).click();
    await expect(
      page.getByRole("heading", { name: "Your Settings" }),
    ).toBeVisible();
    await expect(page.locator('input[name="email"]')).toHaveValue(DEMO_EMAIL);

    await navbar.getByRole("link", { name: DEMO_USERNAME }).click();
    await expect(page.locator(".profile-page .user-info h4")).toHaveText(
      DEMO_USERNAME,
    );
    await expect(
      page.getByRole("link", { name: /Edit Profile Settings/i }),
    ).toBeVisible();
  });
});
