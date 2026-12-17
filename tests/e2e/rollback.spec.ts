import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function exportJournal(page: Page) {
  await page.getByRole('button', { name: 'Journal backups' }).click();
  const backups = page.getByRole('dialog', { name: 'Journal backups' });
  const download = page.waitForEvent('download');
  await backups.getByRole('button', { name: 'Download backup', exact: true }).click();
  return readFile(await (await download).path());
}

test('previous backup, upgrade and rollback keep journal records on the same origin', async ({ browser, baseURL }) => {
  test.skip(!process.env.ATLAS_ROLLBACK_DIR, 'Supply ATLAS_ROLLBACK_DIR with the previous dist directory.');
  const url = new URL('/atlas/#/place/prt', baseURL).href;
  const oldBuild = { 'x-atlas-build': 'previous' };
  const older = await browser.newContext({ extraHTTPHeaders: oldBuild });
  const current = await browser.newContext();
  try {
    const oldPage = await older.newPage();
    await oldPage.goto(url);
    const oldEntrypoint = await oldPage.locator('script[type=module][src]').getAttribute('src');
    await oldPage.getByRole('button', { name: /Open travel journal/ }).click();
    const oldJournal = oldPage.getByRole('dialog', { name: /Travel journal.*Portugal/ });
    await oldJournal.getByLabel('Private place note').fill('Example note from the previous build');
    await oldJournal.getByRole('button', { name: 'Dream', exact: true }).click();
    await expect(oldJournal.getByRole('status')).toHaveText('Saved on this device.');
    await oldJournal.getByRole('button', { name: 'Close dialog' }).click();
    const olderBackup = await exportJournal(oldPage);

    const page = await current.newPage();
    await page.goto(url);
    const newEntrypoint = await page.locator('script[type=module][src]').getAttribute('src');
    expect(newEntrypoint).not.toBe(oldEntrypoint);
    await page.getByRole('button', { name: 'Journal backups' }).click();
    const backups = page.getByRole('dialog', { name: 'Journal backups' });
    await expect(backups.getByRole('button', { name: 'Choose backup file' })).toBeEnabled();
    await backups.getByLabel('Atlas backup file').setInputFiles({
      name: 'previous-build.json', mimeType: 'application/json', buffer: olderBackup,
    });
    await backups.getByRole('button', { name: 'Replace journal' }).click();
    await expect(backups.getByRole('status')).toHaveText('Journal restored on this device.');
    await backups.getByRole('button', { name: 'Close dialog' }).click();
    await page.getByRole('button', { name: /Open travel journal/ }).click();
    const journal = page.getByRole('dialog', { name: /Travel journal.*Portugal/ });
    await expect(journal.getByLabel('Private place note')).toHaveValue('Example note from the previous build');
    await journal.getByRole('button', { name: 'Mark visited' }).click();
    await journal.getByLabel('Visit memory').fill('Example memory recorded on the candidate');
    await journal.getByLabel('Keep my existing wish').check();
    await journal.getByRole('button', { name: 'Save visit' }).click();
    await expect(journal.getByText('Example memory recorded on the candidate')).toBeVisible();
    await journal.getByRole('button', { name: 'Close dialog' }).click();
    const currentBackup = JSON.parse((await exportJournal(page)).toString());

    await current.setExtraHTTPHeaders(oldBuild);
    await page.reload();
    await expect(page.locator('script[type=module][src]')).toHaveAttribute('src', oldEntrypoint!);
    await expect(page.getByRole('button', { name: /Open travel journal/ })).toContainText('Visited · Dream return');
    const rolledBack = JSON.parse((await exportJournal(page)).toString());
    expect(rolledBack.visits).toEqual(currentBackup.visits);
    expect(rolledBack.preferences).toEqual(currentBackup.preferences);
  } finally {
    await current.close();
    await older.close();
  }
});
