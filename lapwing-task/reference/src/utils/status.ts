export type ServiceStatus = 'operational' | 'degraded' | 'outage';
export type ServiceKey = 'api' | 'dashboard' | 'webhooks' | 'billing';

export const WINDOW_MINUTES = 43200;
export const SERVICE_KEYS: ServiceKey[] = ['api', 'dashboard', 'webhooks', 'billing'];
export const STATUS_KEYS: ServiceStatus[] = ['operational', 'degraded', 'outage'];

export const SERVICE_NAMES: Record<ServiceKey, string> = {
  api: 'API',
  dashboard: 'Dashboard',
  webhooks: 'Webhooks',
  billing: 'Billing',
};

export const IMPACT_MINUTES: Record<ServiceStatus, number> = {
  operational: 0,
  degraded: 30,
  outage: 120,
};

export const STATUS_LABELS: Record<ServiceStatus, string> = {
  operational: 'Operational',
  degraded: 'Degraded',
  outage: 'Outage',
};

export const OVERALL_LABELS: Record<ServiceStatus, string> = {
  operational: 'All systems operational',
  degraded: 'Degraded performance',
  outage: 'Major outage',
};

export type ServiceStates = Record<ServiceKey, ServiceStatus>;

export function createInitialStates(): ServiceStates {
  return { api: 'operational', dashboard: 'operational', webhooks: 'operational', billing: 'operational' };
}

export function overallStatus(states: ServiceStates): ServiceStatus {
  if (SERVICE_KEYS.some((key) => states[key] === 'outage')) {
    return 'outage';
  }
  if (SERVICE_KEYS.some((key) => states[key] === 'degraded')) {
    return 'degraded';
  }
  return 'operational';
}

export function overallLabel(states: ServiceStates): string {
  return OVERALL_LABELS[overallStatus(states)];
}

export function impactMinutes(states: ServiceStates): number {
  return SERVICE_KEYS.reduce((total, key) => total + IMPACT_MINUTES[states[key]], 0);
}

/** Uptime in percent, rounded to two decimals using integer basis points to avoid float drift. */
export function uptimePercent(states: ServiceStates): number {
  const healthy = WINDOW_MINUTES - impactMinutes(states);
  return Math.round((healthy * 10000) / WINDOW_MINUTES) / 100;
}

export function formatUptime(states: ServiceStates): string {
  return `${uptimePercent(states).toFixed(2)}%`;
}
