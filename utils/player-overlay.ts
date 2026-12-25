import {
  clampControlsRatios,
  computeSeekTarget,
  formatSpeed,
  formatSpeedFixed,
  formatTime,
  stepSpeed,
  type ReelFlowSettings,
  type SpeedPreset,
} from './settings';
import {
  computeClippedVisibleRect,
  shouldResumeAfterPipClose,
  type BoxRect,
} from './visibility-rules';

const HOST_ATTR = 'data-reelflow-overlay';

const OVERLAY_STYLES = `
:host {
  all: initial;
  position: fixed;
  pointer-events: none;
  z-index: 2147483000;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
  color: #f4f5f7;
  user-select: none;
  -webkit-user-select: none;
}

*, *::before, *::after {
  box-sizing: border-box;
}

.rf-root {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

/* Draggable controls strip (defaults to top-left, clears seek bar) */
.rf-top-controls {
  position: absolute;
  top: 12px;
  left: 12px;
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: grab;
  touch-action: none;
}

.rf-top-controls.is-dragging {
  cursor: grabbing;
}

.rf-top-controls.is-dragging .rf-speed-bar,
.rf-top-controls.is-dragging .rf-pip-btn {
  opacity: 1;
}

/* Inline hover-to-expand speed bar */
.rf-speed-bar {
  display: flex;
  align-items: center;
  gap: 0;
  height: 28px;
  padding: 4px 8px;
  border-radius: 8px;
  background: rgba(20, 22, 26, 0.82);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.36);
  opacity: 0.86;
  transition: opacity 160ms ease, background-color 160ms ease, border-color 160ms ease, padding 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.rf-speed-bar:hover:not(.is-auto-collapsed),
.rf-speed-bar:has(:focus-visible):not(.is-auto-collapsed) {
  opacity: 1;
  padding: 4px 6px 4px 8px;
  background: rgba(20, 22, 26, 0.92);
  border-color: rgba(255, 255, 255, 0.24);
}

.rf-bar-actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 0;
  opacity: 0;
  overflow: hidden;
  margin-left: 0;
  pointer-events: none;
  transition: max-width 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease, margin-left 180ms cubic-bezier(0.22, 1, 0.36, 1);
}

.rf-speed-bar:hover:not(.is-auto-collapsed) .rf-bar-actions,
.rf-speed-bar:has(:focus-visible):not(.is-auto-collapsed) .rf-bar-actions {
  max-width: 112px;
  opacity: 1;
  margin-left: 4px;
  pointer-events: auto;
}

.rf-speed-readout {
  appearance: none;
  border: none;
  background: transparent;
  color: #f4f5f7;
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  min-width: 34px;
  padding: 4px 2px;
  border-radius: 5px;
  cursor: pointer;
  text-align: center;
  transition: color 140ms ease, background-color 140ms ease;
}

.rf-speed-readout:hover,
.rf-speed-readout:focus-visible {
  background: rgba(255, 255, 255, 0.1);
  outline: none;
}

.rf-speed-readout:focus-visible {
  box-shadow: 0 0 0 2px #ff4d6d;
}

.rf-speed-readout.is-modified {
  color: #ff8097;
}

.rf-bar-btn {
  appearance: none;
  border: none;
  width: 22px;
  height: 20px;
  padding: 0;
  border-radius: 5px;
  font-family: inherit;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 120ms ease, transform 100ms ease, opacity 120ms ease;
}

.rf-bar-btn:active {
  transform: scale(0.94);
}

.rf-bar-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px #ff4d6d;
}

.rf-bar-btn--primary {
  background: #f4f5f7;
  color: #111317;
}

.rf-bar-btn--primary:hover {
  background: #ffffff;
}

.rf-bar-btn--muted {
  background: rgba(255, 255, 255, 0.72);
  color: #181b21;
}

.rf-bar-btn--muted:hover {
  background: rgba(255, 255, 255, 0.92);
}

.rf-pip-btn {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(20, 22, 26, 0.82);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  color: #f4f5f7;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0.82;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.36);
  transition: opacity 160ms ease, background-color 160ms ease, border-color 160ms ease, transform 120ms ease;
}

.rf-pip-btn:hover,
.rf-pip-btn:focus-visible {
  opacity: 1;
  background: rgba(20, 22, 26, 0.94);
  border-color: rgba(255, 255, 255, 0.3);
  outline: none;
}

.rf-pip-btn:focus-visible {
  box-shadow: 0 0 0 2px #ff4d6d;
}

.rf-pip-btn:active {
  transform: scale(0.95);
}

.rf-pip-btn.is-active {
  opacity: 1;
  border-color: rgba(255, 77, 109, 0.78);
  background: rgba(22, 14, 18, 0.88);
  color: #ff8097;
}

/* Bottom Seek Bar */
.rf-seek-zone {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 5px 8px 2px;
  pointer-events: auto;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  background: linear-gradient(to top, rgba(0, 0, 0, 0.36), transparent);
}

.rf-time-pill {
  position: absolute;
  left: 10px;
  bottom: 14px;
  margin-bottom: 0;
  padding: 3px 7px;
  border-radius: 6px;
  background: rgba(14, 15, 18, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f4f5f7;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.01em;
  opacity: 0;
  transform: translateY(2px);
  transition: opacity 150ms ease, transform 150ms ease;
  pointer-events: none;
}

.rf-seek-zone:hover .rf-time-pill,
.rf-seek-zone.is-near-bottom .rf-time-pill,
.rf-seek-zone.is-scrubbing .rf-time-pill {
  opacity: 1;
  transform: translateY(0);
}

.rf-track-wrap {
  position: relative;
  height: 6px;
  display: flex;
  align-items: center;
}

.rf-track {
  position: relative;
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.28);
  transition: height 140ms ease;
}

.rf-seek-zone.is-near-bottom .rf-track {
  height: 4px;
}

.rf-seek-zone:hover .rf-track,
.rf-seek-zone.is-scrubbing .rf-track {
  height: 6px;
}

.rf-hover-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 0%;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.24);
  pointer-events: none;
  opacity: 0;
  transition: opacity 120ms ease;
}

.rf-seek-zone:hover .rf-hover-fill {
  opacity: 1;
}

.rf-fill {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 0%;
  border-radius: 999px;
  background: #ffffff;
  pointer-events: none;
}

.rf-seek-zone.is-scrubbing .rf-fill {
  background: #ff4d6d;
}

.rf-thumb {
  position: absolute;
  top: 50%;
  left: 0%;
  width: 12px;
  height: 12px;
  border-radius: 999px;
  background: #ffffff;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.55);
  transform: translate(-50%, -50%) scale(0);
  transition: transform 140ms ease, background-color 140ms ease;
  pointer-events: none;
}

.rf-seek-zone:hover .rf-thumb,
.rf-seek-zone.is-scrubbing .rf-thumb {
  transform: translate(-50%, -50%) scale(1);
}

.rf-seek-zone.is-scrubbing .rf-thumb {
  background: #ff4d6d;
  transform: translate(-50%, -50%) scale(1.15);
}

/* HUD Toast for keyboard speed, skip, and PiP changes */
.rf-toast {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%) scale(0.92);
  padding: 8px 16px;
  border-radius: 999px;
  background: rgba(14, 15, 18, 0.86);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.16);
  color: #ffffff;
  font-size: 16px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  opacity: 0;
  pointer-events: none;
  transition: opacity 160ms ease, transform 160ms ease;
}

.rf-toast.is-visible {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1);
}

.rf-hidden {
  display: none !important;
}

@media (prefers-reduced-motion: reduce) {
  .rf-speed-bar,
  .rf-bar-actions,
  .rf-speed-readout,
  .rf-bar-btn,
  .rf-pip-btn,
  .rf-time-pill,
  .rf-track,
  .rf-hover-fill,
  .rf-thumb,
  .rf-toast {
    transition: none !important;
  }
}
`;

