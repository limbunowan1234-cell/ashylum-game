/// <reference lib="webworker" />
import { runScenario } from './montecarlo';
import type { SimConfig } from './types';

self.onmessage = (e: MessageEvent<{ config: SimConfig; runs: number; seedBase?: number }>) => {
  const { config, runs, seedBase } = e.data;
  const metrics = runScenario(config, runs, seedBase ?? 1000, (done) => {
    if (done % 100 === 0) (self as unknown as Worker).postMessage({ type: 'progress', done });
  });
  (self as unknown as Worker).postMessage({ type: 'done', metrics });
};
