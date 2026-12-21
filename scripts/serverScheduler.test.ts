import test from 'node:test';
import assert from 'node:assert/strict';
import { isDemoSchedulerTaskEnabled } from './serverScheduler.ts';

const envKeys = [
  'NODE_ENV',
  'ENABLE_DEMO_SIGNAL_GENERATION',
  'ENABLE_DEMO_SIGNAL_SETTLEMENT',
  'ENABLE_DEMO_SIGNAL_EOD_CLOSE',
] as const;

const originalEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));

function restoreEnv() {
  for (const key of envKeys) {
    const value = originalEnv[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

test('all automatic signal tasks are disabled by default', () => {
  delete process.env.NODE_ENV;
  delete process.env.ENABLE_DEMO_SIGNAL_GENERATION;
  delete process.env.ENABLE_DEMO_SIGNAL_SETTLEMENT;
  delete process.env.ENABLE_DEMO_SIGNAL_EOD_CLOSE;

  assert.equal(isDemoSchedulerTaskEnabled('daily-analysis'), false);
  assert.equal(isDemoSchedulerTaskEnabled('hourly-settlement'), false);
  assert.equal(isDemoSchedulerTaskEnabled('eod-close'), false);
  restoreEnv();
});

test('production cannot enable demo signal generation or settlement with flags', () => {
  process.env.NODE_ENV = 'production';
  process.env.ENABLE_DEMO_SIGNAL_GENERATION = 'true';
  process.env.ENABLE_DEMO_SIGNAL_SETTLEMENT = 'true';
  process.env.ENABLE_DEMO_SIGNAL_EOD_CLOSE = 'true';

  assert.equal(isDemoSchedulerTaskEnabled('daily-analysis'), false);
  assert.equal(isDemoSchedulerTaskEnabled('hourly-settlement'), false);
  assert.equal(isDemoSchedulerTaskEnabled('eod-close'), false);
  restoreEnv();
});

test('each demo task requires its own explicit non-production opt-in', () => {
  process.env.NODE_ENV = 'development';
  process.env.ENABLE_DEMO_SIGNAL_GENERATION = 'true';
  delete process.env.ENABLE_DEMO_SIGNAL_SETTLEMENT;
  delete process.env.ENABLE_DEMO_SIGNAL_EOD_CLOSE;

  assert.equal(isDemoSchedulerTaskEnabled('daily-analysis'), true);
  assert.equal(isDemoSchedulerTaskEnabled('hourly-settlement'), false);
  assert.equal(isDemoSchedulerTaskEnabled('eod-close'), false);

  process.env.ENABLE_DEMO_SIGNAL_SETTLEMENT = 'true';
  process.env.ENABLE_DEMO_SIGNAL_EOD_CLOSE = 'true';

  assert.equal(isDemoSchedulerTaskEnabled('hourly-settlement'), true);
  assert.equal(isDemoSchedulerTaskEnabled('eod-close'), true);
  restoreEnv();
});
