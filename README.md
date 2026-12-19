# Pomodoro Focus

A desktop Pomodoro timer built with React + Vite + Tailwind CSS and packaged with Electron. It runs as a real window on your computer — no browser tab required.

## Features

- **Accurate timer** based on end timestamps, so it stays correct when the window loses focus or the app is restarted.
- **Flexible intervals** for focus, short breaks, and long breaks, with a configurable long-break interval and saved presets.
- **Focus mode** for a distraction-free fullscreen timer (`F` to toggle, `Esc` to exit).
- **System tray**: closing the window hides it to the tray; the tray menu can start, pause, reset, skip, toggle focus mode, or quit.
- **Global hotkeys** that work even when another app is active: `Ctrl+Alt+P` start/pause, `Ctrl+Alt+R` reset, `Ctrl+Alt+S` skip, `Ctrl+Alt+F` focus mode.
- **Ambient audio**: rain, café murmur, or white noise during focus sessions, with volume control.
- **Daily goal** progress and a 12-week activity heatmap.
- **Tasks** with estimated pomodoros, progress tracking, and an active-task indicator.
- **History and backup**: review completed sessions and export/import all data as JSON.
- **Native desktop notifications**, a completion chime, and Windows taskbar progress.
- **Light, dark, and system themes.**

## Requirements

- Node.js 20 or newer
- Windows 10/11 (the build script targets Windows x64)

## Run it

```bash
npm install
npm run electron:dev
```

This starts the Vite dev server and opens the Electron window. Both stop together when you close the window.

Browser-only development also works:

```bash
npm run dev
```

## Build a Windows installer

```bash
npm run dist
```

The installer is written to `release/` (for example `Pomodoro Focus Setup 1.0.0.exe`), and an unpacked folder is placed there too.

## Project structure

```
electron/main.cjs        Window, tray, global hotkeys, notifications, taskbar progress
electron/preload.cjs     Safe bridge between the window and app logic
src/App.jsx              Layout, shortcuts, focus mode, tray command handling
src/components/          Timer, tasks, settings, stats, history, focus mode UI
src/hooks/usePomodoro.js Timer state, session transitions, persistence
src/lib/                 Dates, heatmap, formatting, audio, notifications, storage
```
