const path = require('path');
const fs = require('fs');
const { test, expect } = require('@playwright/test');

const SCREENSHOT_DIR = path.resolve(__dirname, '../docs/screenshots');
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 360, height: 800 },
];

const PAGES_TO_VERIFY = [
  {
    path: '/dashboard',
    marker: /AI-powered municipal traffic enforcement|Real-time municipal traffic enforcement/i,
  },
  { path: '/vehicles', marker: /Vehicle Registry/i },
  { path: '/violations', marker: /Violations & Penalty Issuance/i },
  { path: '/challans', marker: /Challans & Revenue Management/i },
  { path: '/reports', marker: /Executive Analytics & Reports/i },
  { path: '/officers', marker: /Officer Directory & Authorization/i },
  { path: '/fines', marker: /Fines & Penalties Schedule/i },
  { path: '/audit', marker: /Security & System Audit Log/i },
  { path: '/ai-insights', marker: /AI & Statistical Insights/i },
];

test.describe('Production CSP Compliance & Multi-Viewport Responsive Layout', () => {
  test('Loads built client under NODE_ENV=production CSP with 0 CSP/page errors and no horizontal overflow at 360/768/1440px', async ({
    page,
  }) => {
    test.setTimeout(90000);
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

    const cspErrors = [];
    const pageErrors = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        if (/content security policy|csp|refused to/i.test(text)) {
          cspErrors.push(text);
        }
      }
    });

    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });

    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', (e) => {
        window.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
      });
    });

    // Verify strict production CSP header on served HTML response
    const loginResp = await page.goto('/login', { waitUntil: 'networkidle' });
    expect(loginResp.status()).toBe(200);
    const cspHeader = loginResp.headers()['content-security-policy'] || '';
    expect(cspHeader).toContain("script-src 'self'");
    expect(cspHeader).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(cspHeader).not.toMatch(/script-src[^;]*'unsafe-eval'/);

    // Sign in as Supervisor Admin via credential inputs
    await page.getByRole('button', { name: /Supervisor Admin/i }).click();
    await page.getByLabel(/Username/i).fill('admin');
    await page
      .getByLabel(/Password/i, { exact: false })
      .first()
      .fill('admin123');
    await page.getByRole('button', { name: /Sign In as Administrator/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Verify Dashboard across 1440px, 768px, and 360px + capture desktop/tablet screenshots
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(
        page.getByText(
          /AI-powered municipal traffic enforcement|Real-time municipal traffic enforcement/i
        )
      ).toBeVisible();

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `Dashboard horizontal overflow at ${vp.width}px`).toBe(false);

      if (vp.name === 'desktop') {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, 'desktop_1440.png'),
          fullPage: false,
        });
      } else if (vp.name === 'tablet') {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, 'tablet_768.png'),
          fullPage: false,
        });
      }
    }

    // Verify every primary & admin route at 360px mobile and 1440px desktop
    for (const route of PAGES_TO_VERIFY) {
      for (const vp of [
        { name: 'mobile', width: 360, height: 800 },
        { name: 'desktop', width: 1440, height: 900 },
      ]) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto(route.path, { waitUntil: 'domcontentloaded' });
        await expect(page.getByText(route.marker).first()).toBeVisible({ timeout: 10000 });
        await page.waitForTimeout(250);

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > document.documentElement.clientWidth
        );
        expect(overflow, `${route.path} horizontal overflow at ${vp.width}px`).toBe(false);

        if (vp.width === 360 && route.path === '/vehicles') {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, 'mobile_360_vehicles.png'),
            fullPage: false,
          });
        } else if (vp.width === 360 && route.path === '/violations') {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, 'mobile_360_violations.png'),
            fullPage: false,
          });
        } else if (vp.width === 360 && route.path === '/challans') {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, 'mobile_360_challans.png'),
            fullPage: false,
          });
        }
      }
    }

    const domCspViolations = await page.evaluate(() => window.__cspViolations || []);
    expect(domCspViolations).toEqual([]);
    expect(cspErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
