import { describe, expect, it } from 'vitest';
import { computeReleaseVelocity, projectMomentum, rubberband } from '../utils/applePhysics';

describe('applePhysics (WWDC Fluid Interfaces)', () => {
  it('projeta momentum proporcional à velocidade e preserva o sinal', () => {
    const pos = projectMomentum(1000, 0.99);
    const neg = projectMomentum(-1000, 0.99);
    expect(pos).toBeGreaterThan(80);
    expect(neg).toBeCloseTo(-pos, 5);
    expect(projectMomentum(0)).toBe(0);
  });

  it('aplica rubber-banding progressivo que nunca ultrapassa o limite assintótico', () => {
    const small = rubberband(20, 400, 0.55);
    const medium = rubberband(200, 400, 0.55);
    const huge = rubberband(5000, 400, 0.55);
    expect(small).toBeGreaterThan(0);
    expect(small).toBeLessThan(20);
    expect(medium).toBeGreaterThan(small);
    expect(huge).toBeLessThan(400);
    expect(rubberband(-50, 400, 0.55)).toBeCloseTo(-rubberband(50, 400, 0.55), 5);
  });

  it('calcula velocidade de soltura a partir do histórico recente de ponteiro', () => {
    const samples = [
      { pos: 0, t: 100 },
      { pos: 40, t: 150 },
      { pos: 100, t: 200 }
    ];
    expect(computeReleaseVelocity(samples)).toBeCloseTo(1200, 1);
    expect(computeReleaseVelocity([])).toBe(0);
  });
});
