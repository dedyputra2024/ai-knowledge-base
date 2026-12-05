import { expect, test } from '@playwright/test';

test.describe('ApexDocs AI Knowledge Base & RAG Portal', () => {
  test('navigates documentation 3-column reader and copies code snippet', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', {
        name: /Technical documentation with verifiable answers/i,
      }),
    ).toBeVisible();

    await page.getByRole('link', { name: /Read Documentation/i }).click();
    await expect(page).toHaveURL(/\/docs\/platform-overview/);
    await expect(
      page.getByRole('heading', { name: 'Platform Architecture Overview' }),
    ).toBeVisible();
    await expect(page.getByLabel('Table of contents')).toBeVisible();

    const copyBtn = page.getByRole('button', { name: 'Copy code snippet' }).first();
    await expect(copyBtn).toBeVisible();
    await copyBtn.click();
  });

  test('opens instant search (Cmd+K) and filters articles', async ({ page }) => {
    await page.goto('/docs');
    await page.keyboard.press('Control+k');
    const searchInput = page.getByLabel('Search documentation');
    await expect(searchInput).toBeVisible();
    await searchInput.fill('pgvector');
    await expect(
      page.getByText(/Supabase pgvector & Hybrid Search Scoring/i).first(),
    ).toBeVisible();
  });

  test('streams grounded RAG answer with citations and blocks out-of-scope queries', async ({
    page,
  }) => {
    await page.goto('/docs/platform-overview');
    await page.getByRole('button', { name: /Ask AI/i }).first().click();

    await expect(page.getByLabel('AI Documentation Assistant')).toBeVisible();

    // 1. In-domain RAG question returns citations
    await page.getByRole('button', { name: /Sanity → pgvector Sync/i }).click();
    await expect(page.getByText(/Verified Sources/i)).toBeVisible({
      timeout: 15_000,
    });

    // 2. Out-of-scope question triggers < 0.70 guardrail
    await page.getByRole('button', { name: /Test Guardrail/i }).click();
    await expect(page.getByText(/Guardrail Triggered/i)).toBeVisible({
      timeout: 15_000,
    });
  });

  test('renders RAG Playground and CMS Studio pages cleanly', async ({ page }) => {
    await page.goto('/architecture');
    await expect(
      page.getByRole('heading', { name: /Interactive Hybrid Search Playground/i }),
    ).toBeVisible();
    await expect(page.getByText(/PASSED/i)).toBeVisible();

    await page.goto('/studio');
    await expect(
      page.getByRole('heading', { name: /CMS Studio & Webhook Simulator/i }),
    ).toBeVisible();
    await page.getByRole('button', { name: /Trigger Publish Webhook/i }).click();
    await expect(page.getByText(/"ok": true/i)).toBeVisible({ timeout: 10_000 });
  });
});
