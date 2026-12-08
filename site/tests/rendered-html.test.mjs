import assert from "node:assert/strict";
import test, { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { unstable_dev } from "wrangler";

let worker;

before(async () => {
  worker = await unstable_dev(
    fileURLToPath(new URL("../dist/server/index.js", import.meta.url)),
    {
      config: fileURLToPath(
        new URL("../dist/server/wrangler.json", import.meta.url),
      ),
      local: true,
      ip: "127.0.0.1",
      port: 0,
      persist: false,
      logLevel: "error",
      experimental: {
        disableExperimentalWarning: true,
        disableDevRegistry: true,
      },
    },
  );
});

after(async () => {
  await worker?.stop();
});

async function render(pathname) {
  return worker.fetch(pathname, { headers: { accept: "text/html" } });
}

test("server-renders the landing page and social metadata", async () => {
  const response = await render("/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Code Folder Sync<\/title>/i);
  assert.match(html, /<main>/i);
  assert.match(html, /aria-label="Product capabilities"/i);
  assert.match(html, /https:\/\/codefoldersync\.ctx9\.com\/og\.png/i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("server-renders a documentation detail route with local navigation", async () => {
  const response = await render("/docs/how-it-works");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /<title>How sync works · Code Folder Sync<\/title>/i);
  assert.match(html, /aria-label="Documentation navigation"/i);
  assert.match(html, /aria-label="On this page"/i);
  assert.doesNotMatch(html, /property="og:image"/i);
});
