<div align="center">

<img src="icons/icon128.png" alt="X Cleaner" width="96" />

# X Cleaner

**Clean up your tweets, replies, and reposts on X — right from your browser**

[![Manifest](https://img.shields.io/badge/Manifest-V3-2ea44f?style=for-the-badge)](./manifest.json)
[![Platform](https://img.shields.io/badge/Platform-Chrome%20%7C%20Edge%20%7C%20Brave%20%7C%20Firefox-1d9bf0?style=for-the-badge)](#-installation)
[![UI](https://img.shields.io/badge/UI-English-f97316?style=for-the-badge)](#)
[![License](https://img.shields.io/badge/License-MIT-8b5cf6?style=for-the-badge)](./LICENSE)

<br/>

<img src="icons/social-preview.png" alt="X Cleaner preview" width="720" />

<br/>

<sub>A lightweight browser extension for bulk-cleaning your own posts on <a href="https://x.com">x.com</a> — simple, transparent, and under your control.</sub>

<br/>

**English** | [فارسی](./README.fa.md)

</div>

---

## Overview

**X Cleaner** is a lightweight, open-source browser extension that helps you tidy up your X (formerly Twitter) account. It works directly in your browser through X's own web interface — no paid API, no third-party servers, and no access to your credentials beyond your existing logged-in session.

> Useful when you want to delete old tweets/replies, undo reposts, or prepare your account for a fresh start.

## Features

- **Delete tweets & replies** — Automatically removes posts that belong to your account.
- **Undo reposts** — Reverts reposts one by one.
- **Automatic username detection** — If you leave the username field empty, it detects it from your profile.
- **Configurable delay** — Set the delay between actions (500–5000 ms) to reduce the chance of rate limits.
- **Live stats** — Shows deleted, undone reposts, and failed counts in real time.
- **Progress & status indicators** — See what the extension is doing at a glance.
- **Stop anytime** — Halt the process immediately from the popup.
- **Error/rate-limit handling** — Applies gradual backoff on repeated failures and reloads when needed.
- **Clean Material-inspired UI** — Supports light/dark mode based on system preference.
- **Persistent state** — Settings and counters are stored in browser `storage`.

## Browser Support

Built with **Manifest V3** for Chromium-based browsers and Firefox:

| Browser | Status | Install method |
|---|---:|---|
| Google Chrome | ✅ Supported | Manual (Developer mode) |
| Microsoft Edge | ✅ Supported | Manual (Developer mode) |
| Brave | ✅ Supported | Manual (Developer mode) |
| Opera / Vivaldi / Arc | ✅ Usually compatible | Manual (Developer mode) |
| Mozilla Firefox | ✅ Supported (MV3) | Temporary load via `about:debugging` |

> Note: X Cleaner depends on X's current DOM structure. If X changes its UI, the extension may need an update.

## Installation

### Chrome / Edge / Brave (Chromium)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/MortalSyndrome/x-cleaner.git
   ```
2. Open the extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
3. Enable **Developer mode**.
4. Click **Load unpacked**.
5. Select the project folder (`x-cleaner`).

### Firefox

1. Clone/download the repository.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...**.
4. Select the `manifest.json` file inside the project folder.

> For a permanent Firefox install, the add-on must be signed via AMO.

## Usage

1. Log in to your account on [x.com](https://x.com).
2. Click the **X Cleaner** icon in your browser toolbar.
3. Choose what to clean:
   - Tweets & replies
   - Reposts
4. (Optional) Enter your username without `@`.
5. Adjust the **delay between deletions**.
6. Click **Start cleaning** and confirm.
7. Use **Stop** at any time if you need to pause.

The extension automatically navigates to `/<username>/with_replies` and processes matching items.

## Settings & Behavior

| Option | Description | Default |
|---|---|---:|
| Delete tweets & replies | Deletes posts owned by your account | On |
| Undo reposts | Undoes your reposts | On |
| Username | Auto-detected when left empty | Empty |
| Delay between actions | Time between actions (ms) | `1200` |

**Safety/stability behavior:**
- If no matching posts are visible, it scrolls to load older posts.
- On repeated failures, it applies an increasing backoff to reduce rate-limit risk.
- After several failed backoff cycles, it stops and shows a guidance message.

## Privacy & Permissions

This extension is designed to work only on `x.com` and `twitter.com`.

| Permission | Why it's needed |
|---|---|
| `storage` | Save settings and operation state |
| `scripting` | Inject the content script into the active tab when started |
| `activeTab` | Interact with the active tab |
| `host_permissions` | Run on X/Twitter domains |

- No external servers, analytics, or tracking.
- Deletions/undo actions are performed using your existing X session in the browser.

## Important Notes

- **Deleting posts on X is permanent.** Back up your data first if needed (`Settings > Your account > Download an archive of your data`).
- Aggressive/fast usage may trigger temporary X rate limits; use a higher delay if needed.
- You are responsible for how you use this tool on your own account.

## Project Structure

```text
x-cleaner/
├── manifest.json      # Extension config (MV3)
├── popup.html         # Popup UI
├── popup.css          # Popup styles
├── popup.js           # Popup logic / state control
├── content.js         # Runs on X (delete/undo repost)
└── icons/             # Extension icons
```

## Contributing

Issues and pull requests are welcome.

1. Fork the repo
2. Create a branch
3. Make and test your changes
4. Open a pull request

## License

This project is licensed under the [MIT License](./LICENSE).

---

<div align="center">
  Built for a cleaner timeline 🧹
</div>