export interface PlayerOverlayCallbacks {
  onSpeedChosen: (speed: SpeedPreset) => void;
  onPositionChanged: (x: number, y: number) => void;
}

type AutoPipVideo = HTMLVideoElement & {
  autoPictureInPicture?: boolean;
};

export class VideoPlayerController {
  readonly video: HTMLVideoElement;
  private host: HTMLDivElement;
  private shadow: ShadowRoot;
  private topControls: HTMLDivElement;
  private speedBar: HTMLDivElement;
  private barActions: HTMLDivElement;
  private readoutBtn: HTMLButtonElement;
  private rewindBtn: HTMLButtonElement;
  private slowerBtn: HTMLButtonElement;
  private fasterBtn: HTMLButtonElement;
  private forwardBtn: HTMLButtonElement;
  private pipBtn: HTMLButtonElement;
  private seekZone: HTMLDivElement;
  private timePill: HTMLDivElement;
  private trackEl: HTMLDivElement;
  private hoverFillEl: HTMLDivElement;
  private fillEl: HTMLDivElement;
  private thumbEl: HTMLDivElement;
  private toastEl: HTMLDivElement;

  private settings: ReelFlowSettings;
  private callbacks: PlayerOverlayCallbacks;
  private desiredSpeed: SpeedPreset;
  private lastSrc: string;
  private posX: number;
  private posY: number;
  private dragPointerId: number | null = null;
  private dragStartClientX = 0;
  private dragStartClientY = 0;
  private dragStartLeft = 0;
  private dragStartTop = 0;
  private isDragging = false;
  private suppressClickUntil = 0;
  private isOverlayVisible = false;
  private suppressed = false;
  private isScrubbing = false;
  private lastRect: BoxRect | null = null;
  private isApplyingRate = false;
  private lastSeekPointerDownAt = 0;
  private seekLockUntil = 0;
  private pipPauseAt: number | null = null;
  private pipResumeTimer: number | null = null;
  private pipDismissedForReel = false;
  private collapseOnToastEnd = false;
  private rafId: number | null = null;
  private toastTimer: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private destroyed = false;

