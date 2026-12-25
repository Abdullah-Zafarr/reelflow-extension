import { useEffect, useState } from 'react';
import { Gauge, Headphones, SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  SPEED_PRESETS,
  formatSpeedFixed,
  loadSettings,
  saveSettings,
  stepSpeed,
  subscribeSettings,
  type ReelFlowSettings,
} from '../../utils/settings';

interface ToggleProps {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: (next: boolean) => void;
}

function Switch({ checked, disabled, label, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={[
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-[background-color,border-color,opacity] duration-150 ease-[var(--ease)]',
        disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
        checked
          ? 'border-transparent bg-[var(--accent-loud)]'
          : 'border-[var(--border-strong)] bg-[var(--bg-raised)]',
      ].join(' ')}
    >
      <span
        className={[
          'pointer-events-none inline-block h-3.5 w-3.5 rounded-full transition-[transform,background-color] duration-150 ease-[var(--ease)]',
          checked
            ? 'translate-x-[18px] bg-[var(--ink-primary)]'
            : 'translate-x-[2px] bg-[var(--ink-secondary)]',
        ].join(' ')}
      />
    </button>
  );
}

export default function App() {
  const [settings, setSettings] = useState<ReelFlowSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void loadSettings().then((initial) => {
      setSettings(initial);
      setLoaded(true);
    });
    return subscribeSettings((updated) => {
      setSettings(updated);
    });
  }, []);

  const update = (patch: Partial<ReelFlowSettings>) => {
    const optimistic = { ...settings, ...patch };
    setSettings(optimistic);
    void saveSettings(patch);
  };

  const disabledAll = !settings.enabled;

  return (
    <main className="w-[336px] bg-[var(--bg-void)] text-[var(--ink-primary)]">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 pt-4 pb-3">
        <div className="flex items-center gap-3">
          <img
            src="/icon/128.png"
            alt=""
            aria-hidden="true"
            width={28}
            height={28}
            className="h-7 w-7 shrink-0"
          />
          <div>
            <h1 className="text-[14px] font-medium leading-[1.3] text-[var(--ink-primary)]">
              Reels Background Play
            </h1>
            <p className="text-[12px] leading-[1.35] text-[var(--ink-muted)]">
              {settings.enabled
                ? 'Active on instagram.com'
                : 'Paused on instagram.com'}
            </p>
          </div>
        </div>

        <Switch
          checked={settings.enabled}
          label="Enable Background Play for Instagram Reels"
          onChange={(enabled) => update({ enabled })}
        />
      </header>

      {/* Feature Controls */}
      <section
        aria-label="Playback features"
        className={[
          'transition-opacity duration-150 ease-[var(--ease)]',
          disabledAll ? 'opacity-45' : 'opacity-100',
          !loaded ? 'opacity-80' : '',
        ].join(' ')}
      >
        {/* Background Play */}
        <div className="border-b border-[var(--border-hairline)] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Headphones
                size={16}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-[var(--accent-loud)]"
                aria-hidden="true"
              />
              <div>
                <div className="text-[13px] font-medium leading-[1.35] text-[var(--ink-primary)]">
                  Background play
                </div>
                <p className="mt-0.5 text-[12px] leading-[1.35] text-[var(--ink-muted)]">
                  Keep playing across tabs
                </p>
              </div>
            </div>
            <Switch
              checked={settings.backgroundPlay}
              disabled={disabledAll}
              label="Keep Reels playing in background tabs"
              onChange={(backgroundPlay) => update({ backgroundPlay })}
            />
          </div>

          <div className="mt-3 ml-2 space-y-3 border-l border-[var(--border-hairline)] pl-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[13px] font-normal leading-[1.35] text-[var(--ink-primary)]">
                  Auto Picture-in-Picture
                </div>
                <p className="mt-0.5 text-[12px] leading-[1.35] text-[var(--ink-muted)]">
                  Float video on tab switch
                </p>
              </div>
              <Switch
                checked={settings.autoPip}
                disabled={disabledAll}
                label="Automatically open Picture-in-Picture when switching tabs"
                onChange={(autoPip) => update({ autoPip })}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[13px] font-normal leading-[1.35] text-[var(--ink-primary)]">
                Include Stories
              </span>
              <Switch
                checked={settings.backgroundPlayStories}
                disabled={disabledAll || !settings.backgroundPlay}
                label="Also keep Stories playing in background"
                onChange={(backgroundPlayStories) =>
                  update({ backgroundPlayStories })
                }
              />
            </div>
          </div>

          <p className="mt-3 pl-7 text-[12px] leading-[1.35] text-[var(--ink-muted)]">
            DMs and open Messages stay excluded
          </p>
        </div>

        {/* Reels Seek Bar */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-4 py-3">
          <div className="flex items-start gap-3">
            <SlidersHorizontal
              size={16}
              strokeWidth={1.5}
              className="mt-0.5 shrink-0 text-[var(--accent-loud)]"
              aria-hidden="true"
            />
            <div>
              <div className="text-[13px] font-medium leading-[1.35] text-[var(--ink-primary)]">
                Reels seek bar
              </div>
              <p className="mt-0.5 text-[12px] leading-[1.35] text-[var(--ink-muted)]">
                Timeline scrub and duration
              </p>
            </div>
          </div>
          <Switch
            checked={settings.seekBar}
            disabled={disabledAll}
            label="Show seek bar on Reels and feed videos"
            onChange={(seekBar) => update({ seekBar })}
          />
        </div>

        {/* Playback Speed */}
        <div className="px-4 pt-3 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <Gauge
                size={16}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-[var(--accent-loud)]"
                aria-hidden="true"
              />
              <div>
                <div className="text-[13px] font-medium leading-[1.35] text-[var(--ink-primary)]">
                  Playback speed
                </div>
                <p className="mt-0.5 text-[12px] leading-[1.35] text-[var(--ink-muted)]">
                  On-video control and shortcuts
                </p>
              </div>
            </div>
            <Switch
              checked={settings.speedControl}
              disabled={disabledAll}
              label="Enable playback speed controls"
              onChange={(speedControl) => update({ speedControl })}
            />
          </div>

          {/* Recessed Speed Deck */}
          <div className="mt-3 rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={
                  disabledAll ||
                  !settings.speedControl ||
                  settings.savedSpeed <= SPEED_PRESETS[0]
                }
                aria-label="Decrease speed by 0.25"
                onClick={() =>
                  update({ savedSpeed: stepSpeed(settings.savedSpeed, -1) })
                }
                className={[
                  'tabular h-8 w-12 rounded-[6px] bg-[var(--bg-raised)] text-[12px] font-medium text-[var(--ink-primary)] transition-[background-color,transform,opacity] duration-150 ease-[var(--ease)]',
                  disabledAll ||
                  !settings.speedControl ||
                  settings.savedSpeed <= SPEED_PRESETS[0]
                    ? 'cursor-not-allowed opacity-40'
                    : 'cursor-pointer hover:bg-[var(--bg-hover)] active:scale-[0.98]',
                ].join(' ')}
              >
                −0.25
              </button>
              <button
                type="button"
                disabled={disabledAll || !settings.speedControl}
                aria-label="Reset playback speed to 1.00"
                onClick={() => update({ savedSpeed: 1 })}
                className={[
                  'font-mono-tabular h-8 flex-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--bg-void)] text-[13px] font-medium transition-[border-color,color,transform,opacity] duration-150 ease-[var(--ease)]',
                  settings.savedSpeed !== 1
                    ? 'text-[var(--accent-loud)]'
                    : 'text-[var(--ink-primary)]',
                  disabledAll || !settings.speedControl
                    ? 'cursor-not-allowed opacity-40'
                    : 'cursor-pointer hover:border-[var(--border-strong)] active:scale-[0.98]',
                ].join(' ')}
              >
                {formatSpeedFixed(settings.savedSpeed)}×
              </button>
              <button
                type="button"
                disabled={
                  disabledAll ||
                  !settings.speedControl ||
                  settings.savedSpeed >= SPEED_PRESETS[SPEED_PRESETS.length - 1]
                }
                aria-label="Increase speed by 0.25"
                onClick={() =>
                  update({ savedSpeed: stepSpeed(settings.savedSpeed, 1) })
                }
                className={[
                  'tabular h-8 w-12 rounded-[6px] bg-[var(--bg-raised)] text-[12px] font-medium text-[var(--ink-primary)] transition-[background-color,transform,opacity] duration-150 ease-[var(--ease)]',
                  disabledAll ||
                  !settings.speedControl ||
                  settings.savedSpeed >= SPEED_PRESETS[SPEED_PRESETS.length - 1]
                    ? 'cursor-not-allowed opacity-40'
                    : 'cursor-pointer hover:bg-[var(--bg-hover)] active:scale-[0.98]',
                ].join(' ')}
              >
                +0.25
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[13px] font-normal leading-[1.35] text-[var(--ink-primary)]">
              Keep speed across Reels
            </span>
            <Switch
              checked={settings.rememberSpeed}
              disabled={disabledAll || !settings.speedControl}
              label="Keep chosen speed across Reels and reloads"
              onChange={(rememberSpeed) => update({ rememberSpeed })}
            />
          </div>
        </div>
      </section>
    </main>
  );
}
