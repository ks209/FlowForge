import { expect, test } from '@playwright/test';
import { backendState, launch, openSection } from './app.mjs';

test('previews a component in a sandbox that cannot reach the app', async ({}, testInfo) => {
  const userDataDir = testInfo.outputPath('user-data');
  const { app, page } = await launch(userDataDir);
  try {
    await expect(backendState(page)).toHaveText('Backend ready');
    await openSection(page, 'UI Playground');
    const preview = page.frameLocator('iframe[title="Preview"]');
    // The table template, rendered from the sample data.
    await expect(preview.getByRole('cell', { name: 'Tea', exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('status').filter({ hasText: 'Preview, updated as you type' })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('playground.png') });

    // The code inside has no way to the bridge, the page or the app's storage.
    const frame = page.frames().find((candidate) => candidate.url().endsWith('/preview.html'));
    const reach = await frame.evaluate(() => {
      const tries = {};
      for (const [name, attempt] of Object.entries({
        bridge: () => typeof window.parent.reqo,
        page: () => window.parent.document.title,
        storage: () => localStorage.length,
        ownBridge: () => typeof window.reqo,
      })) {
        try {
          tries[name] = attempt();
        } catch {
          tries[name] = 'blocked';
        }
      }
      return tries;
    });
    expect(reach).toEqual({ bridge: 'blocked', page: 'blocked', storage: 'blocked', ownBridge: 'undefined' });

    await page.getByLabel('Start from').selectOption('cards');
    await expect(preview.getByText('Cake', { exact: true })).toBeVisible();
    await page.locator('.monaco-editor').nth(1).click(); // the data comes first
    await page.keyboard.press('Control+End');
    await page.keyboard.type('\nexport const broken = <div>;');
    await expect(page.getByRole('status').filter({ hasText: /Line \d+/ })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath('playground-error.png') });
  } finally {
    await app.close();
  }
});
