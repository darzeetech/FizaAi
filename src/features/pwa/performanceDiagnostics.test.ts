import { shouldReportPwaPerformance } from './performanceDiagnostics';

test('requires explicit opt-in on the exact QA hostname', () => {
  expect(shouldReportPwaPerformance('qa.fizaai.com', '?fizaPerf=1')).toBe(true);
  expect(shouldReportPwaPerformance('qa.fizaai.com', '')).toBe(false);
  expect(shouldReportPwaPerformance('qa.fizaai.com', '?fizaPerf=0')).toBe(false);
  expect(shouldReportPwaPerformance('app.fizaai.com', '?fizaPerf=1')).toBe(false);
  expect(shouldReportPwaPerformance('qa.fizaai.com.example.org', '?fizaPerf=1')).toBe(false);
});
