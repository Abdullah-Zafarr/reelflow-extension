import type { ReelFlowSettings } from './settings';

export function isDirectMessagesRoute(pathname: string): boolean {
  const normalized = pathname.toLowerCase();
  return normalized === '/direct' || normalized.startsWith('/direct/');
}

export function isStoriesRoute(pathname: string): boolean {
  const normalized = pathname.toLowerCase();
  return normalized === '/stories' || normalized.startsWith('/stories/');
}

/**
 * Determines whether the page visibility guard should spoof visibility/blur.
 * Strictly excludes /direct/* routes and any expanded floating Messages drawer.
 */
export function shouldSpoofVisibility(
  pathname: string,
  settings: Pick<
    ReelFlowSettings,
    'enabled' | 'backgroundPlay' | 'backgroundPlayStories'
  >,
  dmDrawerOpen: boolean,
): boolean {
  if (!settings.enabled || !settings.backgroundPlay) {
    return false;
  }
  if (dmDrawerOpen || isDirectMessagesRoute(pathname)) {
    return false;
  }
  if (isStoriesRoute(pathname) && !settings.backgroundPlayStories) {
    return false;
  }
  return true;
}

/**
 * Determines whether Reels/feed seek bar and playback speed controls should attach.
 * Excludes /stories/* (native top progress bar & tap gestures) and /direct/* (DMs).
 */
export function isOverlayAllowedRoute(pathname: string): boolean {
  if (isDirectMessagesRoute(pathname) || isStoriesRoute(pathname)) {
    return false;
  }
  return true;
}

/**
 * Determines whether playback should resume after closing Picture-in-Picture
 * so closing the floating window (X) keeps background audio/video running
 * unless the user paused inside PiP beforehand.
 */
export function shouldResumeAfterPipClose(params: {
  enabled: boolean;
  backgroundPlay: boolean;
  ended: boolean;
  currentlyPaused: boolean;
  msSincePipPause: number | null;
}): boolean {
  if (!params.enabled || !params.backgroundPlay || params.ended) {
    return false;
  }
  if (!params.currentlyPaused) {
    return true;
  }
  return (
    params.msSincePipPause !== null &&
    params.msSincePipPause >= 0 &&
    params.msSincePipPause < 450
  );
}

/**
 * Determines whether automatic Picture-in-Picture is allowed for the current Reel.
 * Returns false if disabled, dismissed for this Reel, on an excluded route, or with DMs open.
 */
export function shouldAllowAutoPip(params: {
  enabled: boolean;
  autoPip: boolean;
  dismissedForReel: boolean;
  routeAllowed: boolean;
  dmDrawerOpen: boolean;
}): boolean {
  return (
    params.enabled &&
    params.autoPip &&
    !params.dismissedForReel &&
    params.routeAllowed &&
    !params.dmDrawerOpen
  );
}

export interface BoxRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

/**
 * Intersects a video's bounding box against ancestor overflow/clip boxes and the viewport
 * so off-screen carousel slides never render ghost overlays beside the visible post.
 */
export function computeClippedVisibleRect(
  videoRect: BoxRect,
  clipRects: readonly BoxRect[],
): BoxRect {
  let left = videoRect.left;
  let top = videoRect.top;
  let right = videoRect.right;
  let bottom = videoRect.bottom;

  for (const clip of clipRects) {
    left = Math.max(left, clip.left);
    top = Math.max(top, clip.top);
    right = Math.min(right, clip.right);
    bottom = Math.min(bottom, clip.bottom);
  }

  return {
    left,
    top,
    right,
    bottom,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

export interface OverlayCandidate {
  id: number;
  rect: BoxRect;
  playing: boolean;
  currentTime: number;
}

/**
 * Deduplicates overlapping video overlays on the same card so only the active
 * (playing / scrubbed / largest) video renders controls.
 */
export function selectNonOverlappingOverlayIds(
  candidates: readonly OverlayCandidate[],
): Set<number> {
  const sorted = [...candidates].sort((a, b) => {
    if (a.playing !== b.playing) return a.playing ? -1 : 1;
    const aStarted = a.currentTime > 0;
    const bStarted = b.currentTime > 0;
    if (aStarted !== bStarted) return aStarted ? -1 : 1;
    return b.rect.width * b.rect.height - a.rect.width * a.rect.height;
  });

  const accepted: OverlayCandidate[] = [];
  const acceptedIds = new Set<number>();

  for (const candidate of sorted) {
    const areaA = candidate.rect.width * candidate.rect.height;
    if (areaA <= 0) continue;

    let overlaps = false;
    for (const kept of accepted) {
      const interLeft = Math.max(candidate.rect.left, kept.rect.left);
      const interTop = Math.max(candidate.rect.top, kept.rect.top);
      const interRight = Math.min(candidate.rect.right, kept.rect.right);
      const interBottom = Math.min(candidate.rect.bottom, kept.rect.bottom);
      const interW = Math.max(0, interRight - interLeft);
      const interH = Math.max(0, interBottom - interTop);
      const interArea = interW * interH;
      const areaB = kept.rect.width * kept.rect.height;
      const minArea = Math.min(areaA, areaB);
      if (minArea > 0 && interArea >= 0.25 * minArea) {
        overlaps = true;
        break;
      }
    }

    if (!overlaps) {
      accepted.push(candidate);
      acceptedIds.add(candidate.id);
    }
  }

  return acceptedIds;
}

/**
 * Returns true if the target element accepts text input so keyboard shortcuts
 * and blur guards never interfere with typing comments, captions, or search.
 */
export function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof Element)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if ((target as HTMLElement).isContentEditable) return true;
  const role = target.getAttribute('role');
  if (role === 'textbox' || role === 'searchbox' || role === 'combobox') {
    return true;
  }
  return Boolean(
    target.closest(
      'input, textarea, [contenteditable="true"], [contenteditable=""], [role="textbox"]',
    ),
  );
}