  constructor(
    video: HTMLVideoElement,
    settings: ReelFlowSettings,
    callbacks: PlayerOverlayCallbacks,
  ) {
    this.video = video;
    this.settings = settings;
    this.callbacks = callbacks;
    this.desiredSpeed = settings.rememberSpeed ? settings.savedSpeed : 1;
    this.lastSrc = video.currentSrc || video.src || '';
    this.posX = settings.controlsX;
    this.posY = settings.controlsY;

    this.host = document.createElement('div');
    this.host.setAttribute(HOST_ATTR, 'true');
    this.shadow = this.host.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = OVERLAY_STYLES;

    const root = document.createElement('div');
    root.className = 'rf-root';

    // Top Controls Container (Inline Speed Bar + PiP)
    this.topControls = document.createElement('div');
    this.topControls.className = 'rf-top-controls';

    // Inline Speed Bar: [1.00] [«] [-] [+] [»] [×]
    this.speedBar = document.createElement('div');
    this.speedBar.className = 'rf-speed-bar';
    this.speedBar.setAttribute('role', 'group');
    this.speedBar.setAttribute('aria-label', 'Playback speed controls');

    this.readoutBtn = document.createElement('button');
    this.readoutBtn.type = 'button';
    this.readoutBtn.className = 'rf-speed-readout';
    this.readoutBtn.setAttribute('aria-label', 'Reset playback speed to 1.00');
    this.readoutBtn.title = 'Click to reset to 1.00×';

    this.rewindBtn = document.createElement('button');
    this.rewindBtn.type = 'button';
    this.rewindBtn.className = 'rf-bar-btn rf-bar-btn--muted';
    this.rewindBtn.textContent = '«';
    this.rewindBtn.setAttribute('aria-label', 'Rewind 5 seconds');
    this.rewindBtn.title = 'Rewind 5s';

    this.slowerBtn = document.createElement('button');
    this.slowerBtn.type = 'button';
    this.slowerBtn.className = 'rf-bar-btn rf-bar-btn--primary';
    this.slowerBtn.textContent = '−';
    this.slowerBtn.setAttribute('aria-label', 'Decrease speed by 0.25');
    this.slowerBtn.title = 'Slower (−0.25×)';

    this.fasterBtn = document.createElement('button');
    this.fasterBtn.type = 'button';
    this.fasterBtn.className = 'rf-bar-btn rf-bar-btn--primary';
    this.fasterBtn.textContent = '+';
    this.fasterBtn.setAttribute('aria-label', 'Increase speed by 0.25');
    this.fasterBtn.title = 'Faster (+0.25×)';

    this.forwardBtn = document.createElement('button');
    this.forwardBtn.type = 'button';
    this.forwardBtn.className = 'rf-bar-btn rf-bar-btn--muted';
    this.forwardBtn.textContent = '»';
    this.forwardBtn.setAttribute('aria-label', 'Forward 5 seconds');
    this.forwardBtn.title = 'Forward 5s';

    this.barActions = document.createElement('div');
    this.barActions.className = 'rf-bar-actions';
    this.barActions.append(
      this.rewindBtn,
      this.slowerBtn,
      this.fasterBtn,
      this.forwardBtn,
    );

    this.speedBar.append(this.readoutBtn, this.barActions);

    // Picture-in-Picture Button
    this.pipBtn = document.createElement('button');
    this.pipBtn.type = 'button';
    this.pipBtn.className = 'rf-pip-btn';
    this.pipBtn.setAttribute('aria-label', 'Picture-in-Picture (P)');
    this.pipBtn.title = 'Picture-in-Picture (P)';
    const svgNS = 'http://www.w3.org/2000/svg';
    const pipSvg = document.createElementNS(svgNS, 'svg');
    pipSvg.setAttribute('width', '13');
    pipSvg.setAttribute('height', '13');
    pipSvg.setAttribute('viewBox', '0 0 16 16');
    pipSvg.setAttribute('fill', 'none');
    pipSvg.setAttribute('aria-hidden', 'true');
    const outerRect = document.createElementNS(svgNS, 'rect');
    outerRect.setAttribute('x', '1.5');
    outerRect.setAttribute('y', '2.5');
    outerRect.setAttribute('width', '13');
    outerRect.setAttribute('height', '11');
    outerRect.setAttribute('rx', '2');
    outerRect.setAttribute('stroke', 'currentColor');
    outerRect.setAttribute('stroke-width', '1.4');
    const innerRect = document.createElementNS(svgNS, 'rect');
    innerRect.setAttribute('x', '7.5');
    innerRect.setAttribute('y', '7.5');
    innerRect.setAttribute('width', '5');
    innerRect.setAttribute('height', '4');
    innerRect.setAttribute('rx', '1');
    innerRect.setAttribute('fill', 'currentColor');
    pipSvg.append(outerRect, innerRect);
    this.pipBtn.appendChild(pipSvg);

    this.topControls.append(this.speedBar, this.pipBtn);

    // Seek Bar
    this.seekZone = document.createElement('div');
    this.seekZone.className = 'rf-seek-zone';
    this.seekZone.setAttribute('role', 'slider');
    this.seekZone.setAttribute('aria-label', 'Seek video');
    this.seekZone.setAttribute('tabindex', '0');

    this.timePill = document.createElement('div');
    this.timePill.className = 'rf-time-pill';
    this.timePill.textContent = '0:00 / 0:00';

    const trackWrap = document.createElement('div');
    trackWrap.className = 'rf-track-wrap';

    this.trackEl = document.createElement('div');
    this.trackEl.className = 'rf-track';

    this.hoverFillEl = document.createElement('div');
    this.hoverFillEl.className = 'rf-hover-fill';

    this.fillEl = document.createElement('div');
    this.fillEl.className = 'rf-fill';

    this.thumbEl = document.createElement('div');
    this.thumbEl.className = 'rf-thumb';

    this.trackEl.append(this.hoverFillEl, this.fillEl, this.thumbEl);
    trackWrap.appendChild(this.trackEl);
    this.seekZone.append(this.timePill, trackWrap);

    // HUD Toast
    this.toastEl = document.createElement('div');
    this.toastEl.className = 'rf-toast';
    this.toastEl.setAttribute('aria-live', 'polite');

    root.append(this.topControls, this.seekZone, this.toastEl);
    this.shadow.append(style, root);
    document.body.appendChild(this.host);

    this.syncPipAttributes();
    this.bindEvents();
    this.syncVisibility();
    this.syncPipUi();
    this.applyPlaybackRate();
    this.renderSpeedUi();
    this.syncPosition();
    this.updateProgressUi();
    if (!this.video.paused) {
      this.startProgressLoop();
    }
  }

  private stopEvent(e: Event): void {
    // Bubble-only stop so local listeners on the same element always execute
    e.stopPropagation();
  }

  isPipDismissed(): boolean {
    return this.pipDismissedForReel;
  }

