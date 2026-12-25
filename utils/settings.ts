import { browser, type Browser } from 'wxt/browser';

export const SPEED_PRESETS = [
  0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3,
] as const;

export type SpeedPreset = (typeof SPEED_PRESETS)[number];

export interface ReelFlowSettings {
  enabled: boolean;
  backgroundPlay: boolean;
  backgroundPlayStories: boolean;
  autoPip: boolean;
  seekBar: boolean;
  speedControl: boolean;
  savedSpeed: SpeedPreset;
  rememberSpeed: boolean;
  controlsX: number;
  controlsY: number;
}

export const DEFAULT_SETTINGS: ReelFlowSettings = {
  enabled: true,
  backgroundPlay: true,
  backgroundPlayStories: false,
  autoPip: true,
  seekBar: true,
  speedControl: true,
  savedSpeed: 1,
  rememberSpeed: false,
  controlsX: 0.9,
  controlsY: 0,
};

const STORAGE_KEY = 'reelflow_settings_v2';

export function isValidSpeed(value: unknown): value is SpeedPreset {
  return (
    typeof value === 'number' &&
    (SPEED_PRESETS as readonly number[]).includes(value)
  );
}

export function normalizeSettings(raw: unknown): ReelFlowSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    enabled:
      typeof obj.enabled === 'boolean' ? obj.enabled : DEFAULT_SETTINGS.enabled,
    backgroundPlay:
      typeof obj.backgroundPlay === 'boolean'
        ? obj.backgroundPlay
        : DEFAULT_SETTINGS.backgroundPlay,
    backgroundPlayStories:
      typeof obj.backgroundPlayStories === 'boolean'
        ? obj.backgroundPlayStories
        : DEFAULT_SETTINGS.backgroundPlayStories,
    autoPip:
      typeof obj.autoPip === 'boolean' ? obj.autoPip : DEFAULT_SETTINGS.autoPip,
    seekBar:
      typeof obj.seekBar === 'boolean' ? obj.seekBar : DEFAULT_SETTINGS.seekBar,
    speedControl:
      typeof obj.speedControl === 'boolean'
        ? obj.speedControl
        : DEFAULT_SETTINGS.speedControl,
    savedSpeed: isValidSpeed(obj.savedSpeed)
      ? obj.savedSpeed
      : DEFAULT_SETTINGS.savedSpeed,
    rememberSpeed:
      typeof obj.rememberSpeed === 'boolean'
        ? obj.rememberSpeed
        : DEFAULT_SETTINGS.rememberSpeed,
    controlsX:
      typeof obj.controlsX === 'number' && Number.isFinite(obj.controlsX)
        ? Math.max(0, Math.min(1, obj.controlsX))
        : DEFAULT_SETTINGS.controlsX,
    controlsY:
      typeof obj.controlsY === 'number' && Number.isFinite(obj.controlsY)
        ? Math.max(0, Math.min(1, obj.controlsY))
        : DEFAULT_SETTINGS.controlsY,
  };
}

export function stepSpeed(current: number, direction: 1 | -1): SpeedPreset {
  let closestIdx = 0;
  let minDiff = Infinity;
  for (let i = 0; i < SPEED_PRESETS.length; i++) {
    const diff = Math.abs(SPEED_PRESETS[i] - current);
    if (diff < minDiff) {
      minDiff = diff;
      closestIdx = i;
    }
  }
  const nextIdx = Math.max(
    0,
    Math.min(SPEED_PRESETS.length - 1, closestIdx + direction),
  );
  return SPEED_PRESETS[nextIdx];
}

export function formatSpeed(speed: number): string {
  const clean = Number.isInteger(speed) ? speed.toString() : speed.toString();
  return `${clean}×`;
}

export function formatSpeedFixed(speed: number): string {
  return speed.toFixed(2);
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function computeSeekTarget(
  clientX: number,
  trackLeft: number,
  trackWidth: number,
  duration: number,
  seekableEnd?: number,
): number | null {
  if (trackWidth <= 0 || !Number.isFinite(duration) || duration <= 0) {
    return null;
  }
  const ratio = Math.max(0, Math.min(1, (clientX - trackLeft) / trackWidth));
  const maxTime =
    seekableEnd !== undefined && Number.isFinite(seekableEnd) && seekableEnd > 0
      ? Math.min(duration, seekableEnd)
      : duration;
  return Math.max(0, Math.min(Math.max(0, maxTime - 0.05), ratio * duration));
}

export function clampControlsRatios(
  leftPx: number,
  topPx: number,
  videoW: number,
  videoH: number,
  controlsW: number,
  controlsH: number,
): { x: number; y: number } {
  const pad = 12;
  const bottomPad = 24;
  const maxX = Math.max(0, videoW - controlsW - pad * 2);
  const maxY = Math.max(0, videoH - controlsH - pad - bottomPad);
  const clampedLeft = Math.max(pad, Math.min(pad + maxX, leftPx));
  const clampedTop = Math.max(pad, Math.min(pad + maxY, topPx));
  return {
    x: maxX > 0 ? (clampedLeft - pad) / maxX : 0,
    y: maxY > 0 ? (clampedTop - pad) / maxY : 0,
  };
}

function getStorageArea(): Browser.storage.StorageArea | null {
  try {
    if (!browser?.storage) return null;
    return browser.storage.sync ?? browser.storage.local ?? null;
  } catch {
    return null;
  }
}

export async function loadSettings(): Promise<ReelFlowSettings> {
  const area = getStorageArea();
  if (!area) return { ...DEFAULT_SETTINGS };
  try {
    const result = await area.get(STORAGE_KEY);
    return normalizeSettings(result[STORAGE_KEY]);
  } catch {
    try {
      const fallback = await browser.storage.local.get(STORAGE_KEY);
      return normalizeSettings(fallback[STORAGE_KEY]);
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
}

export async function saveSettings(
  patch: Partial<ReelFlowSettings>,
): Promise<ReelFlowSettings> {
  const current = await loadSettings();
  const next = normalizeSettings({ ...current, ...patch });
  const area = getStorageArea();
  if (!area) return next;
  try {
    await area.set({ [STORAGE_KEY]: next });
  } catch {
    try {
      await browser.storage.local.set({ [STORAGE_KEY]: next });
    } catch {
      // Ignore storage quota or restricted-context errors gracefully
    }
  }
  return next;
}

export function subscribeSettings(
  callback: (settings: ReelFlowSettings) => void,
): () => void {
  try {
    if (!browser?.storage?.onChanged) {
      return () => {};
    }
  } catch {
    return () => {};
  }
  const listener = (
    changes: Record<string, Browser.storage.StorageChange>,
    _areaName: string,
  ) => {
    if (changes[STORAGE_KEY]?.newValue !== undefined) {
      callback(normalizeSettings(changes[STORAGE_KEY].newValue));
    }
  };
  browser.storage.onChanged.addListener(listener);
  return () => {
    browser.storage.onChanged.removeListener(listener);
  };
}
