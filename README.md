# PIP Notes

A small floating notes window for the desktop that stays on top of other apps. Built with Electron and plain JavaScript.

## Features
- Multiple notes with tabs, colours and search
- Bullet points and clickable checklists
- Reminders (while the app is running)
- Light/dark theme, adjustable text size and transparency
- Collapse, hide to tray, and remembered window position
- Delete with undo
- Draw a circle with the mouse or touchpad to hide the window

## Run it
Requires [Node.js](https://nodejs.org).

```
npm install
npm start
```

## Build the Windows installer
```
npm run dist
```
The installer is created in `dist/`.

## Shortcuts
| Keys (Cmd on Mac) | Action |
|---|---|
| Ctrl+Shift+N | Show or hide the window |
| Ctrl+T | New note |
| Ctrl+B | Bullet point |
| Ctrl+L | Checklist |
| Ctrl+F | Search |

## Project structure
| File | Purpose |
|---|---|
| `main.js` | Window, tray, shortcuts, reminders pop-up and circle gesture |
| `preload.js` | Safe bridge between the window and `main.js` |
| `index.html` | Interface, notes logic and reminder timing |

## How data is stored
Notes are saved locally on your computer in the app's storage, without encryption. The app does not sync or upload them.