  private syncPipAttributes(): void {
    try {
      const allowAuto =
        this.settings.enabled &&
        this.settings.autoPip &&
        !this.pipDismissedForReel;

      if (document.pictureInPictureElement === this.video) {
        this.video.removeAttribute('disablepictureinpicture');
        this.video.disablePictureInPicture = false;
        return;
      }

      (this.video as AutoPipVideo).autoPictureInPicture = allowAuto;
      this.video.disablePictureInPicture = !allowAuto;
      if (allowAuto) {
        this.video.removeAttribute('disablepictureinpicture');
      } else {
        this.video.setAttribute('disablepictureinpicture', '');
      }
    } catch {
      // Ignore if browser rejects experimental PiP property
    }
  }

  private syncPipUi(): void {
    const active = document.pictureInPictureElement === this.video;
    this.pipBtn.classList.toggle('is-active', active);
    this.pipBtn.setAttribute('aria-pressed', String(active));
  }

  async togglePictureInPicture(): Promise<void> {
    if (!document.pictureInPictureEnabled) {
      this.showHudToast('PiP unavailable');
      return;
    }
    try {
      if (document.pictureInPictureElement === this.video) {
        this.pipDismissedForReel = true;
        await document.exitPictureInPicture();
        this.syncPipAttributes();
        this.showHudToast('PiP off');
      } else {
        this.pipDismissedForReel = false;
        this.video.removeAttribute('disablepictureinpicture');
        this.video.disablePictureInPicture = false;
        await this.video.requestPictureInPicture();
        this.syncPipAttributes();
        this.showHudToast('PiP on');
      }
      this.syncPipUi();
    } catch {
      this.syncPipAttributes();
      this.showHudToast('PiP blocked');
    }
  }

  private skipBy(deltaSeconds: number, collapseAfter = false): void {
    const duration = this.video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const maxTime = Math.max(0, duration - 0.05);
    const target = Math.max(0, Math.min(maxTime, this.video.currentTime + deltaSeconds));
    this.seekLockUntil = performance.now() + 250;
    try {
      this.video.currentTime = target;
    } catch {
      // Ignore if browser rejects seek during load
    }
    this.updateProgressUi(target, duration);
    this.showHudToast(
      deltaSeconds > 0 ? `+${deltaSeconds}s` : `${deltaSeconds}s`,
      collapseAfter,
    );
  }

