import { test, expect } from '@playwright/test';

test.describe('Patient Management', () => {
    test.beforeEach(async ({ page }) => {
        // Mock API responses
        await page.route('**/api/patients*', async route => {
            console.log('MOCK: Intercepted Patients Request:', route.request().method(), route.request().url());
            const json = {
                data: [
                    {
                        IDP: '1',
                        Nome: 'João Silva',
                        Celular: '11999999999',
                        Email: 'joao@example.com',
                        Ativo: true,
                        Foto: null
                    },
                    {
                        IDP: '2',
                        Nome: 'Maria Souza',
                        Celular: '11888888888',
                        Email: 'maria@example.com',
                        Ativo: true,
                        Foto: null
                    }
                ],
                status: 'success',
                total: 2
            };
            await route.fulfill({ json, contentType: 'application/json', status: 200 });
        });

        // Monitor network requests
        page.on('console', msg => console.log(`BROWSER: ${msg.text()}`));

        const dummyJwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

        // Mock Supabase Auth Token (Login) - Broad pattern
        await page.route('**/auth/v1/*', async route => {
            console.log('MOCK: Intercepted Auth Request:', route.request().url(), route.request().method());

            if (route.request().url().includes('token')) {
                const json = {
                    access_token: dummyJwt,
                    token_type: 'bearer',
                    expires_in: 3600,
                    refresh_token: 'fake-refresh-token',
                    user: {
                        id: 'fake-user-id',
                        aud: 'authenticated',
                        role: 'authenticated',
                        email: 'douglas@fisionline.com',
                        app_metadata: { provider: 'email' },
                        user_metadata: { nome: 'Douglas' }
                    }
                };
                await route.fulfill({
                    json,
                    contentType: 'application/json',
                    status: 200
                });
            } else {
                await route.continue();
            }
        });

        // Mock Broad Supabase Rest API (to avoid JWT verification errors on other tables)
        await page.route('**/rest/v1/**', async route => {
            const url = route.request().url();
            if (url.includes('/rest/v1/users')) {
                return route.continue();
            }
            await route.fulfill({
                json: [],
                status: 200,
                headers: { 'content-range': '0-0/0' }
            });
        });

        // Mock Users Table (checkUserStatus vs fetchProfessionals)
        await page.route('**/rest/v1/users*', async route => {
            const json = {
                id: 'fake-user-id',
                nome: 'Douglas',
                email: 'douglas@fisionline.com',
                role: 'authenticated',
                status: 'active',
                payment_status: 'active',
                trial_ends_at: new Date(Date.now() + 10000000).toISOString(),
                welcome_modal_seen: true
            };

            const headers = route.request().headers();
            const accept = headers['accept'] || '';

            // Check if client expects a single object (e.g. .single())
            const isSingle = accept.includes('application/vnd.pgrst.object+json');

            await route.fulfill({
                json: isSingle ? json : [json],
                contentType: 'application/json',
                status: 200
            });
        });

        // Mock Team API (App level)
        await page.route('**/api/team*', async route => {
            await route.fulfill({
                json: { status: 'success', data: [] },
                contentType: 'application/json',
                status: 200
            });
        });

        // Navigate to app first to load scripts
        await page.goto('/');

        // Inject Session directly via exposed Supabase client
        await page.waitForFunction(() => !!(window as any).supabase);
        await page.evaluate(async () => {
            // Valid-looking dummy JWT (standard example)
            const dummyJwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

            const session = {
                access_token: dummyJwt,
                token_type: 'bearer',
                expires_in: 3600,
                refresh_token: 'fake-refresh-token',
                user: {
                    id: 'fake-user-id',
                    aud: 'authenticated',
                    role: 'authenticated',
                    email: 'douglas@fisionline.com',
                    app_metadata: { provider: 'email' },
                    user_metadata: { nome: 'Douglas' }
                }
            };
            const { error } = await (window as any).supabase.auth.setSession(session);
            if (error) console.log('BROWSER: setSession Error:', error);
            else console.log('BROWSER: setSession Success');
        });

        // Wait for auth state change to trigger App re-render.
        // If setSession triggers onAuthStateChange, App will catch it.
        // checkUserStatus will run.
        // Our 'users' mock (Step 8491) will be hit.

        // Wait for Sidebar to appear and verify success
        // Use .first() to avoid strict mode violation if multiple exist
        await expect(page.getByText('Pacientes', { exact: true }).first()).toBeVisible({ timeout: 15000 });


    });

    test('should display patients list', async ({ page }) => {
        // Navigate to Patients view (via Sidebar)
        // Sidebar should be visible after login
        // Need to find Sidebar button for 'Pacientes'

        // Use locator for sidebar item. Assuming text 'Pacientes'.
        // Use visible button to avoid ambiguity
        await page.getByText('Pacientes', { exact: true }).first().click();

        // Verify we are on Patients view
        await expect(page.getByText('Add novo paciente')).toBeVisible();

        // Verify list headers or content
        await expect(page.getByText('João Silva')).toBeVisible();
        await expect(page.getByText('Maria Souza')).toBeVisible();
    });

    test('should open add patient modal', async ({ page }) => {
        await page.getByText('Pacientes', { exact: true }).first().click();

        // Click "Novo Paciente" button
        await page.getByRole('button', { name: /Novo Paciente/i }).click();

        // Check modal title
        await expect(page.getByRole('heading', { name: /Cadastrar Paciente/i })).toBeVisible();
        await expect(page.getByPlaceholder('Nome Completo')).toBeVisible();
    });
});
