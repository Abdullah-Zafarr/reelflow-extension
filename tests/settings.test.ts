import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  SPEED_PRESETS,
  clampControlsRatios,
  computeSeekTarget,
  formatSpeed,
  formatSpeedFixed,
  formatTime,
  normalizeSettings,
  stepSpeed,
} from '../utils/settings';

describe('settings utilities', () => {
  it('normalizes missing or malformed input back to safe defaults', () => {
    expect(DEFAULT_SETTINGS.autoPip).toBe(true);
    expect(DEFAULT_SETTINGS.rememberSpeed).toBe(false);
    expect(normalizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(normalizeSettings({ savedSpeed: 99, enabled: 'yes', autoPip: 'nope' })).toEqual(
      DEFAULT_SETTINGS,
    );
    expect(
      normalizeSettings({ savedSpeed: 1.5, rememberSpeed: true, autoPip: false }),
    ).toEqual({
      ...DEFAULT_SETTINGS,
      savedSpeed: 1.5,
      rememberSpeed: true,
      autoPip: false,
    });
  });

  it('clamps and normalizes saved controls position ratios', () => {
    expect(DEFAULT_SETTINGS.controlsX).toBe(0.9);
    expect(DEFAULT_SETTINGS.controlsY).toBe(0);
    expect(normalizeSettings({ controlsX: 1.8, controlsY: -0.5 })).toEqual({
      ...DEFAULT_SETTINGS,
      controlsX: 1,
      controlsY: 0,
    });
    expect(normalizeSettings({ controlsX: NaN, controlsY: 'bad' })).toEqual(
      DEFAULT_SETTINGS,
    );

    // 400x700 video, 100x28 controls, pad=12, bottomPad=24 => maxX=276, maxY=636
    expect(clampControlsRatios(12, 12, 400, 700, 100, 28)).toEqual({
      x: 0,
      y: 0,
    });
    expect(clampControlsRatios(288, 12, 400, 700, 100, 28)).toEqual({
      x: 1,
      y: 0,
    });
    expect(clampControlsRatios(999, 999, 400, 700, 100, 28)).toEqual({
      x: 1,
      y: 1,
    });
    expect(clampControlsRatios(-50, -50, 400, 700, 100, 28)).toEqual({
      x: 0,
      y: 0,
    });
  });

  it('computes seek target accurately for forward/backward clicks and edge cases', () => {
    // Click at 75% (ahead) on a 100s video with 200px track starting at x=10
    expect(computeSeekTarget(160, 10, 200, 100)).toBeCloseTo(75, 4);
    // Click at 20% (backward) on a 100s video
    expect(computeSeekTarget(50, 10, 200, 100)).toBeCloseTo(20, 4);
    // Clamp below start and near end
    expect(computeSeekTarget(-20, 10, 200, 100)).toBe(0);
    expect(computeSeekTarget(500, 10, 200, 100)).toBeCloseTo(99.95, 4);
    // Clamp to buffered seekable range when provided
    expect(computeSeekTarget(190, 10, 200, 100, 40)).toBeCloseTo(39.95, 4);
    // Invalid dimensions or duration return null
    expect(computeSeekTarget(100, 10, 0, 100)).toBeNull();
    expect(computeSeekTarget(100, 10, 200, NaN)).toBeNull();
    expect(computeSeekTarget(100, 10, 200, 0)).toBeNull();
  });

  it('steps playback speed strictly by ±0.25 from 0.5 to 3.0 and clamps', () => {
    for (let i = 1; i < SPEED_PRESETS.length; i++) {
      expect(SPEED_PRESETS[i] - SPEED_PRESETS[i - 1]).toBeCloseTo(0.25, 6);
    }
    expect(stepSpeed(1, 1)).toBe(1.25);
    expect(stepSpeed(1, -1)).toBe(0.75);
    expect(stepSpeed(2, 1)).toBe(2.25);
    expect(stepSpeed(2.75, 1)).toBe(3);
    expect(stepSpeed(SPEED_PRESETS[0], -1)).toBe(0.5);
    expect(stepSpeed(SPEED_PRESETS[SPEED_PRESETS.length - 1], 1)).toBe(3);
  });

  it('formats speed and time cleanly', () => {
    expect(formatSpeed(1)).toBe('1×');
    expect(formatSpeed(1.25)).toBe('1.25×');
    expect(formatSpeedFixed(1)).toBe('1.00');
    expect(formatSpeedFixed(1.25)).toBe('1.25');
    expect(formatSpeedFixed(1.5)).toBe('1.50');
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(9.9)).toBe('0:09');
    expect(formatTime(75)).toBe('1:15');
    expect(formatTime(NaN)).toBe('0:00');
    expect(formatTime(-5)).toBe('0:00');
  });
});
