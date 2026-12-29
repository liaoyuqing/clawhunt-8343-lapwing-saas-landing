import { newSpecPage } from '@stencil/core/testing';
import { LpStatusSim } from './lp-status-sim';

async function render() {
  return newSpecPage({ components: [LpStatusSim], html: '<lp-status-sim></lp-status-sim>' });
}

function query<T extends Element>(page: any, selector: string): T {
  const el = page.root.querySelector(selector);
  if (!el) throw new Error('missing element: ' + selector);
  return el as T;
}

function keydown(page: any, el: Element, key: string) {
  const event = new page.win.Event('keydown', { bubbles: true, cancelable: true }) as any;
  event.key = key;
  el.dispatchEvent(event);
}

describe('lp-status-sim', () => {
  it('renders four radiogroups of three radios with exactly one checked per group', async () => {
    const page = await render();
    const groups = Array.from(page.root.querySelectorAll('[role="radiogroup"]'));
    expect(groups.length).toBe(4);
    for (const group of groups) {
      const radios = Array.from(group.querySelectorAll('[role="radio"]'));
      expect(radios.length).toBe(3);
      expect(radios.filter((r) => r.getAttribute('aria-checked') === 'true').length).toBe(1);
    }
    expect(query(page, '[data-testid="sim-banner"]').textContent).toContain('All systems operational');
    expect(query(page, '#uptime-value').textContent.trim()).toBe('100.00%');
  });

  it('recomputes banner and uptime on click without reloading', async () => {
    const page = await render();
    query<HTMLButtonElement>(page, 'button[role="radio"][data-service="api"][data-state="outage"]').click();
    await page.waitForChanges();
    expect(query(page, '[data-testid="sim-banner"]').textContent).toContain('Major outage');
    expect(query(page, '#uptime-value').textContent.trim()).toBe('99.72%');
    expect(query(page, '[data-testid="sim-pill-api"] .sim-pill-text').textContent.trim()).toBe('Outage');

    query<HTMLButtonElement>(page, 'button[role="radio"][data-service="billing"][data-state="degraded"]').click();
    await page.waitForChanges();
    expect(query(page, '[data-testid="sim-banner"]').textContent).toContain('Major outage');
    expect(query(page, '#uptime-value').textContent.trim()).toBe('99.65%');

    for (const service of ['api', 'dashboard', 'webhooks', 'billing']) {
      query<HTMLButtonElement>(page, `button[role="radio"][data-service="${service}"][data-state="operational"]`).click();
    }
    await page.waitForChanges();
    expect(query(page, '[data-testid="sim-banner"]').textContent).toContain('All systems operational');
    expect(query(page, '#uptime-value').textContent.trim()).toBe('100.00%');
  });

  it('moves selection with arrow keys and keeps aria-checked in sync', async () => {
    const page = await render();
    const first = query<HTMLButtonElement>(page, 'button[role="radio"][data-service="api"][aria-checked="true"]');
    keydown(page, first, 'ArrowRight');
    await page.waitForChanges();
    const checked = () => Array.from(page.root.querySelectorAll('button[role="radio"][data-service="api"]'))
      .filter((radio) => radio.getAttribute('aria-checked') === 'true')
      .map((radio) => radio.getAttribute('data-state'));
    expect(checked()).toEqual(['degraded']);
    expect(query(page, '#uptime-value').textContent.trim()).toBe('99.93%');

    keydown(page, query(page, 'button[role="radio"][data-service="api"][aria-checked="true"]'), 'ArrowRight');
    await page.waitForChanges();
    expect(checked()).toEqual(['outage']);
    expect(query(page, '#uptime-value').textContent.trim()).toBe('99.72%');

    keydown(page, query(page, 'button[role="radio"][data-service="api"][aria-checked="true"]'), 'ArrowLeft');
    await page.waitForChanges();
    expect(checked()).toEqual(['degraded']);

    keydown(page, query(page, 'button[role="radio"][data-service="api"][aria-checked="true"]'), 'ArrowLeft');
    await page.waitForChanges();
    expect(checked()).toEqual(['operational']);

    keydown(page, query(page, 'button[role="radio"][data-service="api"][aria-checked="true"]'), 'Enter');
    await page.waitForChanges();
    expect(checked()).toEqual(['operational']);
  });

  it('wraps from operational to outage with ArrowLeft on another service', async () => {
    const page = await render();
    const billingFirst = query<HTMLButtonElement>(page, 'button[role="radio"][data-service="billing"][aria-checked="true"]');
    keydown(page, billingFirst, 'ArrowLeft');
    await page.waitForChanges();
    expect(query(page, '[data-testid="sim-pill-billing"] .sim-pill-text').textContent.trim()).toBe('Outage');
    expect(query(page, '#uptime-value').textContent.trim()).toBe('99.72%');
    expect(query(page, '[data-testid="sim-banner"]').textContent).toContain('Major outage');
  });
});
