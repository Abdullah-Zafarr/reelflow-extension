# Privacy Policy — Background Play for Instagram Reels

**Last updated:** December 25, 2026

Background Play for Instagram Reels is a local-only browser extension that keeps videos playing across tabs and adds desktop playback controls on `https://www.instagram.com`.

## Data Collection
This extension collects **no personal data**, browsing history, usage analytics, or Instagram account information. Zero data is transmitted to any developer server or third party.

## Local Storage
This extension uses the browser's built-in `chrome.storage` API solely to store your preferences locally:
- Feature toggles (master enable/disable, background play, Stories background play, Auto Picture-in-Picture, seek bar, playback speed controls)
- Playback speed preference (`savedSpeed` and `rememberSpeed`)
- Saved overlay position (`controlsX` and `controlsY`)

These settings stay inside your browser profile (or your browser's own signed-in sync storage) and are never read or collected by the developer.

## Permissions and Scope
- `storage`: Saves your local extension preferences listed above.
- Content script match `https://www.instagram.com/*`: Injects playback controls and visibility guards strictly on Instagram desktop web pages. Direct Message routes (`/direct/*`) and expanded floating Messages drawers are excluded from background visibility handling.

## Disclaimer
Background Play for Instagram Reels is an independent extension and is not affiliated with, endorsed by, or connected to Instagram or Meta.

## Contact
Questions or support requests: `abdullahzafar.codes@gmail.com`
