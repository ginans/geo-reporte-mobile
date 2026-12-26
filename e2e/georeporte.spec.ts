import fs from 'node:fs';
import path from 'node:path';
import { expect, Page, test, TestInfo } from '@playwright/test';

interface MockReportRow {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  photo_data_url: string | null;
  latitude: number | null;
  longitude: number | null;
  accuracy_meters: number | null;
  address: string | null;
  commune: string | null;
  weather_temp_c: number | null;
  weather_condition: string | null;
  weather_code: number | null;
  created_at: string;
  updated_at: string;
}

const SCREENSHOTS_DIR = path.resolve(__dirname, '../screenshots');
const SAMPLE_IMAGE_BUFFER = fs.readFileSync(path.resolve(__dirname, '../assets/icon.png'));

async function maybeCapture(page: Page, testInfo: TestInfo, fileName: string) {
  if (testInfo.project.name !== 'android-pixel7') return;
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, fileName), fullPage: false });
}

async function setupApiMocks(page: Page, initialRows: MockReportRow[] = []) {
  const rows: MockReportRow[] = [...initialRows];
  const forbiddenCorsHits: string[] = [];
  let seq = 1;

  const mockUser = {
    id: 'user-e2e-001',
    email: 'usertest@georeporte.dev',
    user_metadata: { full_name: 'UserTest Inspector' },
  };

  await page.route('**/auth/v1/signup**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        access_token: 'mock-jwt-token',
        refresh_token: 'mock-refresh-token',
        expires_in: 3600,
        user: mockUser,
      }),
    });
  });

  await page.route('**/auth/v1/token**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        access_token: 'mock-jwt-token',
        refresh_token: 'mock-refresh-token',
        expires_in: 3600,
        user: mockUser,
      }),
    });
  });

  await page.route('**/auth/v1/logout**', async (route) => {
    await route.fulfill({ status: 204, body: '' });
  });

  await page.route('**/reverse**', async (route) => {
    if (route.request().headers()['x-client-app']) {
      forbiddenCorsHits.push('reverse:x-client-app');
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        address: {
          road: 'Av. Providencia',
          house_number: '1980',
          suburb: 'Providencia',
        },
      }),
    });
  });

  await page.route('**/forecast**', async (route) => {
    if (route.request().headers()['x-client-app']) {
      forbiddenCorsHits.push('forecast:x-client-app');
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        current: {
          temperature_2m: 23.8,
          weather_code: 0,
          wind_speed_10m: 10.4,
        },
      }),
    });
  });

  await page.route('**/rest/v1/reports**', async (route) => {
    const req = route.request();
    const method = req.method();
    const url = new URL(req.url());

    if (method === 'GET') {
      let filtered = [...rows];
      const statusParam = url.searchParams.get('status');
      if (statusParam?.startsWith('eq.')) {
        const expected = statusParam.slice(3);
        filtered = filtered.filter((r) => r.status === expected);
      }
      const categoryParam = url.searchParams.get('category');
      if (categoryParam?.startsWith('eq.')) {
        const expected = categoryParam.slice(3);
        filtered = filtered.filter((r) => r.category === expected);
      }
      const orParam = url.searchParams.get('or');
      if (orParam) {
        const m = orParam.match(/ilike\.\*([^*,)]+)\*/i);
        const term = (m?.[1] ?? '').toLowerCase();
        if (term) {
          filtered = filtered.filter((r) =>
            `${r.title} ${r.description} ${r.address ?? ''} ${r.commune ?? ''}`
              .toLowerCase()
              .includes(term),
          );
        }
      }
      const total = filtered.length;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        headers: {
          'content-range': total === 0 ? '*/0' : `0-${total - 1}/${total}`,
        },
        body: JSON.stringify(filtered),
      });
      return;
    }

    if (method === 'POST') {
      const body = JSON.parse(req.postData() ?? '{}') as Partial<MockReportRow>;
      const now = new Date().toISOString();
      const created: MockReportRow = {
        id: `rep-uuid-${seq++}`,
        user_id: mockUser.id,
        title: body.title ?? '',
        description: body.description ?? '',
        category: body.category ?? 'other',
        priority: body.priority ?? 'medium',
        status: body.status ?? 'pending',
        photo_data_url: body.photo_data_url ?? null,
        latitude: body.latitude ?? null,
        longitude: body.longitude ?? null,
        accuracy_meters: body.accuracy_meters ?? null,
        address: body.address ?? null,
        commune: body.commune ?? null,
        weather_temp_c: body.weather_temp_c ?? null,
        weather_condition: body.weather_condition ?? null,
        weather_code: body.weather_code ?? null,
        created_at: now,
        updated_at: now,
      };
      rows.unshift(created);
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify([created]),
      });
      return;
    }

    if (method === 'PATCH') {
      const idFilter = url.searchParams.get('id') ?? '';
      const id = idFilter.replace(/^eq\./, '');
      const patch = JSON.parse(req.postData() ?? '{}') as Partial<MockReportRow>;
      const idx = rows.findIndex((r) => r.id === id);
      if (idx === -1) {
        await route.fulfill({ status: 404, body: JSON.stringify({ message: 'Not found' }) });
        return;
      }
      rows[idx] = { ...rows[idx], ...patch, updated_at: new Date().toISOString() };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([rows[idx]]),
      });
      return;
    }

    if (method === 'DELETE') {
      const idFilter = url.searchParams.get('id') ?? '';
      const id = idFilter.replace(/^eq\./, '');
      const idx = rows.findIndex((r) => r.id === id);
      if (idx >= 0) rows.splice(idx, 1);
      await route.fulfill({ status: 204, body: '' });
      return;
    }

    await route.continue();
  });

  return { rows, forbiddenCorsHits };
}

