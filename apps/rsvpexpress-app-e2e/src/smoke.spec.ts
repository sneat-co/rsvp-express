import { test, expect } from '@playwright/test';

// Smoke scope (per decision): assert the app boots and routes resolve without
// crashing. Full "renders lists data" needs an authenticated session + seeded
// space (deferred), so an unauthenticated login redirect is the expected path.

test('app boots and redirects unauthenticated user to login', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  await page.goto('/');

  // Angular bootstrapped and rendered the app shell.
  await expect(page.locator('rsvpexpress-root')).toBeAttached();

  // Bootstrap + router + auth all work: root redirects to the login route.
  await page.waitForURL(/login/, { timeout: 20_000 });

  expect(pageErrors, `uncaught page errors:\n${pageErrors.join('\n')}`).toEqual(
    [],
  );
});

// Founder decision 2026-07-09: the landing CTAs must lead to a form an
// unauthenticated visitor can fill — NOT to the login page. /new-occasion is
// that form (form-first); sign-up happens at submit, with the draft preserved
// across the login round-trip. See docs/anonymous-flow.md.
test('anonymous visitor lands directly on the create-occasion form (no redirect until submit)', async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  await page.goto('/new-occasion?vertical=personal');

  await expect(page.locator('rsvpexpress-root')).toBeAttached();

  // The create form renders immediately, without any auth gate.
  await expect(page.locator('ion-input').first()).toBeVisible({
    timeout: 20_000,
  });
  await expect(page.locator('ion-datetime')).toBeAttached();

  // Crucially: we are still on the form — never bounced to /login.
  expect(new URL(page.url()).pathname).toBe('/new-occasion');

  // No no-account promises: publishing requires signing in (draft is saved).
  await expect(page.locator('body')).not.toContainText('No account needed');

  expect(pageErrors, `uncaught page errors:\n${pageErrors.join('\n')}`).toEqual(
    [],
  );
});

test('space-scoped lists route loads without crashing', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  // Lazy-loads the template space shell + lists route. Unauthenticated, this
  // redirects to login; the assertion is that the app handles it without throwing.
  await page.goto('/space/family/smoke-test-space/lists');

  await expect(page.locator('rsvpexpress-root')).toBeAttached();

  expect(pageErrors, `uncaught page errors:\n${pageErrors.join('\n')}`).toEqual(
    [],
  );
});
