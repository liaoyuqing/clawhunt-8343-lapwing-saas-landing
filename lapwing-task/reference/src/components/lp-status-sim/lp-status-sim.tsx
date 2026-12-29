import { Component, Host, State, h } from '@stencil/core';
import {
  OVERALL_LABELS,
  SERVICE_KEYS,
  SERVICE_NAMES,
  STATUS_KEYS,
  STATUS_LABELS,
  ServiceKey,
  ServiceStatus,
  createInitialStates,
  formatUptime,
  overallStatus,
} from '../../utils/status';

@Component({ tag: 'lp-status-sim', styleUrl: 'lp-status-sim.css', shadow: false })
export class LpStatusSim {
  @State() states = createInitialStates();
  private radioRefs = new Map<string, HTMLButtonElement>();

  disconnectedCallback() {
    this.radioRefs.clear();
  }

  private select(service: ServiceKey, next: ServiceStatus) {
    if (this.states[service] === next) {
      return;
    }
    this.states = { ...this.states, [service]: next };
  }

  private onSegmentKeyDown(event: KeyboardEvent, service: ServiceKey, current: ServiceStatus) {
    let direction = 0;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      direction = 1;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      direction = -1;
    }
    if (direction === 0) {
      return;
    }
    event.preventDefault();
    const index = STATUS_KEYS.indexOf(current);
    const next = STATUS_KEYS[(index + direction + STATUS_KEYS.length) % STATUS_KEYS.length];
    this.select(service, next);
    const target = this.radioRefs.get(`${service}:${next}`);
    if (target && typeof target.focus === 'function') {
      target.focus();
    }
  }

  private statusIcon(status: ServiceStatus, size = 18) {
    const common = {
      viewBox: '0 0 24 24',
      width: size,
      height: size,
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round' as const,
      'stroke-linejoin': 'round' as const,
      'aria-hidden': 'true',
      focusable: 'false',
    };
    if (status === 'operational') {
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12.5l2.6 2.6L16 9.5" />
        </svg>
      );
    }
    if (status === 'degraded') {
      return (
        <svg {...common}>
          <path d="M12 3.5L21.5 20h-19L12 3.5z" />
          <path d="M12 9.5v4.5" />
          <circle cx="12" cy="17" r="0.7" fill="currentColor" stroke="none" />
        </svg>
      );
    }
    return (
      <svg {...common}>
        <path d="M8 2.5h8l5.5 5.5v8L16 21.5H8L2.5 16V8L8 2.5z" />
        <path d="M9 9l6 6M15 9l-6 6" />
      </svg>
    );
  }

  render() {
    const overall = overallStatus(this.states);
    return (
      <Host>
        <section id="status" class="section status-wrap" aria-labelledby="status-title">
          <div class="container">
            <div class="section-head">
              <p class="eyebrow">状态模拟器</p>
              <h2 class="section-title" id="status-title">四个组件，一眼看清影响面</h2>
              <p class="section-lead">
                切换 API、Dashboard、Webhooks 与 Billing 的状态，整体横幅与 30 天可用率会立即重算。全部计算在浏览器本地完成。
              </p>
            </div>
            <div class="status-card">
              <div class={`sim-banner is-${overall}`} id="sim-banner" aria-live="polite" aria-atomic="true" data-testid="sim-banner">
                <span class="sim-banner-text">{OVERALL_LABELS[overall]}</span>
                <span class="sim-banner-icon">{this.statusIcon(overall, 26)}</span>
              </div>
              <div class="sim-summary">
                <div class="sim-uptime">
                  <span class="sim-uptime-label">30 天可用率</span>
                  <span class="sim-uptime-value" id="uptime-value" aria-live="polite" aria-atomic="true">
                    {formatUptime(this.states)}
                  </span>
                </div>
                <p class="sim-rule">基数 43,200 分钟 · Degraded 计 30 分钟 · Outage 计 120 分钟</p>
              </div>
              <div class="sim-grid">
                {SERVICE_KEYS.map((service) => {
                  const state = this.states[service];
                  return (
                    <div class="sim-service" data-service={service}>
                      <div class="sim-service-head">
                        <h3 class="sim-service-name">{SERVICE_NAMES[service]}</h3>
                        <span class={`sim-pill is-${state}`} data-testid={`sim-pill-${service}`}>
                          {this.statusIcon(state, 15)}
                          <span class="sim-pill-text">{STATUS_LABELS[state]}</span>
                        </span>
                      </div>
                      <div class="sim-seg" role="radiogroup" aria-label={`${SERVICE_NAMES[service]} 状态`} data-service={service}>
                        {STATUS_KEYS.map((option) => (
                          <button
                            type="button"
                            role="radio"
                            class={{
                              'sim-seg-btn': true,
                              selected: state === option,
                              [`is-${option}`]: state === option,
                            }}
                            aria-checked={state === option ? 'true' : 'false'}
                            tabIndex={state === option ? 0 : -1}
                            data-service={service}
                            data-state={option}
                            ref={(element) => {
                              if (element) {
                                this.radioRefs.set(`${service}:${option}`, element);
                              }
                            }}
                            onClick={() => this.select(service, option)}
                            onKeyDown={(event) => this.onSegmentKeyDown(event, service, option)}
                          >
                            {this.statusIcon(option, 14)}
                            <span>{STATUS_LABELS[option]}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p class="sim-hint">
                键盘：<kbd>Tab</kbd> 进入任一组件，<kbd>←</kbd> / <kbd>→</kbd> 切换状态，其他按键不会改变当前选择。
              </p>
            </div>
          </div>
        </section>
      </Host>
    );
  }
}
