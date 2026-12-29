import { Component, Element, Host, State, h } from '@stencil/core';

const LINKS = [
  { id: 'hero', label: '概览' },
  { id: 'status', label: '状态' },
  { id: 'pricing', label: '定价' },
  { id: 'stories', label: '案例' },
  { id: 'faq', label: '问答' },
];

@Component({ tag: 'lp-nav', styleUrl: 'lp-nav.css', shadow: false })
export class LpNav {
  @Element() el!: HTMLElement;
  @State() active: string = 'hero';
  private observer?: IntersectionObserver;
  private retryTimer: number | null = null;

  componentDidLoad() {
    this.connectObserver();
  }

  /** Lazy components render their sections asynchronously; retry until all observed sections exist. */
  private connectObserver() {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }
    const sections = LINKS.map((link) => document.getElementById(link.id)).filter(
      (node): node is HTMLElement => node !== null,
    );
    if (sections.length < LINKS.length) {
      this.retryTimer = window.setTimeout(() => this.connectObserver(), 60);
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          const id = visible[0].target.id;
          if (id && LINKS.some((link) => link.id === id)) {
            this.active = id;
          }
        }
      },
      { rootMargin: '-35% 0px -60% 0px', threshold: 0 },
    );
    sections.forEach((section) => this.observer?.observe(section));
  }

  disconnectedCallback() {
    if (this.retryTimer !== null) {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.observer?.disconnect();
    this.observer = undefined;
  }

  private handleClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest?.('a[data-section]');
    const id = anchor?.getAttribute('data-section');
    if (id && LINKS.some((link) => link.id === id)) {
      this.active = id;
    }
  };

  private brandMark() {
    return (
      <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false">
        <rect width="32" height="32" rx="8" fill="#1D4ED8" />
        <path d="M7 20c5-1 9-4 12-9l6-3-3 8c-2 5-6 8-12 8" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M11 22c4 0 8-2 10-6" fill="none" stroke="#FBBF24" stroke-width="2.4" stroke-linecap="round" />
      </svg>
    );
  }

  render() {
    return (
      <Host onClick={this.handleClick}>
        <nav class="nav" aria-label="主导航">
          <div class="nav-inner container">
            <a class="nav-brand" href="#hero" aria-label="Lapwing 首页">
              {this.brandMark()}
              <span>Lapwing</span>
            </a>
            <ul class="nav-links">
              {LINKS.map((link) => (
                <li>
                  <a
                    href={`#${link.id}`}
                    data-section={link.id}
                    class={{ active: this.active === link.id }}
                    aria-current={this.active === link.id ? 'location' : undefined}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <a class="btn btn-primary nav-cta" href="#cta">免费开始</a>
          </div>
        </nav>
      </Host>
    );
  }
}
