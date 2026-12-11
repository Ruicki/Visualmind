import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { parseSeedArgs } from '../scripts/seedArgs.js';

describe('parseSeedArgs', () => {
  it('lee --stock N, --stock=N y el número suelto de PowerShell', () => {
    expect(parseSeedArgs(['--stock', '5']).stock).toBe(5);
    expect(parseSeedArgs(['--stock=7']).stock).toBe(7);
    expect(parseSeedArgs(['5']).stock).toBe(5);
    expect(parseSeedArgs([]).stock).toBe(0);
  });

  it('--sin-campana desactiva la campaña', () => {
    expect(parseSeedArgs(['--sin-campana']).withCampaign).toBe(false);
    expect(parseSeedArgs([]).withCampaign).toBe(true);
  });

  it('rechaza valores fuera de rango', () => {
    expect(() => parseSeedArgs(['--stock', '-1'])).toThrow();
    expect(() => parseSeedArgs(['--stock', 'abc'])).toThrow();
    expect(() => parseSeedArgs(['--stock', '5000'])).toThrow();
  });

  it('propiedad: las tres formas dan el mismo stock', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 1000 }), (n) => {
      const a = parseSeedArgs(['--stock', String(n)]).stock;
      expect(parseSeedArgs([`--stock=${n}`]).stock).toBe(a);
      expect(parseSeedArgs([String(n)]).stock).toBe(a);
      expect(a).toBe(n);
    }));
  });
});
