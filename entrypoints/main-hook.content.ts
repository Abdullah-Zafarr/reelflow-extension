import {
  BRIDGE_CHANNEL,
  isBridgeMessage,
  requestGuardState,
  type GuardStatePayload,
} from '../utils/bridge';
import { shouldSpoofVisibility } from '../utils/visibility-rules';

export default defineContentScript({
  matches: ['https://www.instagram.com/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const win = window as Window & { __reelflowMainHookInstalled?: boolean };
    if (win.__reelflowMainHookInstalled) return;
    win.__reelflowMainHookInstalled = true;

    let guardState: GuardStatePayload = {
      enabled: true,
      backgroundPlay: true,
      backgroundPlayStories: false,
      dmDrawerOpen: false,
    };

    const isSpoofingActive = (): boolean =>
      shouldSpoofVisibility(
        window.location.pathname,
        guardState,
        guardState.dmDrawerOpen,
      );

    // Preserve native descriptors so disabling or entering /direct/* restores true browser state
    const origHidden = Object.getOwnPropertyDescriptor(
      Document.prototype,
      'hidden',
    );
    const origVisibilityState = Object.getOwnPropertyDescriptor(
      Document.prototype,
      'visibilityState',
    );
    const origWebkitHidden = Object.getOwnPropertyDescriptor(
      Document.prototype,
      'webkitHidden',
    );
    const origWebkitVisibilityState = Object.getOwnPropertyDescriptor(
      Document.prototype,
      'webkitVisibilityState',
    );
    const origHasFocus = Document.prototype.hasFocus;

    try {
      Object.defineProperty(document, 'hidden', {
        configurable: true,
        get() {
          if (isSpoofingActive()) return false;
          return origHidden?.get ? origHidden.get.call(this) : false;
        },
      });

      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get() {
          if (isSpoofingActive()) return 'visible';
          return origVisibilityState?.get
            ? origVisibilityState.get.call(this)
            : 'visible';
        },
      });

      if (origWebkitHidden || 'webkitHidden' in document) {
        Object.defineProperty(document, 'webkitHidden', {
          configurable: true,
          get() {
            if (isSpoofingActive()) return false;
            return origWebkitHidden?.get
              ? origWebkitHidden.get.call(this)
              : false;
          },
        });
      }

      if (origWebkitVisibilityState || 'webkitVisibilityState' in document) {
        Object.defineProperty(document, 'webkitVisibilityState', {
          configurable: true,
          get() {
            if (isSpoofingActive()) return 'visible';
            return origWebkitVisibilityState?.get
              ? origWebkitVisibilityState.get.call(this)
              : 'visible';
          },
        });
      }

      Document.prototype.hasFocus = function patchedHasFocus(): boolean {
        if (isSpoofingActive()) return true;
        return origHasFocus.call(this);
      };
    } catch {
      // Fail safely if host environment locks document descriptors
    }

    const blockVisibilityEvent = (event: Event) => {
      if (!isSpoofingActive()) return;
      event.stopImmediatePropagation();
    };

    const blockWindowBlur = (event: Event) => {
      if (!isSpoofingActive()) return;
      // Only suppress window/document focus loss; never interfere with form inputs or comment boxes
      if (event.target === window || event.target === document) {
        event.stopImmediatePropagation();
      }
    };

    for (const type of ['visibilitychange', 'webkitvisibilitychange', 'pagehide']) {
      window.addEventListener(type, blockVisibilityEvent, true);
      document.addEventListener(type, blockVisibilityEvent, true);
    }
    window.addEventListener('blur', blockWindowBlur, true);
    document.addEventListener('blur', blockWindowBlur, true);

    window.addEventListener('message', (event: MessageEvent) => {
      if (event.source !== window) return;
      if (event.origin !== window.location.origin) return;
      if (!isBridgeMessage(event.data)) return;
      if (event.data.type === 'SYNC_GUARD_STATE') {
        guardState = event.data.payload;
      }
    });

    // Request latest persisted state from isolated content script once ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => requestGuardState(), {
        once: true,
      });
    } else {
      requestGuardState();
    }

    // Export channel reference check to keep bundle side-effect clean
    void BRIDGE_CHANNEL;
  },
});
