const path = require('path');
const fs = require('fs');
const { test, expect } = require('@playwright/test');

test.describe('TMS AI-Assisted End-to-End Flow', () => {
  test('Officer scans plate, accepts AI suggestion, saves challan; Admin views AI accuracy and >=3 anomaly flags', async ({
    page,
    context,
  }) => {
    const screenshotDir = path.resolve(__dirname, '../docs/screenshots');
    fs.mkdirSync(screenshotDir, { recursive: true });

    // 1. Login as Officer (works in both dev quick-login and strict production mode)
    const mePromise = page.waitForResponse(
      (r) => r.url().includes('/api/auth/me') && r.status() === 200
    );
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await mePromise;
    const officerQuickBtn = page.getByRole('button', { name: /Officer \(Rajesh\)/i });
    if (await officerQuickBtn.isVisible().catch(() => false)) {
      await officerQuickBtn.click();
    } else {
      await page.getByRole('button', { name: /Field Officer/i }).click();
      await page.getByLabel(/Username/i).fill('officer_rajesh');
      await page
        .getByLabel(/Password/i, { exact: false })
        .first()
        .fill('officer123');
    }
    await page.getByRole('button', { name: /Sign In as Officer/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // 2. Open Violations
    await page.goto('/violations');
    await expect(page.getByText(/Violations & Penalty Issuance/i)).toBeVisible();

    // Check mobile 360px layout has no horizontal scroll on Violations
    await page.setViewportSize({ width: 360, height: 800 });
    const violOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(violOverflow).toBe(false);
    await page.setViewportSize({ width: 1280, height: 800 });

    // 3. Scan fixture photo using mock provider
    const fixturePath = path.resolve(__dirname, '../server/scripts/fixtures/clear.png');
    await page.locator('#plate-photo-input').setInputFiles(fixturePath);
    await expect(page.getByText(/AI read, please verify/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('KA-01-AB-1234').first()).toBeVisible();

    // 4. Suggest violation and accept
    await page.getByRole('button', { name: /Suggest with AI/i }).click();
    await page.locator('#ai-suggest-desc').fill('Two wheeler rider without helmet at junction');
    await page.getByRole('button', { name: /Get Suggestion/i }).click();
    await expect(page.getByText(/Suggested: No Helmet/i)).toBeVisible({ timeout: 10000 });
    await page.getByRole('button', { name: /Use this/i }).click();

    // 5. Set location, save violation, confirm challan toast, and save screenshot
    await page.getByRole('button', { name: /Ring Road Jn 4/i }).click();
    await page.getByRole('button', { name: /Issue Violation & Generate Challan/i }).click();
    await expect(page.getByText(/Violation recorded! Challan #/i)).toBeVisible({ timeout: 10000 });

    await page.screenshot({ path: path.join(screenshotDir, 'ai-flow.png'), fullPage: false });

    // 6. Switch to Admin session
    await context.clearCookies();
    const adminMePromise = page.waitForResponse(
      (r) => r.url().includes('/api/auth/me') && r.status() === 200
    );
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await adminMePromise;
    const adminQuickBtn = page.getByRole('button', { name: /Admin \(Sharma\)/i });
    if (await adminQuickBtn.isVisible().catch(() => false)) {
      await adminQuickBtn.click();
    } else {
      await page.getByRole('button', { name: /Supervisor Admin/i }).click();
      await page.getByLabel(/Username/i).fill('admin');
      await page
        .getByLabel(/Password/i, { exact: false })
        .first()
        .fill('admin123');
    }
    await page.getByRole('button', { name: /Sign In as Administrator/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // 7. Confirm ai_events recorded via /api/ai/metrics
    const metricsRes = await page.request.get('/api/ai/metrics');
    expect(metricsRes.status()).toBe(200);
    const metrics = await metricsRes.json();
    expect(metrics.plate_read.accepted).toBeGreaterThanOrEqual(1);
    expect(metrics.suggest.accepted).toBeGreaterThanOrEqual(1);

    // 8. Open /ai-insights and confirm AI accuracy card & >= 3 anomaly flags
    await page.goto('/ai-insights');
    await expect(page.getByText(/AI Accuracy & Officer Feedback/i)).toBeVisible();
    const signalCards = page.getByText(
      /Review recommended\. This is a statistical signal, not a finding of wrongdoing\./i
    );
    await expect(signalCards.first()).toBeVisible({ timeout: 10000 });
    const flagCount = await signalCards.count();
    expect(flagCount).toBeGreaterThanOrEqual(3);

    // Check mobile 360px layout has no horizontal scroll on AiInsights
    await page.setViewportSize({ width: 360, height: 800 });
    const insOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(insOverflow).toBe(false);
  });
});
