import { Component, Host, State, h } from '@stencil/core';
import faqsData from '../../data/faqs.json';

interface Faq { id: string; question: string; answer: string; }

const FAQS = faqsData as Faq[];

@Component({ tag: 'lp-faq', styleUrl: 'lp-faq.css', shadow: false })
export class LpFaq {
  @State() openIndex: number | null = null;

  private toggle(index: number) {
    this.openIndex = this.openIndex === index ? null : index;
  }

  render() {
    return (
      <Host>
        <section id="faq" class="section" aria-labelledby="faq-title">
          <div class="container">
            <div class="section-head">
              <p class="eyebrow">常见问题</p>
              <h2 class="section-title" id="faq-title">关于 Lapwing，你可能想知道</h2>
              <p class="section-lead">四个问题覆盖监控、可用率口径、域名品牌与通知方式。</p>
            </div>
            <div class="faq-list">
              {FAQS.map((faq, index) => {
                const open = this.openIndex === index;
                return (
                  <div class="faq-item" data-faq-item={index}>
                    <h3>
                      <button
                        type="button"
                        class="faq-trigger"
                        id={`faq-trigger-${index}`}
                        data-testid={`faq-trigger-${index}`}
                        aria-expanded={open ? 'true' : 'false'}
                        aria-controls={`faq-panel-${index}`}
                        onClick={() => this.toggle(index)}
                      >
                        <span>{faq.question}</span>
                        <span class="faq-icon" aria-hidden="true">+</span>
                      </button>
                    </h3>
                    <div
                      class="faq-panel"
                      id={`faq-panel-${index}`}
                      data-testid={`faq-panel-${index}`}
                      role="region"
                      aria-labelledby={`faq-trigger-${index}`}
                      hidden={!open}
                    >
                      <p>{faq.answer}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </Host>
    );
  }
}
