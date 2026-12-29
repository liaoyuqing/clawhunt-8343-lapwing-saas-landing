import { Component, Host, h } from '@stencil/core';

const MOCK_SERVICES = ['API', 'Dashboard', 'Webhooks', 'Billing'];

@Component({ tag: 'lp-hero', styleUrl: 'lp-hero.css', shadow: false })
export class LpHero {
  render() {
    return (
      <Host>
        <section id="hero" class="hero on-dark" aria-labelledby="hero-title">
          <div class="container hero-grid">
            <div class="hero-copy">
              <p class="eyebrow eyebrow-dark">面向小型 SaaS 团队的状态页与故障通报</p>
              <h1 id="hero-title">故障发生时，让客户先看到你的状态。</h1>
              <p class="hero-lead">
                Lapwing 把实时状态、故障通报与订阅通知放进一个页面。五分钟接入，无需自建基础设施，让支持团队少回答一百封「是不是挂了」的邮件。
              </p>
              <div class="hero-actions">
                <a class="btn btn-primary" href="#status">体验状态模拟器</a>
                <a class="btn btn-ghost-dark" href="#pricing">查看定价</a>
              </div>
              <ul class="hero-trust" aria-label="服务特点">
                <li>无需信用卡</li>
                <li>5 分钟接入</li>
                <li>支持键盘操作</li>
              </ul>
            </div>
            <figure class="hero-visual" aria-label="Lapwing 状态页界面示意">
              <div class="mock-window" aria-hidden="true">
                <div class="mock-bar">
                  <span class="mock-dot" />
                  <span class="mock-dot" />
                  <span class="mock-dot" />
                  <span class="mock-url">status · lapwing</span>
                </div>
                <div class="mock-body">
                  <div class="mock-overall">
                    <span class="mock-check">✓</span>
                    <div>
                      <strong>All systems operational</strong>
                      <span>最近更新：刚刚</span>
                    </div>
                  </div>
                  <ul class="mock-list">
                    {MOCK_SERVICES.map((name) => (
                      <li>
                        <span class="mock-name">{name}</span>
                        <span class="mock-ok">Operational</span>
                      </li>
                    ))}
                  </ul>
                  <div class="mock-foot">
                    <span>30 天可用率</span>
                    <strong>100.00%</strong>
                  </div>
                </div>
              </div>
              <figcaption>状态页界面示意（非实时数据）</figcaption>
            </figure>
          </div>
        </section>
      </Host>
    );
  }
}
