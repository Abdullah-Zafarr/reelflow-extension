import { isBridgeMessage, postGuardState } from '../utils/bridge';
import { isFloatingMessagesDrawerOpen } from '../utils/dm-drawer';
import {
  VideoPlayerController,
  isEligibleVideo,
} from '../utils/player-overlay';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  stepSpeed,
  subscribeSettings,
  type ReelFlowSettings,
  type SpeedPreset,
} from '../utils/settings';
import {
  isEditableElement,
  isOverlayAllowedRoute,
  selectNonOverlappingOverlayIds,
  shouldAllowAutoPip,
  type OverlayCandidate,
} from '../utils/visibility-rules';

export default defineContentScript({
  matches: ['https://www.instagram.com/*'],
  runAt: 'document_start',
  main() {
    let settings: ReelFlowSettings = { ...DEFAULT_SETTINGS };
    let dmDrawerOpen = false;
    let lastPathname = window.location.pathname;

    const controllers = new Map<HTMLVideoElement, VideoPlayerController>();
    let scanScheduled = false;

    const syncMainHook = () => {
      postGuardState({
        enabled: settings.enabled,
        backgroundPlay: settings.backgroundPlay,
        backgroundPlayStories: settings.backgroundPlayStories,
        dmDrawerOpen,
      });
    };

    const deduplicateOverlappingControllers = () => {
      const candidates: OverlayCandidate[] = [];
      const byId = new Map<number, VideoPlayerController>();
      let nextId = 0;

      for (const controller of controllers.values()) {
        const rect = controller.getVisibleRect();
        if (!rect) continue;
        const id = nextId++;
        byId.set(id, controller);
        candidates.push({
          id,
          rect,
          playing: !controller.video.paused && !controller.video.ended,
          currentTime: controller.video.currentTime || 0,
        });
      }

      const accepted = selectNonOverlappingOverlayIds(candidates);
      for (const [id, controller] of byId.entries()) {
        controller.setSuppressed(!accepted.has(id));
      }
    };

    const syncAllPositions = () => {
      for (const controller of controllers.values()) {
        controller.syncPosition();
      }
      deduplicateOverlappingControllers();
    };

    const handleSpeedChosen = (speed: SpeedPreset) => {
      if (settings.rememberSpeed) {
        settings = { ...settings, savedSpeed: speed };
        void saveSettings({ savedSpeed: speed });
        for (const controller of controllers.values()) {
          if (controller.getSpeed() !== speed) {
            controller.setSpeed(speed, false, false);
          }
        }
      }
    };

    const handlePositionChanged = (x: number, y: number) => {
      settings = { ...settings, controlsX: x, controlsY: y };
      void saveSettings({ controlsX: x, controlsY: y });
      for (const controller of controllers.values()) {
        controller.setPosition(x, y);
      }
    };

    const destroyAllControllers = () => {
      for (const controller of controllers.values()) {
        controller.destroy();
      }
      controllers.clear();
    };

    const findActiveController = (): VideoPlayerController | null => {
      let bestPlaying: VideoPlayerController | null = null;
      let bestVisible: VideoPlayerController | null = null;
      let maxVisibleArea = 0;

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 720;

      for (const controller of controllers.values()) {
        if (!controller.isConnected()) continue;
        const rect = controller.video.getBoundingClientRect();
        const visibleW = Math.max(
          0,
          Math.min(rect.right, vw) - Math.max(rect.left, 0),
        );
        const visibleH = Math.max(
          0,
          Math.min(rect.bottom, vh) - Math.max(rect.top, 0),
        );
        const area = visibleW * visibleH;
        if (area <= 0) continue;

        if (!controller.video.paused) {
          bestPlaying = controller;
        }
        if (area > maxVisibleArea) {
          maxVisibleArea = area;
          bestVisible = controller;
        }
      }

      return bestPlaying ?? bestVisible;
    };

    const syncMediaSessionAutoPip = () => {
      if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
        return;
      }
      try {
        const allowAutoPip =
          settings.enabled &&
          settings.autoPip &&
          isOverlayAllowedRoute(window.location.pathname) &&
          !dmDrawerOpen;

        if (allowAutoPip) {
          navigator.mediaSession.setActionHandler(
            'enterpictureinpicture' as MediaSessionAction,
            async () => {
              const active = findActiveController();
              if (!active) return;
              if (
                !shouldAllowAutoPip({
                  enabled: settings.enabled,
                  autoPip: settings.autoPip,
                  dismissedForReel: active.isPipDismissed(),
                  routeAllowed: isOverlayAllowedRoute(window.location.pathname),
                  dmDrawerOpen,
                })
              ) {
                return;
              }
              const video = active.video;
              if (video.paused || video.readyState < 2) return;
              try {
                video.removeAttribute('disablepictureinpicture');
                video.disablePictureInPicture = false;
                await video.requestPictureInPicture();
              } catch {
                // Browser may block auto-PiP before user allows the permission prompt
              }
            },
          );
        } else {
          navigator.mediaSession.setActionHandler(
            'enterpictureinpicture' as MediaSessionAction,
            null,
          );
        }
      } catch {
        // Older engines may not support enterpictureinpicture action
      }
    };

    const scanVideos = () => {
      scanScheduled = false;
      const pathname = window.location.pathname;

      // Sync floating DM drawer state and route changes
      const nextDmOpen = isFloatingMessagesDrawerOpen(document);
      if (nextDmOpen !== dmDrawerOpen || pathname !== lastPathname) {
        dmDrawerOpen = nextDmOpen;
        lastPathname = pathname;
        syncMainHook();
        syncMediaSessionAutoPip();
      }

      if (!isOverlayAllowedRoute(pathname)) {
        if (controllers.size > 0) {
          destroyAllControllers();
        }
        return;
      }

      // Prune disconnected videos and keep live portals aligned
      for (const [video, controller] of controllers.entries()) {
        if (!controller.isConnected()) {
          controller.destroy();
          controllers.delete(video);
        } else {
          controller.syncPosition();
        }
      }

      const videos = document.querySelectorAll<HTMLVideoElement>('video');
      for (const video of videos) {
        if (controllers.has(video)) continue;
        if (!isEligibleVideo(video)) continue;

        const controller = new VideoPlayerController(video, settings, {
          onSpeedChosen: handleSpeedChosen,
          onPositionChanged: handlePositionChanged,
        });
        controllers.set(video, controller);
      }

      deduplicateOverlappingControllers();
    };

    const scheduleScan = () => {
      if (scanScheduled) return;
      scanScheduled = true;
      window.requestAnimationFrame(scanVideos);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!settings.enabled) return;
      if (!isOverlayAllowedRoute(window.location.pathname)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableElement(e.target)) return;

      const active = findActiveController();
      if (!active) return;

      if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        e.stopPropagation();
        void active.togglePictureInPicture();
        return;
      }

      if (!settings.speedControl) return;

      let nextSpeed: SpeedPreset | null = null;
      if (e.key === ']') {
        nextSpeed = stepSpeed(active.getSpeed(), 1);
      } else if (e.key === '[') {
        nextSpeed = stepSpeed(active.getSpeed(), -1);
      } else if (e.key === '0' || e.key === '\\') {
        nextSpeed = 1;
      }

      if (nextSpeed !== null) {
        e.preventDefault();
        e.stopPropagation();
        active.setSpeed(nextSpeed, true, true);
      }
    };

    // Listen for main-world sync requests
    window.addEventListener('message', (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) {
        return;
      }
      if (!isBridgeMessage(event.data)) return;
      if (event.data.type === 'REQUEST_GUARD_STATE') {
        syncMainHook();
      }
    });

    // Load persisted settings and subscribe to live popup changes
    void loadSettings().then((loaded) => {
      settings = loaded;
      syncMainHook();
      syncMediaSessionAutoPip();
      for (const controller of controllers.values()) {
        controller.updateSettings(settings);
      }
      scheduleScan();
    });

    subscribeSettings((updated) => {
      settings = updated;
      syncMainHook();
      syncMediaSessionAutoPip();
      for (const controller of controllers.values()) {
        controller.updateSettings(settings);
      }
      scheduleScan();
    });

    const startObserving = () => {
      if (!document.body) return;
      // Remove orphaned overlays left over from an earlier extension instance on reload
      document
        .querySelectorAll('[data-reelflow-overlay="true"]')
        .forEach((el) => el.remove());

      const observer = new MutationObserver(scheduleScan);
      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });

      window.addEventListener('popstate', scheduleScan);
      window.addEventListener('scroll', syncAllPositions, true);
      window.addEventListener('scroll', scheduleScan, { passive: true });
      window.addEventListener('resize', scheduleScan, { passive: true });
      window.addEventListener('transitionend', scheduleScan, true);
      window.addEventListener('keydown', handleKeyDown, true);

      // Lightweight route/drawer watchdog for SPA transitions (pushState)
      window.setInterval(() => {
        const pathname = window.location.pathname;
        const nextDmOpen = isFloatingMessagesDrawerOpen(document);
        if (pathname !== lastPathname || nextDmOpen !== dmDrawerOpen) {
          scheduleScan();
        }
      }, 600);

      syncMediaSessionAutoPip();
      scheduleScan();
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', startObserving, {
        once: true,
      });
    } else {
      startObserving();
    }
  },
});
