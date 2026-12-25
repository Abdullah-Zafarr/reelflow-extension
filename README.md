# ReelFlow — Background Play for Instagram Reels

Chrome and Edge browser extension for Instagram desktop Reels and feed videos: keep videos playing across tabs, pop out a floating mini player, jump anywhere with a clickable progress bar and video length viewer, skip forward or backward 5 seconds, and adjust playback speed.

## Features

- **Background play across tabs:** Keeps Instagram Reels and feed videos playing when you switch tabs or windows. Includes an optional toggle in the popup for Stories, and excludes Direct Messages (`/direct/*`) and open Messages panels.
- **Floating mini player:** Automatically pops the active video into a floating Picture-in-Picture window when you switch tabs, or toggle it anytime with the toolbar button or `P`. Closing the floating window keeps audio playing unless you paused first, and prevents auto pop-out for that Reel. Turn Auto Picture-in-Picture off anytime in the popup.
- **Clickable progress bar & video length viewer:** Click or drag anywhere along the bottom edge of a video to jump to that timestamp. Hover near the bottom edge to see elapsed time and total video length (for example, `0:12 / 0:45`).
- **Skip forward & backward (5s):** Jump ahead or rewind 5 seconds with the `«` and `»` buttons on the hover toolbar, accompanied by a brief on-screen `+5s` or `-5s` indicator.
- **Playback speed controls (0.5x–3x):** Rests as a compact speed badge and expands on hover for `-0.25x` and `+0.25x` steps. Click the readout to reset to `1.00x`, pick quick presets in the popup, or turn on the option to keep your chosen speed across Reels.
- **Draggable on-video controls:** Drag the speed and mini-player toolbar anywhere inside the video frame. Its position saves automatically.
- **Individual popup toggles:** Enable or disable the extension, background play, Stories playback, Auto Picture-in-Picture, progress bar, speed controls, and speed persistence independently.
- **Local-only privacy:** Runs on `https://www.instagram.com/*` with zero analytics, tracking, or external servers.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `[` | Decrease speed by `0.25x` |
| `]` | Increase speed by `0.25x` |
| `0` or `\` | Reset speed to `1.00x` |
| `P` | Toggle floating mini player |

Shortcuts ignore active text fields so typing comments, captions, or search queries works normally.

## Development & Build

Requires Node.js and npm.

```bash
npm install
npm run dev          # Start WXT dev build for Chrome
npm run dev:edge     # Start WXT dev build for Edge
npm run build        # Build production bundle (.output/chrome-mv3)
npm run build:edge   # Build production bundle (.output/edge-mv3)
npm run zip          # Package Chrome Web Store zip
npm run zip:edge     # Package Edge Add-ons zip
npm run typecheck    # Run TypeScript type checks
npm test             # Run Vitest unit tests
```

### Load Unpacked Extension

- **Chrome:** Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `.output/chrome-mv3`.
- **Edge:** Open `edge://extensions`, enable **Developer mode**, click **Load unpacked**, and select `.output/edge-mv3`.

## Privacy & Disclaimer

See [PRIVACY_POLICY.md](./PRIVACY_POLICY.md) for full details. Preferences are stored locally with `chrome.storage` and never leave your browser profile.

This extension is independent and is not affiliated with, endorsed by, or connected to Instagram or Meta.
