import { Component, Host, h } from '@stencil/core';
import plansData from '../../data/plans.json';

interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  period: string;
  description: string;
  featured: boolean;
  badge?: string;
  features: string[];
  ctaLabel: string;
}

const PLANS = plansData as Plan[];

@Component({ tag: 'lp-pricing', styleUrl: 'lp-pricing.css', shadow: false })
export class LpPricing {
  private featureIcon() {
    return (
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12.5l2.6 2.6L16 9.5" />
      </svg>
    );
  }

  render() {
    return (
      <Host>
        <section id="pricing" class="section" aria-labelledby="pricing-title">
          <div class="container">
            <div class="section-head">
              <p class="eyebrow">定价</p>
              <h2 class="section-title" id="pricing-title">从免费开始，随团队成长</h2>
              <p class="section-lead">所有套餐都包含状态页与邮件通知。价格以英镑计，按月计费。</p>
            </div>
            <div class="price-grid">
              {PLANS.map((plan) => (
                <article class={{ plan: true, featured: plan.featured }} data-plan={plan.id}>
                  {plan.featured && plan.badge ? <span class="plan-badge">{plan.badge}</span> : null}
                  <h3 class="plan-name">{plan.name}</h3>
                  <p class="plan-desc">{plan.description}</p>
                  <p class="plan-price" aria-label={`${plan.name} 价格 ${plan.price} 英镑每月`}>
                    <span class="plan-currency">£</span>
                    <span class="plan-amount">{plan.price}</span>
                    <span class="plan-period">/{plan.period}</span>
                  </p>
                  <ul class="plan-features">
                    {plan.features.map((feature) => (
                      <li>
                        {this.featureIcon()}
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <a
                    class={{ 'btn plan-cta': true, 'btn-primary': plan.featured, 'btn-secondary': !plan.featured }}
                    href="#cta"
                    data-plan-cta={plan.id}
                  >
                    {plan.ctaLabel}
                  </a>
                </article>
              ))}
            </div>
            <p class="price-note">所有价格均为示例；本页面不收集支付信息。</p>
          </div>
        </section>
      </Host>
    );
  }
}
