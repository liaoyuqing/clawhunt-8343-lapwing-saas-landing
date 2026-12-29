import { newSpecPage } from '@stencil/core/testing';
import { LpFaq } from './lp-faq';

describe('lp-faq', () => {
  it('renders four collapsed items and keeps a single accordion open', async () => {
    const page = await newSpecPage({ components: [LpFaq], html: '<lp-faq></lp-faq>' });
    const triggers = () => Array.from(page.root.querySelectorAll('.faq-trigger')) as HTMLElement[];
    const panels = () => Array.from(page.root.querySelectorAll('.faq-panel')) as HTMLElement[];
    expect(triggers().length).toBe(4);
    expect(triggers().every((t) => t.getAttribute('aria-expanded') === 'false')).toBe(true);
    expect(panels().every((p) => p.hasAttribute('hidden'))).toBe(true);

    triggers()[0].click();
    await page.waitForChanges();
    expect(triggers()[0].getAttribute('aria-expanded')).toBe('true');
    expect(panels()[0].hasAttribute('hidden')).toBe(false);
    expect(panels()[1].hasAttribute('hidden')).toBe(true);

    triggers()[1].click();
    await page.waitForChanges();
    expect(triggers()[0].getAttribute('aria-expanded')).toBe('false');
    expect(triggers()[1].getAttribute('aria-expanded')).toBe('true');
    expect(panels()[0].hasAttribute('hidden')).toBe(true);
    expect(panels()[1].hasAttribute('hidden')).toBe(false);

    triggers()[1].click();
    await page.waitForChanges();
    expect(triggers().every((t) => t.getAttribute('aria-expanded') === 'false')).toBe(true);
    expect(panels().every((p) => p.hasAttribute('hidden'))).toBe(true);
  });
});
