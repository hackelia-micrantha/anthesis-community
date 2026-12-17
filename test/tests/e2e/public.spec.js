const { test, expect } = require('@playwright/test');
const http = require('http');
const fs = require('fs');
const path = require('path');

const webRoot = path.resolve(__dirname, '../../../web');
let server, port;

function contentTypeFor(file) {
  const ext = path.extname(file).toLowerCase();
  const map = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.pdf': 'application/pdf', '.json': 'application/json', '.txt': 'text/plain' };
  return map[ext] || 'application/octet-stream';
}

async function startServer() {
  server = http.createServer((req, res) => {
    try {
      let reqPath = decodeURIComponent(req.url.split('?')[0]);
      if (reqPath === '/') reqPath = '/index.html';
      const filePath = path.join(webRoot, reqPath);
      if (!filePath.startsWith(webRoot)) {
        res.statusCode = 403; res.end('forbidden'); return;
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.statusCode = 404; res.end('not found'); return;
      }
      const data = fs.readFileSync(filePath);
      res.setHeader('Content-Type', contentTypeFor(filePath));
      res.statusCode = 200;
      res.end(data);
    } catch (err) {
      res.statusCode = 500; res.end('error');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
}

async function stopServer() {
  if (server) await new Promise((resolve) => server.close(resolve));
}

test.beforeAll(async () => {
  await startServer();
  console.log('Started local static server on port', port);
});

test.afterAll(async () => {
  await stopServer();
});

test.describe('Public website', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`http://127.0.0.1:${port}/`);
  });

  test('research homepage identifies the project and remains non-indexable', async ({ page }) => {
    await expect(page).toHaveTitle('Anthesis — Research in governed agentic systems');
    await expect(page.locator('.brand')).toContainText('Anthesis');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Researching authorization in agentic systems.');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
    await expect(page.locator('script')).toHaveCount(1);
    await expect(page.locator('script')).toHaveAttribute('src', 'theme.js');
    await expect(page.locator('.preview')).toHaveCount(0);
    await expect(page.locator('footer')).not.toContainText('not a production release');
  });

  test('homepage exposes the constrained trial, proof runbooks, and public community', async ({ page }) => {
    const experiments = page.locator('#experiments');
    await expect(experiments.getByRole('heading', { name: 'Reference trial' })).toBeVisible();
    await expect(experiments.getByRole('heading', { name: '27 general synthetic scenarios' })).toBeVisible();
    await expect(experiments.getByText('9 packs', { exact: true })).toBeVisible();
    await expect(experiments.getByText(/not executions of those declared effects/)).toBeVisible();
    await expect(experiments.getByText(/two hard-denied attempts.*raw writer and out-of-scope write/)).toBeVisible();
    await expect(experiments.getByText(/Neither establishes universal containment/)).toBeVisible();
    await expect(experiments.getByRole('link', { name: 'Try Anthesis: setup and reference trial' }))
      .toHaveAttribute('href', 'https://github.com/hackelia-micrantha/anthesis-community/blob/main/docs/product/try-anthesis.md');
    for (const [label, path] of [
      ['Operator runbook', 'docs/runbooks/governance-lab-demo.md'],
      ['Scenario catalog', 'docs/scenarios/demo-packs.md'],
      ['Inference-integrity runbook', 'docs/runbooks/inference-integrity-demo.md'],
      ['full-verification runbook', 'docs/runbooks/full-verification.md'],
    ]) {
      await expect(experiments.getByRole('link', { name: label }))
        .toHaveAttribute('href', 'https://github.com/ryjen/anthesis-governance-lab/blob/main/' + path);
    }
    await expect(page.locator('.hero .frame')).toBeVisible();
    await expect(page.locator('.hero').getByText(/approval-required and deny stop dispatch/)).toBeVisible();
    await expect(page.locator('#community').getByRole('link', { name: 'Community repository' }))
      .toHaveAttribute('href', 'https://github.com/hackelia-micrantha/anthesis-community');
    await expect(page.locator('.hero .links a').first()).toHaveAttribute('href', '#experiments');
  });

  test('research hypotheses preserve the real enforcement boundary and maturity', async ({ page }) => {
    const modes = page.locator('#integrations');
    await expect(modes.locator('tbody tr')).toHaveCount(6);
    await expect(modes.getByText(/Ollama on a MacBook/)).toBeVisible();
    await expect(modes.getByText(/no turnkey laptop sandbox or released cross-platform adapters/)).toBeVisible();
    await expect(modes.getByText(/A local policy decision does not guarantee local data handling/)).toBeVisible();
    await expect(page.locator('#architecture').getByText(/not a generally available distribution/)).toBeVisible();
    await expect(page.locator('#architecture').getByText(/Not in the runtime critical path/)).toBeVisible();
    for (const label of ['Runnable now', 'Reference integration', 'In development']) {
      await expect(page.locator('#status').getByText(label, { exact: true }).first()).toBeVisible();
    }
  });

  test('linked platform responsibility map retains sovereignty and integration caveats', async ({ page }) => {
    const section = page.locator('#integrations');
    await expect(section.getByText(/not a security ranking/)).toBeVisible();
    await expect(page.locator('#status').getByText(/Data sovereignty is an end-to-end property/)).toBeVisible();
    await expect(section.getByText(/not claims that every adapter is released/)).toBeVisible();
    await expect(section.getByRole('link', { name: 'use cases and platform responsibility map' }))
      .toHaveAttribute('href', 'https://github.com/hackelia-micrantha/anthesis-community/blob/main/docs/product/where-anthesis-fits.md');
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('mobile navigation is keyboard-accessible and legacy fragments resolve without script', async ({ page, browser }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#main')).toBeFocused();
    await expect(page).toHaveURL(/#main$/);
    const nav = page.getByRole('navigation', { name: 'Primary' });
    await expect(nav.getByRole('link', { name: 'Experiments' })).toBeVisible();
    await nav.getByRole('link', { name: 'Experiments' }).click();
    await expect(page).toHaveURL(/#experiments$/);
    const context = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark', viewport: { width: 320, height: 844 } });
    try {
      const noScriptPage = await context.newPage();
      await noScriptPage.goto(`http://127.0.0.1:${port}/`);
      await expect(noScriptPage.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(noScriptPage.getByRole('navigation', { name: 'Primary' })).toBeVisible();
      await expect(noScriptPage.locator('#theme-settings')).toBeHidden();
      expect(await noScriptPage.locator('html').evaluate(el => getComputedStyle(el).backgroundColor)).toBe('rgb(17, 17, 17)');
      for (const fragment of ['top', 'nav-links', 'trial', 'components', 'proof', 'platforms', 'use-cases', 'collaborate', 'learn-more', 'status', 'integrations']) {
        await expect(noScriptPage.locator('#' + fragment)).toHaveCount(1);
      }
    } finally { await context.close(); }
  });

  test('project brief explains gateway, enforcement, and reference trial', async ({ page }) => {
    await page.goto(`http://127.0.0.1:${port}/project-brief.html`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anthesis');
    await expect(page.getByText('Portable, self-hostable governance for data sovereignty in agentic AI.')).toBeVisible();
    await expect(page.getByRole('link', { name: /Follow the reference trial/ }))
      .toHaveAttribute('href', 'https://github.com/hackelia-micrantha/anthesis-community/blob/main/docs/product/try-anthesis.md');
    await expect(page.getByText(/does not make an AI model's reasoning deterministic/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Bring one real workflow and test the boundary.' })).toBeVisible();
    await expect(page.getByText(/Evaluation request:/)).toBeVisible();
    await expect(page.getByText(/Feedback sought:/)).toBeVisible();
    await expect(page.getByRole('link', { name: 'Discuss an agentic-system trial →' }))
      .toHaveAttribute('href', 'mailto:services@micrantha.com?subject=Anthesis%20agentic%20system%20trial');
    await expect(page.locator('.nav-community'))
      .toHaveAttribute('href', 'https://github.com/hackelia-micrantha/anthesis-community');
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });

  test('responsive research homepage retains content, navigation, and theme accessibility', async ({ page }) => {
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme });
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        await expect(page.locator('.hero .frame')).toBeVisible();
        await expect(page.locator('.hero .links a').first()).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
          `unexpected ${colorScheme} horizontal overflow at ${width}px`).toBe(true);
      }
    }
    await page.emulateMedia({ colorScheme: 'light', forcedColors: 'active', reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 320, height: 844 });
    await expect(page.getByRole('region', { name: 'Integration modes and bypass questions' })).toBeVisible();
    const table = page.getByRole('region', { name: 'Integration modes and bypass questions' });
    for (const name of ['System responsibilities and boundaries', 'Integration modes and bypass questions', 'Research status and qualification boundaries']) {
      await expect(page.getByRole('region', { name, exact: true })).toHaveCount(1);
    }
    await expect(page.locator('#status').getByText(/correct policy decisions alone do not establish containment/)).toBeVisible();
    await table.focus();
    await expect(table).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await expect(page.getByRole('link', { name: 'Anthesis whitepaper' })).toHaveAttribute('href', 'anthesis.pdf');
    await expect(page.getByRole('link', { name: 'Project brief' })).toHaveAttribute('href', 'project-brief.html');
    await expect(page.getByRole('link', { name: 'Security policy' })).toHaveAttribute('href', 'security-policy.html');
  });

  test('package-backed theme follows System, overrides, persistence and keyboard reset', async ({ page }) => {
    const root = page.locator('html');
    const toggle = page.getByRole('button', { name: 'Dark mode' });
    await expect(page.locator('#theme-settings button')).toHaveCount(1);
    await expect(toggle).toHaveAccessibleDescription(/press Shift\+Enter or Shift\+Space/i);
    const scheme = () => root.evaluate(el => getComputedStyle(el).colorScheme);
    const canvas = () => root.evaluate(el => getComputedStyle(el).backgroundColor);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(root).not.toHaveAttribute('data-phyllotaxis-scheme', /.+/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    const lightCanvas = await canvas();
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    const darkCanvas = await canvas();
    expect(darkCanvas).not.toBe(lightCanvas);
    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'light');
    expect(await scheme()).toBe('light');
    expect(await canvas()).toBe(lightCanvas);
    await page.reload();
    await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'light');
    await toggle.click();
    await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    expect(await canvas()).toBe(darkCanvas);
    await toggle.focus();
    await page.keyboard.press('Shift+Enter');
    await expect(root).not.toHaveAttribute('data-phyllotaxis-scheme', /.+/);
    await expect(page.locator('#theme-state')).toHaveText('System: light');
    expect(await canvas()).toBe(lightCanvas);
    await toggle.press('Enter');
    await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'dark');
    await toggle.press('Shift+Space');
    await expect(root).not.toHaveAttribute('data-phyllotaxis-scheme', /.+/);
    await expect(page.locator('#theme-state')).toHaveText('System: light');
    expect(await page.evaluate(() => localStorage.getItem('anthesis.theme'))).toBeNull();
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
    await toggle.focus();
    expect(await toggle.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe('none');
    const rect = await toggle.boundingBox();
    expect(rect.width).toBeGreaterThanOrEqual(44);
    expect(rect.height).toBeGreaterThanOrEqual(44);
  });

  test('single theme control resets on a completed hold, cancels movement, and accepts the next click', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    const root = page.locator('html');
    const toggle = page.getByRole('button', { name: 'Dark mode' });
    await toggle.click();
    await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'dark');
    await toggle.click({ delay: 550 });
    await expect(root).not.toHaveAttribute('data-phyllotaxis-scheme', /.+/);
    expect(await page.evaluate(() => localStorage.getItem('anthesis.theme'))).toBeNull();
    await toggle.click();
    await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'dark');
    const r = await toggle.boundingBox();
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 15, y);
    await page.waitForTimeout(550);
    await page.mouse.up();
    await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'dark');
    await toggle.click();
    await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'light');
    await toggle.click({ delay: 550 });
    await expect(root).not.toHaveAttribute('data-phyllotaxis-scheme', /.+/);
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  });

  test('touch hold restores System and interrupted touch preserves the preference', async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: true, isMobile: true,
      colorScheme: 'light', viewport: { width: 390, height: 844 } });
    try {
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${port}/`);
      const root = page.locator('html');
      const toggle = page.getByRole('button', { name: 'Dark mode' });
      await toggle.tap();
      await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'dark');
      const rect = await toggle.boundingBox();
      const touchPoints = [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }];
      const cdp = await context.newCDPSession(page);
      const touch = (type, points = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
      await touch('touchStart', touchPoints);
      await page.waitForTimeout(550);
      await touch('touchCancel');
      await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'dark');
      await touch('touchStart', touchPoints);
      await page.waitForTimeout(550);
      await touch('touchEnd');
      await expect(root).not.toHaveAttribute('data-phyllotaxis-scheme', /.+/);
      expect(await page.evaluate(() => localStorage.getItem('anthesis.theme'))).toBeNull();
      await toggle.tap();
      await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'dark');
    } finally { await context.close(); }
  });

  test('theme preference safely degrades with unavailable storage or CSS', async ({ browser }) => {
    const context = await browser.newContext({ colorScheme: 'dark', viewport: { width: 320, height: 844 } });
    try {
      await context.addInitScript(() => {
        for (const method of ['getItem', 'setItem', 'removeItem']) {
          Object.defineProperty(Storage.prototype, method, { value() { throw new Error('storage unavailable'); } });
        }
      });
      const page = await context.newPage();
      const external = [];
      page.on('request', req => {
        if (!req.url().startsWith(`http://127.0.0.1:${port}/`)) external.push(req.url());
      });
      await page.goto(`http://127.0.0.1:${port}/`);
      const root = page.locator('html');
      const toggle = page.getByRole('button', { name: 'Dark mode' });
      await expect(toggle).toHaveAttribute('aria-pressed', 'true');
      await toggle.click();
      await expect(root).toHaveAttribute('data-phyllotaxis-scheme', 'light');
      await toggle.press('Shift+Enter');
      await expect(root).not.toHaveAttribute('data-phyllotaxis-scheme', /.+/);
      expect(external).toEqual([]);
      await page.route('**/assets/phyllotaxis/chroma.css', route => route.abort());
      await page.reload();
      await expect(page.locator('#theme-settings')).toBeHidden();
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Anthesis whitepaper' })).toBeVisible();
    } finally { await context.close(); }
  });

  test('security policy has a usable mobile menu and visible content without JavaScript', async ({ page, browser }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`http://127.0.0.1:${port}/security-policy.html`);
    const toggle = page.getByRole('button', { name: 'Menu' });
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.nav-links').getByRole('link', { name: 'Security.txt' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    const noScriptContext = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    try {
      const noScriptPage = await noScriptContext.newPage();
      await noScriptPage.goto(`http://127.0.0.1:${port}/security-policy.html`);
      await expect(noScriptPage.getByRole('heading', { name: 'Scope' })).toBeVisible();
      await expect(noScriptPage.locator('.nav-links').getByRole('link', { name: 'Home' })).toBeVisible();
      await expect(noScriptPage.locator('.nav-toggle')).toBeHidden();
      expect(await noScriptPage.getByRole('heading', { name: 'Scope' }).evaluate(
        (element) => getComputedStyle(element.closest('.reveal')).opacity
      )).toBe('1');
    } finally {
      await noScriptContext.close();
    }
  });

  test('health page responds with 200', async ({ request }) => {
    const r = await request.get(`http://127.0.0.1:${port}/health.html`);
    expect(r.status()).toBe(200);
  });
});