async function loginQuick(page: Page) {
  await page.getByTestId('auth-email-input').fill('usertest@georeporte.dev');
  await page.getByTestId('auth-password-input').fill('GeoReporte2026');
  await expect(page.getByTestId('auth-submit-btn')).toBeEnabled();
  await page.getByTestId('auth-submit-btn').click();
  await expect(page.getByTestId('tab-reports')).toBeVisible();
}

test.describe('GeoReporte E2E multi-dispositivo', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.clear();
    });
  });

  test('1. Autenticación con validación debounced en tiempo real', async ({ page }, testInfo) => {
    await setupApiMocks(page);
    await page.goto('/');

    // Validar que Login también exige mínimo 8 caracteres (alineado con registro)
    await page.getByTestId('auth-email-input').fill('usertest@georeporte.dev');
    await page.getByTestId('auth-password-input').fill('1234567');
    await expect(page.getByTestId('auth-password-error')).toContainText('8 caracteres', {
      timeout: 3000,
    });
    await expect(page.getByTestId('auth-submit-btn')).toBeDisabled();

    await page.getByText('Crear cuenta').first().click();
    await page.getByTestId('auth-fullname-input').fill('User123!');
    await page.getByTestId('auth-email-input').fill('correo-invalido');
    await page.getByTestId('auth-password-input').fill('abc');

    await expect(page.getByTestId('auth-fullname-error')).toBeVisible({ timeout: 3000 });
    await expect(page.getByTestId('auth-email-error')).toBeVisible({ timeout: 3000 });
    await expect(page.getByTestId('auth-password-error')).toBeVisible({ timeout: 3000 });
    await expect(page.getByTestId('auth-submit-btn')).toBeDisabled();

    await maybeCapture(page, testInfo, '01-auth-validacion.png');

    await page.getByTestId('auth-fullname-input').fill('UserTest Inspector');
    await page.getByTestId('auth-email-input').fill('usertest@georeporte.dev');
    await page.getByTestId('auth-password-input').fill('GeoReporte2026');
    await expect(page.getByTestId('auth-submit-btn')).toBeEnabled();

    await page.getByTestId('auth-submit-btn').click();
    await expect(page.getByTestId('reports-empty-state')).toBeVisible();
  });

  test('2. Crear incidencia con foto, GPS + Nominatim + Open-Meteo, buscar y filtrar', async ({
    page,
  }, testInfo) => {
    const api = await setupApiMocks(page);
    await page.goto('/');
    await loginQuick(page);

    await expect(page.getByTestId('reports-empty-state')).toBeVisible();
    await page.getByTestId('reports-create-first-btn').click();

    await page.getByTestId('form-title-input').fill('Bache profundo en calzada');
    await page
      .getByTestId('form-description-input')
      .fill('Hundimiento peligroso en la pista derecha frente al paradero principal.');
    await page.getByTestId('form-priority-high').click();

    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.getByTestId('form-gallery-btn').click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'evidencia-bache.png',
      mimeType: 'image/png',
      buffer: SAMPLE_IMAGE_BUFFER,
    });
    await expect(page.getByText(/evidencia-bache\.png/)).toBeVisible();

    await page.getByTestId('form-gps-btn').click();

    await expect(page.getByTestId('form-gps-preview')).toBeVisible();
    await expect(page.getByTestId('form-gps-preview').getByText(/Av\. Providencia 1980/)).toBeVisible();
    await expect(page.getByTestId('form-gps-preview').getByText(/Despejado/)).toBeVisible();
    expect(api.forbiddenCorsHits).toEqual([]);

    await page.getByTestId('form-gps-preview').scrollIntoViewIfNeeded();
    await maybeCapture(page, testInfo, '04-formulario-gps-clima.png');

    await page.getByTestId('form-submit-btn').click();
    await expect(page.getByText('Bache profundo en calzada')).toBeVisible();
    expect(api.rows[0]?.photo_data_url).toMatch(/^data:image\/jpeg;base64,/);

    await maybeCapture(page, testInfo, '02-lista-reportes.png');

    await page.getByTestId('reports-searchbar').fill('inexistente-xyz');
    await expect(page.getByTestId('reports-no-results-state')).toBeVisible({ timeout: 4000 });
    await page.getByTestId('reports-clear-filters-btn').click();
    await expect(page.getByText('Bache profundo en calzada')).toBeVisible();
  });

  test('3. Drawer lateral, detalle /reporte/:id, cambio de estado, edición y borrado', async ({
    page,
  }, testInfo) => {
    const now = new Date().toISOString();
    await setupApiMocks(page, [
      {
        id: 'rep-seed-001',
        user_id: 'user-e2e-001',
        title: 'Luminaria apagada en esquina',
        description: 'Poste sin encendido hace dos noches en la plaza principal.',
        category: 'streetlight',
        priority: 'medium',
        status: 'pending',
        photo_data_url: null,
        latitude: -33.4398,
        longitude: -70.6745,
        accuracy_meters: 7,
        address: 'Compañía de Jesús 2640',
        commune: 'Santiago',
        weather_temp_c: 18.2,
        weather_condition: 'Parcialmente nublado',
        weather_code: 2,
        created_at: now,
        updated_at: now,
      },
    ]);

    await page.goto('/');
    await loginQuick(page);

    await page.getByTestId('header-menu-btn').click();
    await expect(page.getByTestId('side-menu-drawer')).toBeVisible();
    await maybeCapture(page, testInfo, '03-menu-lateral-drawer.png');
    await page.getByLabel('Cerrar menú', { exact: true }).click();

    await page.getByTestId('report-card-rep-seed-001').click();
    await expect(page.getByTestId('detail-status-badge')).toBeVisible();
    await expect(page).toHaveURL(/#\/reporte\/rep-seed-001/);

    await page.getByTestId('detail-status-btn-in_review').click();
    await expect(page.getByTestId('detail-status-badge')).toContainText('En revisión');
    await maybeCapture(page, testInfo, '05-detalle-reporte.png');

    await page.getByTestId('detail-edit-btn').click();
    await page.getByTestId('form-title-input').fill('Luminaria reparada en esquina');
    await page.getByTestId('form-submit-btn').click();
    await expect(page.getByText('Luminaria reparada en esquina')).toBeVisible();

    await page.getByTestId('detail-delete-btn').click();
    await expect(page.getByTestId('confirm-dialog')).toBeVisible();
    await page.getByTestId('confirm-dialog-accept').click();
    await expect(page.getByTestId('reports-empty-state')).toBeVisible();
  });

  test('4. Resiliencia offline-first, cola outbox y métricas en Resumen', async ({
    page,
    context,
  }, testInfo) => {
    await setupApiMocks(page);
    await page.goto('/');
    await loginQuick(page);

    await context.setOffline(true);
    await expect(page.getByTestId('offline-banner')).toBeVisible({ timeout: 4000 });

    await page.getByTestId('fab-new-report').click();
    await page.getByTestId('form-title-input').fill('Microbasural en sector norte');
    await page
      .getByTestId('form-description-input')
      .fill('Escombros acumulados en vereda peatonal registrados sin conexión.');
    await page.getByTestId('form-submit-btn').click();

    await expect(page.getByText('Microbasural en sector norte')).toBeVisible();
    await expect(page.getByText('Pendiente envío')).toBeVisible();
    await maybeCapture(page, testInfo, '06-modo-offline-cola.png');

    await context.setOffline(false);
    await expect(page.getByText('Pendiente envío')).toBeHidden({ timeout: 6000 });

    await page.getByTestId('tab-summary').click();
    const obsHeading = page.getByText('Observabilidad y Optimización HTTP');
    await expect(obsHeading).toBeVisible();
    await obsHeading.scrollIntoViewIfNeeded();
    await page.getByText('Estado de permisos del dispositivo').scrollIntoViewIfNeeded();
    await maybeCapture(page, testInfo, '07-resumen-observabilidad.png');
  });

  test('5. Subida de imagen: vista previa, quitar foto y rechazo sobre 15 MB', async ({
    page,
  }, testInfo) => {
    await setupApiMocks(page);
    await page.goto('/');
    await loginQuick(page);

    await page.getByTestId('tab-create').click();

    const validChooserPromise = page.waitForEvent('filechooser');
    await page.getByTestId('form-gallery-btn').click();
    const validChooser = await validChooserPromise;
    await validChooser.setFiles({
      name: 'vereda-danada.png',
      mimeType: 'image/png',
      buffer: SAMPLE_IMAGE_BUFFER,
    });

    await expect(page.getByText(/vereda-danada\.png/)).toBeVisible();
    await page.getByText('Quitar foto').click();
    await expect(page.getByText(/vereda-danada\.png/)).toBeHidden();

    const oversizedChooserPromise = page.waitForEvent('filechooser');
    await page.getByTestId('form-gallery-btn').click();
    const oversizedChooser = await oversizedChooserPromise;
    await oversizedChooser.setFiles({
      name: 'imagen-gigante.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.alloc(16 * 1024 * 1024, 1),
    });

    await expect(page.getByText(/supera el límite máximo permitido de 15 MB/i)).toBeVisible();
    await expect(page.getByText(/imagen-gigante\.jpg/)).toBeHidden();
    await maybeCapture(page, testInfo, '08-imagen-limite-15mb.png');
  });
});
