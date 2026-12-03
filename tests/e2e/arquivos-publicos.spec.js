// Issue #108: arquivos de indexação servidos pelo site (antes, 404).
import { expect, test } from "@playwright/test";

test("robots.txt libera a indexação e aponta o sitemap", async ({ request }) => {
  const r = await request.get("/robots.txt");
  expect(r.status()).toBe(200);
  const texto = await r.text();
  expect(texto).toMatch(/User-agent: \*/);
  expect(texto).toMatch(/Sitemap: https:\/\/precojustofinal\.vercel\.app\/sitemap\.xml/);
});

test("sitemap.xml lista o endereço do app", async ({ request }) => {
  const r = await request.get("/sitemap.xml");
  expect(r.status()).toBe(200);
  expect(await r.text()).toContain("<loc>https://precojustofinal.vercel.app/</loc>");
});
