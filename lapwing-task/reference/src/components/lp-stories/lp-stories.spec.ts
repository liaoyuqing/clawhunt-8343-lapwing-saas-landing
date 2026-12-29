import { newSpecPage } from '@stencil/core/testing';
import { LpStories } from './lp-stories';

describe('lp-stories', () => {
  it('filters the six stories by team size and syncs aria-pressed', async () => {
    const page = await newSpecPage({ components: [LpStories], html: '<lp-stories></lp-stories>' });
    const count = () => (page.root.querySelector('[data-testid="stories-count"]') as HTMLElement).textContent.replace(/\s+/g, ' ').trim();
    const cards = () => Array.from(page.root.querySelectorAll('.story-card'));
    const chip = (filter: string) => page.root.querySelector(`.chip[data-filter="${filter}"]`) as HTMLElement;
    expect(cards().length).toBe(6);
    expect(count()).toBe('显示 6 / 6');
    const labels = Array.from(page.root.querySelectorAll('.chip')).map((c) => c.textContent.replace(/\s+/g, ' ').trim());
    expect(labels).toEqual(['全部 6', '1–10 人 3', '11–50 人 2', '51+ 人 1']);

    chip('1-10').click();
    await page.waitForChanges();
    expect(count()).toBe('显示 3 / 6');
    expect(cards().map((c) => c.getAttribute('data-size'))).toEqual(['1-10', '1-10', '1-10']);
    expect(chip('1-10').getAttribute('aria-pressed')).toBe('true');
    expect(chip('all').getAttribute('aria-pressed')).toBe('false');

    chip('11-50').click();
    await page.waitForChanges();
    expect(count()).toBe('显示 2 / 6');
    expect(cards().length).toBe(2);
    expect(chip('11-50').getAttribute('aria-pressed')).toBe('true');
    expect(chip('1-10').getAttribute('aria-pressed')).toBe('false');

    chip('51+').click();
    await page.waitForChanges();
    expect(count()).toBe('显示 1 / 6');
    expect(cards().length).toBe(1);

    chip('all').click();
    await page.waitForChanges();
    expect(count()).toBe('显示 6 / 6');
    expect(cards().length).toBe(6);
  });
});
