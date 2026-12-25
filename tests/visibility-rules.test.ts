import { describe, expect, it } from 'vitest';
import {
  computeClippedVisibleRect,
  isDirectMessagesRoute,
  isOverlayAllowedRoute,
  isStoriesRoute,
  selectNonOverlappingOverlayIds,
  shouldAllowAutoPip,
  shouldResumeAfterPipClose,
  shouldSpoofVisibility,
} from '../utils/visibility-rules';

describe('visibility-rules', () => {
  const baseSettings = {
    enabled: true,
    backgroundPlay: true,
    backgroundPlayStories: false,
  };

  it('detects direct message routes accurately', () => {
    expect(isDirectMessagesRoute('/direct')).toBe(true);
    expect(isDirectMessagesRoute('/direct/inbox/')).toBe(true);
    expect(isDirectMessagesRoute('/direct/t/123456/')).toBe(true);
    expect(isDirectMessagesRoute('/reels/abc/')).toBe(false);
    expect(isDirectMessagesRoute('/')).toBe(false);
  });

  it('detects story routes accurately', () => {
    expect(isStoriesRoute('/stories')).toBe(true);
    expect(isStoriesRoute('/stories/username/987654/')).toBe(true);
    expect(isStoriesRoute('/reels/stories/')).toBe(false);
  });

  it('enables background visibility spoofing on Reels, feed, and posts', () => {
    expect(shouldSpoofVisibility('/reels/xyz/', baseSettings, false)).toBe(true);
    expect(shouldSpoofVisibility('/reel/xyz/', baseSettings, false)).toBe(true);
    expect(shouldSpoofVisibility('/', baseSettings, false)).toBe(true);
    expect(shouldSpoofVisibility('/p/abc123/', baseSettings, false)).toBe(true);
  });

  it('strictly disables spoofing on /direct/* routes and when floating DM drawer is open', () => {
    expect(shouldSpoofVisibility('/direct/inbox/', baseSettings, false)).toBe(false);
    expect(shouldSpoofVisibility('/direct/t/555/', baseSettings, false)).toBe(false);
    expect(shouldSpoofVisibility('/reels/xyz/', baseSettings, true)).toBe(false);
    expect(shouldSpoofVisibility('/', baseSettings, true)).toBe(false);
  });

  it('respects Stories opt-in toggle', () => {
    expect(shouldSpoofVisibility('/stories/alice/1/', baseSettings, false)).toBe(false);
    expect(
      shouldSpoofVisibility(
        '/stories/alice/1/',
        { ...baseSettings, backgroundPlayStories: true },
        false,
      ),
    ).toBe(true);
    // Floating DM drawer still overrides even if Stories toggle is enabled
    expect(
      shouldSpoofVisibility(
        '/stories/alice/1/',
        { ...baseSettings, backgroundPlayStories: true },
        true,
      ),
    ).toBe(false);
  });

  it('disables spoofing when master switch or backgroundPlay switch is OFF', () => {
    expect(
      shouldSpoofVisibility('/reels/xyz/', { ...baseSettings, enabled: false }, false),
    ).toBe(false);
    expect(
      shouldSpoofVisibility(
        '/reels/xyz/',
        { ...baseSettings, backgroundPlay: false },
        false,
      ),
    ).toBe(false);
  });

  it('excludes /stories/* and /direct/* from Reels seek bar and speed overlays', () => {
    expect(isOverlayAllowedRoute('/reels/xyz/')).toBe(true);
    expect(isOverlayAllowedRoute('/reel/xyz/')).toBe(true);
    expect(isOverlayAllowedRoute('/p/abc/')).toBe(true);
    expect(isOverlayAllowedRoute('/')).toBe(true);
    expect(isOverlayAllowedRoute('/stories/bob/123/')).toBe(false);
    expect(isOverlayAllowedRoute('/direct/t/123/')).toBe(false);
  });

  it('resumes playback when PiP closes via X but respects earlier manual pause', () => {
    expect(
      shouldResumeAfterPipClose({
        enabled: true,
        backgroundPlay: true,
        ended: false,
        currentlyPaused: true,
        msSincePipPause: 50,
      }),
    ).toBe(true);

    expect(
      shouldResumeAfterPipClose({
        enabled: true,
        backgroundPlay: true,
        ended: false,
        currentlyPaused: false,
        msSincePipPause: null,
      }),
    ).toBe(true);

    expect(
      shouldResumeAfterPipClose({
        enabled: true,
        backgroundPlay: true,
        ended: false,
        currentlyPaused: true,
        msSincePipPause: 2000,
      }),
    ).toBe(false);

    expect(
      shouldResumeAfterPipClose({
        enabled: true,
        backgroundPlay: false,
        ended: false,
        currentlyPaused: false,
        msSincePipPause: 50,
      }),
    ).toBe(false);

    expect(
      shouldResumeAfterPipClose({
        enabled: false,
        backgroundPlay: true,
        ended: false,
        currentlyPaused: false,
        msSincePipPause: 50,
      }),
    ).toBe(false);

    expect(
      shouldResumeAfterPipClose({
        enabled: true,
        backgroundPlay: true,
        ended: true,
        currentlyPaused: false,
        msSincePipPause: 50,
      }),
    ).toBe(false);
  });

  it('clips off-screen carousel slides and partially hidden videos accurately', () => {
    const carouselViewport = {
      left: 100,
      top: 50,
      right: 500,
      bottom: 650,
      width: 400,
      height: 600,
    };

    // Slide 1 fully inside carousel frame
    const slide1 = {
      left: 100,
      top: 50,
      right: 500,
      bottom: 650,
      width: 400,
      height: 600,
    };
    expect(computeClippedVisibleRect(slide1, [carouselViewport])).toEqual(slide1);

    // Slide 2 sitting horizontally to the right outside overflow:hidden carousel frame
    const slide2 = {
      left: 500,
      top: 50,
      right: 900,
      bottom: 650,
      width: 400,
      height: 600,
    };
    const slide2Visible = computeClippedVisibleRect(slide2, [carouselViewport]);
    expect(slide2Visible.width).toBe(0);

    // Partially clipped slide during transition
    const sliding = {
      left: 350,
      top: 50,
      right: 750,
      bottom: 650,
      width: 400,
      height: 600,
    };
    const slidingVisible = computeClippedVisibleRect(sliding, [carouselViewport]);
    expect(slidingVisible).toEqual({
      left: 350,
      top: 50,
      right: 500,
      bottom: 650,
      width: 150,
      height: 600,
    });
  });

  it('blocks auto-PiP when disabled, dismissed for Reel, on excluded route, or with DMs open', () => {
    const base = {
      enabled: true,
      autoPip: true,
      dismissedForReel: false,
      routeAllowed: true,
      dmDrawerOpen: false,
    };

    expect(shouldAllowAutoPip(base)).toBe(true);
    expect(shouldAllowAutoPip({ ...base, enabled: false })).toBe(false);
    expect(shouldAllowAutoPip({ ...base, autoPip: false })).toBe(false);
    expect(shouldAllowAutoPip({ ...base, dismissedForReel: true })).toBe(false);
    expect(shouldAllowAutoPip({ ...base, routeAllowed: false })).toBe(false);
    expect(shouldAllowAutoPip({ ...base, dmDrawerOpen: true })).toBe(false);
  });

  it('deduplicates overlapping video overlays while keeping distinct feed posts', () => {
    const active = {
      id: 1,
      rect: { left: 100, top: 80, right: 550, bottom: 680, width: 450, height: 600 },
      playing: true,
      currentTime: 4.2,
    };
    const duplicate = {
      id: 2,
      rect: { left: 100, top: 130, right: 550, bottom: 730, width: 450, height: 600 },
      playing: false,
      currentTime: 0,
    };
    const otherPost = {
      id: 3,
      rect: { left: 100, top: 820, right: 550, bottom: 1420, width: 450, height: 600 },
      playing: false,
      currentTime: 0,
    };

    const keep = selectNonOverlappingOverlayIds([duplicate, active, otherPost]);
    expect(keep.has(1)).toBe(true);
    expect(keep.has(2)).toBe(false);
    expect(keep.has(3)).toBe(true);
  });
});
