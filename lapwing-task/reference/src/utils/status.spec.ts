import {
  createInitialStates,
  formatUptime,
  impactMinutes,
  overallLabel,
  overallStatus,
  uptimePercent,
} from './status';

describe('status.ts', () => {
  it('starts with four operational services and 100.00% uptime', () => {
    const states = createInitialStates();
    expect(impactMinutes(states)).toBe(0);
    expect(uptimePercent(states)).toBe(100);
    expect(formatUptime(states)).toBe('100.00%');
    expect(overallStatus(states)).toBe('operational');
    expect(overallLabel(states)).toBe('All systems operational');
  });

  it('counts 30 minutes for a degraded service: 99.93%', () => {
    const states = { ...createInitialStates(), api: 'degraded' as const };
    expect(impactMinutes(states)).toBe(30);
    expect(uptimePercent(states)).toBe(99.93);
    expect(formatUptime(states)).toBe('99.93%');
    expect(overallLabel(states)).toBe('Degraded performance');
  });

  it('counts 120 minutes for an outage: 99.72%', () => {
    const states = { ...createInitialStates(), api: 'outage' as const };
    expect(impactMinutes(states)).toBe(120);
    expect(uptimePercent(states)).toBe(99.72);
    expect(formatUptime(states)).toBe('99.72%');
    expect(overallLabel(states)).toBe('Major outage');
  });

  it('combines API outage and Billing degraded: 150 minutes, 99.65%', () => {
    const states = { ...createInitialStates(), api: 'outage' as const, billing: 'degraded' as const };
    expect(impactMinutes(states)).toBe(150);
    expect(uptimePercent(states)).toBe(99.65);
    expect(formatUptime(states)).toBe('99.65%');
    expect(overallStatus(states)).toBe('outage');
    expect(overallLabel(states)).toBe('Major outage');
  });

  it('counts 480 minutes when all four services are Outage: 98.89%', () => {
    const states = { api: 'outage' as const, dashboard: 'outage' as const, webhooks: 'outage' as const, billing: 'outage' as const };
    expect(impactMinutes(states)).toBe(480);
    expect(uptimePercent(states)).toBe(98.89);
    expect(formatUptime(states)).toBe('98.89%');
    expect(overallStatus(states)).toBe('outage');
  });

  it('uses the worst state for the overall banner', () => {
    expect(overallStatus({ api: 'operational', dashboard: 'degraded', webhooks: 'operational', billing: 'operational' })).toBe('degraded');
    expect(overallStatus({ api: 'degraded', dashboard: 'outage', webhooks: 'degraded', billing: 'operational' })).toBe('outage');
    expect(overallLabel({ api: 'degraded', dashboard: 'operational', webhooks: 'operational', billing: 'operational' })).toBe('Degraded performance');
  });

  it('divides by the fixed 43,200 minute window', () => {
    const states = { ...createInitialStates(), dashboard: 'degraded' as const, webhooks: 'degraded' as const, billing: 'degraded' as const };
    expect(impactMinutes(states)).toBe(90);
    expect(formatUptime(states)).toBe('99.79%');
  });
});
