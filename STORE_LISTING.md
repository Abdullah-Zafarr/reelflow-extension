# Store Listing & Policy Guide — Background Play for Instagram Reels v1.0.0

Ready-to-paste copy and answers for **Chrome Web Store** and **Microsoft Edge Add-ons**.

---

## 1. Store Listing Copy

- **Name (71 / 75 chars):** `Background Play for Instagram Reels - Mini Player, Speed & Progress Bar`
- **Short description (127 / 132 chars):**
  `Keep Instagram Reels playing across tabs (DM-safe). Adds a floating Picture-in-Picture mini player, seek bar, and ±0.25x speed.`
- **Category:** `Productivity` (or `Entertainment` on Edge)
- **Language:** `English`
- **Full description:**

```text
Stop videos from pausing when you switch tabs. Background Play for Instagram Reels keeps desktop clips running smoothly and restores the missing playback controls on feed posts and Reels.

Key Features:
- DM-safe background play: Clips keep going across tabs and windows. Direct Messages (/direct/*) and open floating Messages panels are strictly excluded so you never send accidental "Seen" receipts. Stories stay excluded by default (opt-in inside the popup).
- Floating mini player (Picture-in-Picture): Pop out the active clip automatically when switching tabs, or toggle it anytime with the button or the P key. Closing the floating window keeps audio going unless you paused beforehand. Turn Auto-PiP off anytime in the popup, or press X on the window to dismiss it for that clip.
- Precision progress & seek bar: Click or drag forward and backward along the bottom edge without overlapping the mute button. Elapsed and total duration appear when your cursor approaches the bottom edge.
- Hover-to-expand speed bar: Rests cleanly as a compact pill in the top-right corner and can be dragged anywhere inside the video frame. Hover to reveal -5s, -0.25x, +0.25x, and +5s buttons. Adjust playback rate in exact 0.25x steps from 0.50x to 3.00x; reverts to 1.00x on the next clip by default (optional persistence in the popup).
- Keyboard shortcuts: [ slower, ] faster, 0 or \ reset to 1.00x, P toggle mini player.

Privacy:
- 100% local-only. Zero analytics, zero tracking, zero external servers, and zero remote code.
- Only runs on https://www.instagram.com/*.

Disclaimer:
This extension is independent and is not affiliated with, endorsed by, or connected to Instagram or Meta.
```

---

## 2. Chrome Web Store Privacy Tab Answers

- **Single purpose description:**
  `Adds desktop video playback controls (DM-safe background playback, Picture-in-Picture mini player, seek bar, and ±0.25x playback speed controls) strictly for Instagram Reels and feed videos on instagram.com.`
- **`storage` permission justification:**
  `Used exclusively to save user preferences locally (feature toggles, Auto Picture-in-Picture preference, speed preference, and saved draggable overlay position).`
- **Content script host match (`https://www.instagram.com/*`) justification:**
  `Required solely to attach the video seek bar, speed/mini-player controls, and background playback visibility guard to Instagram desktop web pages.`
- **Are you using remote code?**
  `No, I am not using remote code.`
- **Data usage disclosures:**
  Check **none** of the data collection boxes. This extension collects, stores externally, sells, or transmits zero user data.
- **Privacy Policy URL:**
  Host `PRIVACY_POLICY.md` on a public HTTPS URL (e.g., GitHub Pages or a public GitHub Gist/repo page) and paste that URL in the Privacy Policy field.

---

## 3. Required Visual Assets

- **Store Icon (`128x128` PNG):** Ready at `public/icon/128.png` (also bundled inside both zips).
- **Screenshots (`1280x800` or `640x400` PNG/JPG, 1 required, 3–5 recommended):**
  1. Reel floating in the mini player over another browser tab (highlights #1 feature).
  2. Video showing the top-right collapsed `1.00 [mini player]` badge and bottom seek bar.
  3. Speed bar expanded on hover showing `« − + »` and center `1.5×` HUD toast.
  4. Extension popup settings panel.
- **Small Promo Tile (`440x280` PNG, recommended):** Simple dark `#0E0F12` card with the extension icon, title, and one-line subtitle.

---

## 4. Upload Files

- **Chrome Web Store:** `.output/reelflow-1.0.0-chrome.zip`
- **Microsoft Edge Add-ons:** `.output/reelflow-1.0.0-edge.zip`
