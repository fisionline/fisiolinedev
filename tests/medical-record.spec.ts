import { test, expect } from '@playwright/test';

test.describe('Medical Record', () => {
    test.beforeEach(async ({ page }) => {
        // Monitor console logs
        page.on('console', msg => console.log(`BROWSER: ${msg.text()}`));

        // Mock patients list
        await page.route('**/api/patients*', async route => {
            const json = {
                data: [
                    {
                        IDP: '1',
                        Nome: 'João Silva',
                        Celular: '11999999999',
                        Email: 'joao@example.com',
                        Ativo: true,
                        Foto: null
                    }
                ],
                status: 'success',
                total: 1
            };
            await route.fulfill({ json, contentType: 'application/json', status: 200 });
        });

        // Mock specific patient details
        await page.route('**/api/patients/1', async route => {
            const json = {
                data: {
                    IDP: '1',
                    Nome: 'João Silva',
                    Celular: '11999999999',
                    Email: 'joao@example.com',
                    DataNasc: '1980-01-01',
                    Genero: 'Masculino',
                    Profissao: 'Engenheiro',
                    CPF: '123.456.789-00',
                    Endereco: 'Rua Teste, 123',
                    Ativo: true
                },
                status: 'success'
            };
            await route.fulfill({ json, contentType: 'application/json', status: 200 });
        });

        // Mock counts (if needed, responding with 0 or empty)
        await page.route('**/api/patients/1/avaliacoes/count', async route => {
            await route.fulfill({ json: { data: { total: 0 }, status: 'success' } });
        });

        const dummyJwt = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

        // Mock Supabase Auth Token (Login) - Broad pattern
        await page.route('**/auth/v1/*', async route => {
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
                await route.fulfill({ json, contentType: 'application/json', status: 200 });
            } else {
                await route.continue();
            }
        });

        // Mock Broad Supabase Rest API (to avoid JWT verification errors on other tables)
        await page.route('**/rest/v1/**', async route => {
            const url = route.request().url();
            // If it's the users table, we already have a specific mock for it
            if (url.includes('/rest/v1/users')) {
                return route.continue();
            }

            // For other tables, return empty success response
            await route.fulfill({
                json: [],
                status: 200,
                headers: { 'content-range': '0-0/0' }
            });
        });

        // Mock Users Table (checkUserStatus)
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
            await (window as any).supabase.auth.setSession(session);
        });

        // Wait for Sidebar to appear and verify success
        await expect(page.getByText('Pacientes', { exact: true }).first()).toBeVisible({ timeout: 15000 });

        // Navigate to Pacientes
        await page.getByText('Pacientes', { exact: true }).first().click();

        // Wait until patients list is populated
        await expect(page.getByText('João Silva')).toBeVisible();
    });

    test('should open medical record and show tabs', async ({ page }) => {
        // Click on the patient
        await page.getByText('João Silva').click();

        // Verify header (shows selected patient name)
        await expect(page.locator('h1').getByText('João Silva')).toBeVisible();

        // Verify Tabs
        const tabs = [
            'Dados Pessoais',
            'Plano Terapêutico',
            'Avaliação Clínica',
            'Evolução',
            'Documentos'
        ];

        for (const tab of tabs) {
            // Logic for checking tabs. They might be buttons or list items.
            // Assuming they are visible text.
            await expect(page.getByText(tab)).toBeVisible();
        }
    });

    test('should switch tabs', async ({ page }) => {
        await page.getByText('João Silva').click();

        // Click on 'Plano Terapêutico'
        await page.getByText('Plano Terapêutico').click();

        // Verify content of Plano Terapêutico (might be empty or have specific headers)
        // Checking for a unique element in that tab would be good.
        // Based on knowledge, it might have a text area or 'Salvar' button.
        await expect(page.getByRole('button', { name: /Salvar Alterações/i })).toBeVisible();
    });
});