  private bindEvents(): void {
    // Register functional listeners BEFORE bubbling stoppers
    this.readoutBtn.addEventListener('click', this.handleReadoutClick);
    this.rewindBtn.addEventListener('click', this.handleRewindClick);
    this.slowerBtn.addEventListener('click', this.handleSlowerClick);
    this.fasterBtn.addEventListener('click', this.handleFasterClick);
    this.forwardBtn.addEventListener('click', this.handleForwardClick);
    this.pipBtn.addEventListener('click', this.handlePipBtnClick);
    this.speedBar.addEventListener('mouseenter', this.handleSpeedBarReset);
    this.speedBar.addEventListener('mouseleave', this.handleSpeedBarReset);

    // Drag-to-move controls strip anywhere inside the video frame
    this.topControls.addEventListener('pointerdown', this.handleControlsPointerDown);

    // Seek scrubbing and direct click-to-seek
    this.seekZone.addEventListener('pointerdown', this.handleSeekPointerDown);
    this.seekZone.addEventListener('pointermove', this.handleSeekPointerMove);
    this.seekZone.addEventListener('pointerup', this.handleSeekPointerUp);
    this.seekZone.addEventListener('pointercancel', this.handleSeekPointerUp);
    this.seekZone.addEventListener('pointerleave', this.handleSeekPointerLeave);
    this.seekZone.addEventListener('click', this.handleSeekClick);
    this.seekZone.addEventListener('keydown', this.handleSeekKeyDown);

    // Prevent Instagram's click-to-pause from firing (bubble-only stop)
    const swallowEvents = [
      'pointerdown',
      'mousedown',
      'mouseup',
      'click',
      'dblclick',
      'touchstart',
    ];
    for (const evt of swallowEvents) {
      this.topControls.addEventListener(evt, this.handleSwallow);
      this.seekZone.addEventListener(evt, this.handleSwallow);
    }

    // Video lifecycle listeners
    this.video.addEventListener('play', this.handleVideoPlay);
    this.video.addEventListener('playing', this.handleVideoPlay);
    this.video.addEventListener('pause', this.handleVideoPause);
    this.video.addEventListener('ended', this.handleVideoPause);
    this.video.addEventListener('timeupdate', this.handleTimeUpdate);
    this.video.addEventListener('loadstart', this.handleSourceChange);
    this.video.addEventListener('loadedmetadata', this.handleLoadedMetadata);
    this.video.addEventListener('durationchange', this.handleTimeUpdate);
    this.video.addEventListener('ratechange', this.handleRateChange);
    this.video.addEventListener('enterpictureinpicture', this.handleEnterPip);
    this.video.addEventListener('leavepictureinpicture', this.handleLeavePip);

    // Keep fixed portal locked to video across resizes and inner-container scrolls
    window.addEventListener('scroll', this.handleWindowRelayout, true);
    window.addEventListener('resize', this.handleWindowRelayout);
    window.addEventListener('transitionend', this.handleWindowRelayout, true);
    window.addEventListener('pointermove', this.handleWindowPointerMove, {
      passive: true,
    });
    document.documentElement.addEventListener(
      'mouseleave',
      this.handleDocumentMouseLeave,
    );
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.syncPosition());
      this.resizeObserver.observe(this.video);
    }
  }

  private handleSwallow = (e: Event): void => {
    this.stopEvent(e);
  };

  private handleWindowRelayout = (): void => {
    this.syncPosition();
  };

  private handleWindowPointerMove = (e: PointerEvent): void => {
    if (!this.isOverlayVisible || this.destroyed) {
      this.seekZone.classList.remove('is-near-bottom');
      return;
    }
    const rect = this.lastRect ?? this.video.getBoundingClientRect();
    const inHorizontal = e.clientX >= rect.left && e.clientX <= rect.right;
    const inBottomBand =
      e.clientY >= rect.bottom - 72 && e.clientY <= rect.bottom + 8;
    this.seekZone.classList.toggle(
      'is-near-bottom',
      inHorizontal && inBottomBand,
    );
  };

  private handleDocumentMouseLeave = (): void => {
    this.seekZone.classList.remove('is-near-bottom');
  };

  private handleSpeedBarReset = (): void => {
    this.collapseOnToastEnd = false;
    this.speedBar.classList.remove('is-auto-collapsed');
  };

  private handleControlsPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const hostRect = this.host.getBoundingClientRect();
    const ctrlRect = this.topControls.getBoundingClientRect();
    this.dragPointerId = e.pointerId;
    this.dragStartClientX = e.clientX;
    this.dragStartClientY = e.clientY;
    this.dragStartLeft = ctrlRect.left - hostRect.left;
    this.dragStartTop = ctrlRect.top - hostRect.top;
    this.isDragging = false;
    window.addEventListener('pointermove', this.handleControlsPointerMove, true);
    window.addEventListener('pointerup', this.handleControlsPointerUp, true);
    window.addEventListener('pointercancel', this.handleControlsPointerUp, true);
  };

  private handleControlsPointerMove = (e: PointerEvent): void => {
    if (this.dragPointerId === null || e.pointerId !== this.dragPointerId) return;
    const dx = e.clientX - this.dragStartClientX;
    const dy = e.clientY - this.dragStartClientY;

    if (!this.isDragging) {
      if (Math.hypot(dx, dy) < 5) return;
      this.isDragging = true;
      this.topControls.classList.add('is-dragging');
      try {
        this.topControls.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    }

    e.preventDefault();
    const hostRect = this.lastRect ?? this.video.getBoundingClientRect();
    const controlsW = this.topControls.offsetWidth || 90;
    const controlsH = this.topControls.offsetHeight || 28;
    const pad = 12;
    const bottomPad = 24;
    const maxX = Math.max(0, hostRect.width - controlsW - pad * 2);
    const maxY = Math.max(0, hostRect.height - controlsH - pad - bottomPad);
    const nextLeft = Math.max(pad, Math.min(pad + maxX, this.dragStartLeft + dx));
    const nextTop = Math.max(pad, Math.min(pad + maxY, this.dragStartTop + dy));

    const ratios = clampControlsRatios(
      nextLeft,
      nextTop,
      hostRect.width,
      hostRect.height,
      controlsW,
      controlsH,
    );
    this.posX = ratios.x;
    this.posY = ratios.y;

    this.topControls.style.right = 'auto';
    this.topControls.style.left = `${Math.round(nextLeft)}px`;
    this.topControls.style.top = `${Math.round(nextTop)}px`;
  };

  private detachDragListeners(): void {
    window.removeEventListener('pointermove', this.handleControlsPointerMove, true);
    window.removeEventListener('pointerup', this.handleControlsPointerUp, true);
    window.removeEventListener('pointercancel', this.handleControlsPointerUp, true);
  }

  private handleControlsPointerUp = (e: PointerEvent): void => {
    if (this.dragPointerId === null || e.pointerId !== this.dragPointerId) return;
    this.detachDragListeners();
    const wasDragging = this.isDragging;
    this.isDragging = false;
    this.dragPointerId = null;

    if (wasDragging) {
      this.topControls.classList.remove('is-dragging');
      this.suppressClickUntil = performance.now() + 150;
      try {
        if (this.topControls.hasPointerCapture(e.pointerId)) {
          this.topControls.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      const hostRect = this.lastRect ?? this.video.getBoundingClientRect();
      this.applyControlsPosition(hostRect.width, hostRect.height);
      this.callbacks.onPositionChanged(this.posX, this.posY);
    }
  };

  private applyControlsPosition(videoW: number, videoH: number): void {
    if (this.isDragging) return;
    const controlsW = this.topControls.offsetWidth || 90;
    const controlsH = this.topControls.offsetHeight || 28;
    const pad = 12;
    const bottomPad = 24;
    const maxX = Math.max(0, videoW - controlsW - pad * 2);
    const maxY = Math.max(0, videoH - controlsH - pad - bottomPad);
    this.topControls.style.top = `${Math.round(pad + this.posY * maxY)}px`;

    // Anchor to right edge when placed in right half so hover-expansion stays inside the video
    if (this.posX > 0.5) {
      this.topControls.style.left = 'auto';
      this.topControls.style.right = `${Math.round(pad + (1 - this.posX) * maxX)}px`;
    } else {
      this.topControls.style.right = 'auto';
      this.topControls.style.left = `${Math.round(pad + this.posX * maxX)}px`;
    }
  }

  private handleReadoutClick = (e: MouseEvent): void => {
    this.stopEvent(e);
    (e.currentTarget as HTMLButtonElement).blur();
    if (performance.now() < this.suppressClickUntil) return;
    this.setSpeed(1, true, true, true);
  };

  private handleRewindClick = (e: MouseEvent): void => {
    this.stopEvent(e);
    (e.currentTarget as HTMLButtonElement).blur();
    if (performance.now() < this.suppressClickUntil) return;
    this.skipBy(-5, true);
  };

  private handleSlowerClick = (e: MouseEvent): void => {
    this.stopEvent(e);
    (e.currentTarget as HTMLButtonElement).blur();
    if (performance.now() < this.suppressClickUntil) return;
    const next = stepSpeed(this.desiredSpeed, -1);
    this.setSpeed(next, true, true, true);
  };

  private handleFasterClick = (e: MouseEvent): void => {
    this.stopEvent(e);
    (e.currentTarget as HTMLButtonElement).blur();
    if (performance.now() < this.suppressClickUntil) return;
    const next = stepSpeed(this.desiredSpeed, 1);
    this.setSpeed(next, true, true, true);
  };

  private handleForwardClick = (e: MouseEvent): void => {
    this.stopEvent(e);
    (e.currentTarget as HTMLButtonElement).blur();
    if (performance.now() < this.suppressClickUntil) return;
    this.skipBy(5, true);
  };

  private handlePipBtnClick = (e: MouseEvent): void => {
    this.stopEvent(e);
    (e.currentTarget as HTMLButtonElement).blur();
    if (performance.now() < this.suppressClickUntil) return;
    void this.togglePictureInPicture();
  };

  private handleEnterPip = (): void => {
    this.pipPauseAt = null;
    this.syncPipUi();
  };

  private handleLeavePip = (): void => {
    this.syncPipUi();
    const msSincePipPause =
      this.pipPauseAt !== null ? performance.now() - this.pipPauseAt : null;
    this.pipPauseAt = null;

    const closedViaPipX =
      this.video.paused ||
      (msSincePipPause !== null && msSincePipPause >= 0 && msSincePipPause < 450);

    if (closedViaPipX) {
      this.pipDismissedForReel = true;
      this.syncPipAttributes();
    }

    if (
      !shouldResumeAfterPipClose({
        enabled: this.settings.enabled,
        backgroundPlay: this.settings.backgroundPlay,
        ended: this.video.ended,
        currentlyPaused: this.video.paused,
        msSincePipPause,
      })
    ) {
      return;
    }

    if (this.video.paused) {
      void this.video.play().catch(() => {});
    }

    if (this.pipResumeTimer !== null) {
      window.clearTimeout(this.pipResumeTimer);
    }
    this.pipResumeTimer = window.setTimeout(() => {
      this.pipResumeTimer = null;
      if (
        !this.destroyed &&
        this.video.isConnected &&
        !this.video.ended &&
        this.video.paused
      ) {
        this.pipDismissedForReel = true;
        this.syncPipAttributes();
        void this.video.play().catch(() => {});
      }
    }, 80);
  };

  private getSeekableEnd(): number | undefined {
    try {
      const seekable = this.video.seekable;
      if (seekable && seekable.length > 0) {
        return seekable.end(seekable.length - 1);
      }
    } catch {
      // Ignore if seekable range cannot be read
    }
    return undefined;
  }

  private seekToClientX(clientX: number): void {
    const rect = this.trackEl.getBoundingClientRect();
    const target = computeSeekTarget(
      clientX,
      rect.left,
      rect.width,
      this.video.duration,
      this.getSeekableEnd(),
    );
    if (target === null) return;
    this.seekLockUntil = performance.now() + 250;
    try {
      this.video.currentTime = target;
    } catch {
      // Ignore if browser rejects seek during load
    }
    this.updateProgressUi(target, this.video.duration);
  }

  private handleSeekPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.stopEvent(e);
    e.preventDefault();
    this.lastSeekPointerDownAt = performance.now();
    this.isScrubbing = true;
    this.seekZone.classList.add('is-scrubbing');
    try {
      this.seekZone.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer cannot be captured
    }
    this.seekToClientX(e.clientX);
  };

  private handleSeekPointerMove = (e: PointerEvent): void => {
    const rect = this.trackEl.getBoundingClientRect();
    if (rect.width > 0) {
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      this.hoverFillEl.style.width = `${(ratio * 100).toFixed(2)}%`;
    }
    if (this.isScrubbing) {
      this.stopEvent(e);
      this.seekToClientX(e.clientX);
    }
  };

  private handleSeekPointerUp = (e: PointerEvent): void => {
    if (!this.isScrubbing) return;
    this.stopEvent(e);
    this.isScrubbing = false;
    this.seekZone.classList.remove('is-scrubbing');
    try {
      if (this.seekZone.hasPointerCapture(e.pointerId)) {
        this.seekZone.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
  };

  private handleSeekClick = (e: MouseEvent): void => {
    this.stopEvent(e);
    e.preventDefault();
    // Fallback for synthetic or trackpad clicks where pointerdown did not already seek
    if (performance.now() - this.lastSeekPointerDownAt > 50) {
      this.seekToClientX(e.clientX);
    }
  };

  private handleSeekPointerLeave = (): void => {
    this.hoverFillEl.style.width = '0%';
  };

  private handleSeekKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowRight') {
      this.stopEvent(e);
      e.preventDefault();
      this.skipBy(5);
    } else if (e.key === 'ArrowLeft') {
      this.stopEvent(e);
      e.preventDefault();
      this.skipBy(-5);
    }
  };

  private handleVideoPlay = (): void => {
    this.pipPauseAt = null;
    this.applyPlaybackRate();
    this.syncPipAttributes();
    this.syncPosition();
    this.startProgressLoop();
  };

  private handleVideoPause = (): void => {
    if (document.pictureInPictureElement === this.video) {
      this.pipPauseAt = performance.now();
    }
    this.stopProgressLoop();
    this.updateProgressUi();
  };

  private handleTimeUpdate = (): void => {
    if (this.isScrubbing) return;
    if (performance.now() < this.seekLockUntil) return;
    this.updateProgressUi();
  };

  private checkSourceRecycled(): void {
    const src = this.video.currentSrc || this.video.src || '';
    if (src && this.lastSrc && src !== this.lastSrc) {
      this.lastSrc = src;
      this.pipDismissedForReel = false;
      this.syncPipAttributes();
      if (!this.settings.rememberSpeed && this.desiredSpeed !== 1) {
        this.setSpeed(1, false, false);
      }
    } else if (src && !this.lastSrc) {
      this.lastSrc = src;
    }
  }

  private handleSourceChange = (): void => {
    this.checkSourceRecycled();
  };

  private handleLoadedMetadata = (): void => {
    this.checkSourceRecycled();
    this.applyPlaybackRate();
    this.syncPipAttributes();
    this.updateProgressUi();
  };

  private handleRateChange = (): void => {
    if (this.isApplyingRate) return;
    if (!this.settings.enabled || !this.settings.speedControl) return;
    // Resist Instagram silently resetting playbackRate back to 1
    if (Math.abs(this.video.playbackRate - this.desiredSpeed) > 0.01) {
      this.applyPlaybackRate();
    }
  };

  private startProgressLoop(): void {
    if (this.rafId !== null || this.destroyed) return;
    const tick = () => {
      if (this.destroyed || this.video.paused || this.video.ended) {
        this.rafId = null;
        return;
      }
      this.syncPosition();
      if (!this.isScrubbing && performance.now() >= this.seekLockUntil) {
        this.updateProgressUi();
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private stopProgressLoop(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  getVisibleRect(): BoxRect | null {
    return this.isOverlayVisible ? this.lastRect : null;
  }

  setSuppressed(suppressed: boolean): void {
    this.suppressed = suppressed;
    if (suppressed) {
      this.host.style.display = 'none';
      this.seekZone.classList.remove('is-near-bottom');
    } else if (this.isOverlayVisible && this.lastRect && !this.destroyed) {
      this.host.style.display = 'block';
    }
  }

  syncPosition(): void {
    if (this.destroyed || !this.video.isConnected) {
      this.isOverlayVisible = false;
      this.lastRect = null;
      this.seekZone.classList.remove('is-near-bottom');
      this.host.style.display = 'none';
      return;
    }

    const { raw, visible } = getVisibleVideoRect(this.video);
    const minVisibleW = Math.max(120, raw.width * 0.55);
    const minVisibleH = Math.max(80, raw.height * 0.45);
    if (
      raw.width < 200 ||
      raw.height < 160 ||
      visible.width < minVisibleW ||
      visible.height < minVisibleH
    ) {
      this.isOverlayVisible = false;
      this.lastRect = null;
      this.seekZone.classList.remove('is-near-bottom');
      this.host.style.display = 'none';
      if (this.pipDismissedForReel && document.pictureInPictureElement !== this.video) {
        this.pipDismissedForReel = false;
        this.syncPipAttributes();
      }
      if (!this.settings.rememberSpeed && this.desiredSpeed !== 1) {
        this.setSpeed(1, false, false);
      }
      return;
    }

    // Hide overlay if an unrelated modal dialog obscures the visible video center
    const centerX = visible.left + visible.width / 2;
    const centerY = visible.top + visible.height / 2;
    const hit = document.elementFromPoint(centerX, centerY);
    if (hit && hit !== this.host && !this.host.contains(hit)) {
      const dialog = hit.closest('[role="dialog"]');
      if (dialog && !dialog.contains(this.video)) {
        this.isOverlayVisible = false;
        this.lastRect = null;
        this.seekZone.classList.remove('is-near-bottom');
        this.host.style.display = 'none';
        return;
      }
    }

    this.lastRect = visible;
    this.isOverlayVisible = true;
    this.host.style.display = this.suppressed ? 'none' : 'block';
    this.host.style.left = `${Math.round(visible.left)}px`;
    this.host.style.top = `${Math.round(visible.top)}px`;
    this.host.style.width = `${Math.round(visible.width)}px`;
    this.host.style.height = `${Math.round(visible.height)}px`;
    this.applyControlsPosition(visible.width, visible.height);
  }

  private updateProgressUi(
    overrideCurrent?: number,
    overrideDuration?: number,
  ): void {
    const duration = overrideDuration ?? this.video.duration;
    const current = overrideCurrent ?? this.video.currentTime;
    const pct =
      Number.isFinite(duration) && duration > 0
        ? Math.max(0, Math.min(100, (current / duration) * 100))
        : 0;
    const pctStr = `${pct.toFixed(2)}%`;
    this.fillEl.style.width = pctStr;
    this.thumbEl.style.left = pctStr;
    this.timePill.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
    this.seekZone.setAttribute('aria-valuemin', '0');
    this.seekZone.setAttribute(
      'aria-valuemax',
      Number.isFinite(duration) ? String(Math.floor(duration)) : '0',
    );
    this.seekZone.setAttribute('aria-valuenow', String(Math.floor(current)));
  }

  private applyPlaybackRate(): void {
    const target =
      this.settings.enabled && this.settings.speedControl
        ? this.desiredSpeed
        : 1;
    if (Math.abs(this.video.playbackRate - target) <= 0.005) return;
    this.isApplyingRate = true;
    try {
      this.video.playbackRate = target;
    } finally {
      this.isApplyingRate = false;
    }
  }

  private renderSpeedUi(): void {
    this.readoutBtn.textContent = formatSpeedFixed(this.desiredSpeed);
    this.readoutBtn.classList.toggle('is-modified', this.desiredSpeed !== 1);
  }

  private syncVisibility(): void {
    const showSeek = this.settings.enabled && this.settings.seekBar;
    const showSpeed = this.settings.enabled && this.settings.speedControl;
    const showPip = this.settings.enabled;
    this.seekZone.classList.toggle('rf-hidden', !showSeek);
    this.speedBar.classList.toggle('rf-hidden', !showSpeed);
    this.pipBtn.classList.toggle('rf-hidden', !showPip);
    this.topControls.classList.toggle('rf-hidden', !showSpeed && !showPip);
  }

  setSpeed(
    speed: SpeedPreset,
    notify: boolean,
    showToast = false,
    collapseAfter = false,
  ): void {
    this.desiredSpeed = speed;
    this.applyPlaybackRate();
    this.renderSpeedUi();
    if (showToast) {
      this.showHudToast(formatSpeed(speed), collapseAfter);
    }
    if (notify) {
      this.callbacks.onSpeedChosen(speed);
    }
  }

  getSpeed(): SpeedPreset {
    return this.desiredSpeed;
  }

  showHudToast(label: string, collapseAfter = false): void {
    this.toastEl.textContent = label;
    this.toastEl.classList.add('is-visible');
    if (collapseAfter) {
      this.collapseOnToastEnd = true;
    }
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
      this.toastTimer = null;
      if (this.collapseOnToastEnd && !this.destroyed) {
        this.collapseOnToastEnd = false;
        this.speedBar.classList.add('is-auto-collapsed');
      }
    }, 800);
  }

  setPosition(x: number, y: number): void {
    this.posX = Math.max(0, Math.min(1, x));
    this.posY = Math.max(0, Math.min(1, y));
    if (this.lastRect) {
      this.applyControlsPosition(this.lastRect.width, this.lastRect.height);
    }
  }

  updateSettings(next: ReelFlowSettings): void {
    const turnedOffRemember = this.settings.rememberSpeed && !next.rememberSpeed;
    this.settings = next;
    if (next.rememberSpeed) {
      this.desiredSpeed = next.savedSpeed;
    } else if (turnedOffRemember) {
      this.desiredSpeed = 1;
    }
    this.posX = next.controlsX;
    this.posY = next.controlsY;

    if (
      (!next.enabled || !next.autoPip) &&
      document.pictureInPictureElement === this.video
    ) {
      void document.exitPictureInPicture().catch(() => {});
    }

    this.syncPipAttributes();
    this.syncVisibility();
    this.applyPlaybackRate();
    this.renderSpeedUi();
    this.syncPosition();
  }

  isConnected(): boolean {
    return this.video.isConnected && this.host.isConnected;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopProgressLoop();
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    if (this.pipResumeTimer !== null) {
      window.clearTimeout(this.pipResumeTimer);
      this.pipResumeTimer = null;
    }
    this.collapseOnToastEnd = false;
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    this.detachDragListeners();
    this.topControls.removeEventListener('pointerdown', this.handleControlsPointerDown);
    this.speedBar.removeEventListener('mouseenter', this.handleSpeedBarReset);
    this.speedBar.removeEventListener('mouseleave', this.handleSpeedBarReset);
    window.removeEventListener('scroll', this.handleWindowRelayout, true);
    window.removeEventListener('resize', this.handleWindowRelayout);
    window.removeEventListener('transitionend', this.handleWindowRelayout, true);
    window.removeEventListener('pointermove', this.handleWindowPointerMove);
    document.documentElement.removeEventListener(
      'mouseleave',
      this.handleDocumentMouseLeave,
    );
    this.video.removeEventListener('play', this.handleVideoPlay);
    this.video.removeEventListener('playing', this.handleVideoPlay);
    this.video.removeEventListener('pause', this.handleVideoPause);
    this.video.removeEventListener('ended', this.handleVideoPause);
    this.video.removeEventListener('timeupdate', this.handleTimeUpdate);
    this.video.removeEventListener('loadstart', this.handleSourceChange);
    this.video.removeEventListener('loadedmetadata', this.handleLoadedMetadata);
    this.video.removeEventListener('durationchange', this.handleTimeUpdate);
    this.video.removeEventListener('ratechange', this.handleRateChange);
    this.video.removeEventListener('enterpictureinpicture', this.handleEnterPip);
    this.video.removeEventListener('leavepictureinpicture', this.handleLeavePip);

    // Restore 1x cleanly when tearing down
    if (this.video.isConnected && Math.abs(this.video.playbackRate - 1) > 0.01) {
      try {
        this.video.playbackRate = 1;
      } catch {
        // Ignore
      }
    }

    this.host.remove();
  }
}

const CLIP_OVERFLOW_VALUES = new Set(['hidden', 'clip', 'scroll', 'auto']);

function getVisibleVideoRect(video: HTMLVideoElement): {
  raw: DOMRect;
  visible: BoxRect;
} {
  const raw = video.getBoundingClientRect();
  const empty: BoxRect = { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };

  const videoStyle = window.getComputedStyle(video);
  if (
    videoStyle.display === 'none' ||
    videoStyle.visibility === 'hidden' ||
    parseFloat(videoStyle.opacity) < 0.05
  ) {
    return { raw, visible: empty };
  }

  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 720;
  const clipRects: BoxRect[] = [
    { left: 0, top: 0, right: vw, bottom: vh, width: vw, height: vh },
  ];

  let el = video.parentElement;
  while (el && el !== document.documentElement) {
    const cs = window.getComputedStyle(el);
    if (
      cs.display === 'none' ||
      cs.visibility === 'hidden' ||
      parseFloat(cs.opacity) < 0.05
    ) {
      return { raw, visible: empty };
    }
    if (
      CLIP_OVERFLOW_VALUES.has(cs.overflow) ||
      CLIP_OVERFLOW_VALUES.has(cs.overflowX) ||
      CLIP_OVERFLOW_VALUES.has(cs.overflowY)
    ) {
      const r = el.getBoundingClientRect();
      clipRects.push({
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
      });
    }
    el = el.parentElement;
  }

  return { raw, visible: computeClippedVisibleRect(raw, clipRects) };
}

/**
 * Returns true if the video is connected, visible inside overflow-clipping ancestors,
 * and large enough for Reels/feed controls.
 */
export function isEligibleVideo(video: HTMLVideoElement): boolean {
  if (!video.isConnected) return false;
  const style = window.getComputedStyle(video);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  const { raw, visible } = getVisibleVideoRect(video);
  return (
    raw.width >= 200 &&
    raw.height >= 160 &&
    visible.width >= 120 &&
    visible.height >= 80
  );
}
