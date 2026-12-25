import { isDirectMessagesRoute } from './visibility-rules';

/**
 * Detects whether Instagram's floating bottom-right Messages chat drawer
 * is currently expanded on a non-/direct route.
 */
export function isFloatingMessagesDrawerOpen(doc: Document = document): boolean {
  if (isDirectMessagesRoute(doc.location?.pathname ?? '')) {
    return true;
  }

  // When the floating Messages widget is expanded into an active chat or inbox panel,
  // Instagram renders a bottom-right floating container with a message composer or
  // direct thread links inside a fixed/elevated panel.
  const messageComposers = doc.querySelectorAll<HTMLElement>(
    '[role="textbox"][aria-label*="Message" i], [aria-label*="Message..." i][contenteditable="true"]',
  );
  for (const el of messageComposers) {
    if (isVisibleInBottomRightRegion(el)) {
      return true;
    }
  }

  // Fallback: detect expanded floating Messages dialog containing inbox header or thread links
  const dialogs = doc.querySelectorAll<HTMLElement>('[role="dialog"]');
  for (const dialog of dialogs) {
    const hasDirectLinks = Boolean(
      dialog.querySelector('a[href^="/direct/"], [aria-label*="Close" i]'),
    );
    if (hasDirectLinks && isVisibleInBottomRightRegion(dialog)) {
      const text = dialog.textContent ?? '';
      if (/\bMessages\b/i.test(text) && dialog.getBoundingClientRect().height >= 260) {
        return true;
      }
    }
  }

  return false;
}

function isVisibleInBottomRightRegion(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width < 120 || rect.height < 24) return false;
  const vw = window.innerWidth || 1280;
  const vh = window.innerHeight || 720;
  // Floating Messages widget lives in the right half and lower portion of the viewport
  return rect.right >= vw * 0.55 && rect.bottom >= vh * 0.5;
}
