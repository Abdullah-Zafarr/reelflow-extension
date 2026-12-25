import { useEffect, useState } from 'react';
import { Gauge, Headphones, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  SPEED_PRESETS,
  formatSpeed,
  formatSpeedFixed,
  loadSettings,
  saveSettings,
  stepSpeed,
  subscribeSettings,
  type ReelFlowSettings,
  type SpeedPreset,
} from '../../utils/settings';

const QUICK_SPEED_PRESETS: readonly SpeedPreset[] = [
  0.5, 1, 1.25, 1.5, 1.75, 2, 3,
];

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
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-150',
        disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
        checked
          ? 'border-transparent bg-[#e11d48]'
          : 'border-white/15 bg-[#262a33]',
      ].join(' ')}
    >
      <span
        className={[
          'pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform duration-150',
          checked ? 'translate-x-[18px]' : 'translate-x-[3px]',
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
    <main className="w-[336px] bg-[#0e0f12] p-4 text-[#f4f5f7]">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <div
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-[#ffaa33] via-[#e1306c] to-[#833ab4] text-white"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4 3.2L13 8L4 12.8V3.2Z"
                fill="currentColor"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <h1 className="text-[14px] font-semibold leading-tight tracking-[-0.01em] text-[#f4f5f7]">
              Reels Background Play
            </h1>
            <p className="text-[11px] text-[#9ca3af]">
              {settings.enabled ? 'Active on instagram.com' : 'Paused on instagram.com'}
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
          'mt-3 space-y-2.5 transition-opacity duration-150',
          disabledAll ? 'opacity-50' : 'opacity-100',
          !loaded ? 'opacity-80' : '',
        ].join(' ')}
      >
        {/* Background Play Card */}
        <div className="rounded-[10px] border border-white/10 bg-[#16181d] p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Headphones
                size={16}
                strokeWidth={1.75}
                className="mt-0.5 shrink-0 text-[#ff6b84]"
                aria-hidden="true"
              />
              <div>
                <div className="text-[13px] font-medium text-[#f4f5f7]">
                  Background play
                </div>
                <p className="mt-0.5 text-[11px] text-[#9ca3af]">
                  Keep Reels playing when you switch tabs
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

          <div className="mt-2.5 flex items-center justify-between border-t border-white/8 pt-2.5">
            <div>
              <div className="text-[12px] text-[#d1d5db]">
                Auto Picture-in-Picture
              </div>
              <p className="text-[11px] text-[#9ca3af]">
                Float on tab switch (turn off to stop; P opens manually)
              </p>
            </div>
            <Switch
              checked={settings.autoPip}
              disabled={disabledAll}
              label="Automatically open Picture-in-Picture when switching tabs"
              onChange={(autoPip) => update({ autoPip })}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-white/8 pt-2.5">
            <span className="text-[12px] text-[#d1d5db]">
              Include Stories in background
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

          <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#9ca3af]">
            <ShieldCheck
              size={13}
              strokeWidth={1.75}
              className="shrink-0 text-[#9ca3af]"
              aria-hidden="true"
            />
            <span>DMs and open Messages panel stay excluded</span>
          </div>
        </div>

        {/* Seek Bar Card */}
        <div className="flex items-center justify-between gap-3 rounded-[10px] border border-white/10 bg-[#16181d] p-3">
          <div className="flex items-start gap-2.5">
            <SlidersHorizontal
              size={16}
              strokeWidth={1.75}
              className="mt-0.5 shrink-0 text-[#ff6b84]"
              aria-hidden="true"
            />
            <div>
              <div className="text-[13px] font-medium text-[#f4f5f7]">
                Reels seek bar
              </div>
              <p className="mt-0.5 text-[11px] text-[#9ca3af]">
                Scrub timeline with elapsed and total time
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

        {/* Playback Speed Card */}
        <div className="rounded-[10px] border border-white/10 bg-[#16181d] p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Gauge
                size={16}
                strokeWidth={1.75}
                className="mt-0.5 shrink-0 text-[#ff6b84]"
                aria-hidden="true"
              />
              <div>
                <div className="text-[13px] font-medium text-[#f4f5f7]">
                  Playback speed
                </div>
                <p className="mt-0.5 text-[11px] text-[#9ca3af]">
                  Speed pill and keyboard shortcuts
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

          <div className="mt-2.5 flex items-center justify-between gap-2">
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
                'tabular h-8 w-12 rounded-[6px] bg-[#1e2128] text-[12px] font-semibold text-[#f4f5f7] transition-colors duration-150',
                disabledAll ||
                !settings.speedControl ||
                settings.savedSpeed <= SPEED_PRESETS[0]
                  ? 'cursor-not-allowed opacity-40'
                  : 'cursor-pointer hover:bg-[#2a2e38] hover:text-white',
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
                'tabular flex-1 rounded-[6px] border border-white/10 bg-[#0e0f12] py-1.5 text-[13px] font-semibold transition-colors duration-150',
                settings.savedSpeed !== 1 ? 'text-[#ff8097]' : 'text-[#f4f5f7]',
                disabledAll || !settings.speedControl
                  ? 'cursor-not-allowed opacity-40'
                  : 'cursor-pointer hover:border-white/20',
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
                'tabular h-8 w-12 rounded-[6px] bg-[#1e2128] text-[12px] font-semibold text-[#f4f5f7] transition-colors duration-150',
                disabledAll ||
                !settings.speedControl ||
                settings.savedSpeed >= SPEED_PRESETS[SPEED_PRESETS.length - 1]
                  ? 'cursor-not-allowed opacity-40'
                  : 'cursor-pointer hover:bg-[#2a2e38] hover:text-white',
              ].join(' ')}
            >
              +0.25
            </button>
          </div>

          <div
            role="radiogroup"
            aria-label="Quick playback speeds"
            className="mt-2 grid grid-cols-7 gap-1"
          >
            {QUICK_SPEED_PRESETS.map((preset: SpeedPreset) => {
              const active = settings.savedSpeed === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabledAll || !settings.speedControl}
                  onClick={() => update({ savedSpeed: preset })}
                  className={[
                    'tabular rounded-[6px] py-1.5 text-[11px] font-semibold transition-colors duration-150',
                    disabledAll || !settings.speedControl
                      ? 'cursor-not-allowed opacity-40'
                      : 'cursor-pointer',
                    active
                      ? 'bg-[#e11d48] text-white'
                      : 'bg-[#1e2128] text-[#d1d5db] hover:bg-[#2a2e38] hover:text-white',
                  ].join(' ')}
                >
                  {formatSpeed(preset)}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-white/8 pt-2.5">
            <span className="text-[12px] text-[#d1d5db]">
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

      {/* Keyboard Shortcuts Footer */}
      <footer className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-[#9ca3af]">
        <span className="flex items-center gap-1">
          <kbd className="tabular rounded border border-white/15 bg-[#16181d] px-1.5 py-0.5 text-[10px] font-semibold text-[#f4f5f7]">
            [
          </kbd>
          <span>Slower</span>
        </span>
        <span className="flex items-center gap-1">
          <kbd className="tabular rounded border border-white/15 bg-[#16181d] px-1.5 py-0.5 text-[10px] font-semibold text-[#f4f5f7]">
            ]
          </kbd>
          <span>Faster</span>
        </span>
        <span className="flex items-center gap-1">
          <kbd className="tabular rounded border border-white/15 bg-[#16181d] px-1.5 py-0.5 text-[10px] font-semibold text-[#f4f5f7]">
            0
          </kbd>
          <span>Reset</span>
        </span>
        <span className="flex items-center gap-1">
          <kbd className="tabular rounded border border-white/15 bg-[#16181d] px-1.5 py-0.5 text-[10px] font-semibold text-[#f4f5f7]">
            P
          </kbd>
          <span>PiP</span>
        </span>
      </footer>
    </main>
  );
}
