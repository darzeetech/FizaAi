import type { Metric } from 'web-vitals';

export function shouldReportPwaPerformance(hostname: string, search: string) {
  return hostname === 'qa.fizaai.com' && new URLSearchParams(search).get('fizaPerf') === '1';
}

// docs/fiza-pwa-performance-diagnostics-v1.md: log only aggregate metric values.
export function logPwaPerformance({ name, value }: Metric) {
  console.info('FIZA_PWA_WEB_VITAL', { name, value });
}
