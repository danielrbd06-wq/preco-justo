// Testes de navegador (Playwright): abrem o app de verdade, já compilado,
// e passam pelas telas como um usuário. Rodam no GitHub a cada Pull Request
// e nas sessões do Claude Code na nuvem.
import { defineConfig, devices } from "@playwright/test";

// Sessões na nuvem: o download do navegador é bloqueado, mas já há um Chrome
// instalado, indicado por CHROME_PATH (Issue #122). O CI ignora a variável e
// segue com o navegador do próprio Playwright.
const chromeLocal = !process.env.CI && process.env.CHROME_PATH ? process.env.CHROME_PATH : undefined;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: "http://localhost:4173",
    locale: "pt-BR",
    timezoneId: "America/Bahia",
    trace: "retain-on-failure",
    ...(chromeLocal && { launchOptions: { executablePath: chromeLocal } }),
  },
  projects: [
    { name: "celular", use: { ...devices["Pixel 5"], viewport: { width: 375, height: 812 } } },
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
  ],
  // Serve o build de produção (dist/). Rode "npm run build" antes.
  webServer: {
    command: "npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
  },
});
