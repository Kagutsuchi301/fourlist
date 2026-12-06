# Aria Music

A minimal, elegant cross-platform music player built with Expo (React Native) and TypeScript. Designed for Android and iOS.

## Features

- **Library playback**: Browse audio files from your device media library (with permission) and play tracks.
- **Now playing & lyrics animation**: Full player screen with progress/seek control and synced lyrics view. Lyrics can be loaded automatically from a sidecar `.lrc` file (`file://`, same name as the audio file) or picked manually per track and saved for later.
- **Playback controls**: Shuffle and repeat modes (off, repeat all, repeat one), with queue/position state saved locally so you can continue later.
- **Playlists**: Create playlists in-app, import playlists from `.m3u`/`.m3u8` files, open playlist details, play all or from a track, add songs from your library, remove tracks, and reorder tracks.
- **App language**: Switch between English and Indonesian in Settings.
- **Listening stats**: View your most played tracks over the last 7 days, 30 days, or 1 year (tracked locally on device when playback passes the listening threshold).
- **Custom theme background**: Choose a photo from your library as the app background and toggle blur on or off.

## Design direction

- Base style: dark, minimal, and elegant (calm layout, restrained accent, purposeful motion for lyrics/playback).
- Energy/Rhythm/Motion: 1 / 2 / 2.

## Project structure

- `app/` – Expo Router screens (tabs: Library, Playlists, Stats, Settings, and Player modal)
- `components/` – shared UI components (player, backgrounds)
- `contexts/` – app settings and playback state
- `lib/` – utilities (LRC parsing, stats, playlist parsing/import, storage)
- `i18n/` – translations and locale setup
- `types/` – shared TypeScript types

## Requirements

- Node.js and npm
- Expo tooling (`npx expo`)
- For device builds/runs: Android Studio/SDK (Android) and macOS with Xcode (iOS)
- For iOS simulator/device builds and App Store publishing, a Mac with Xcode (and Apple Developer account as needed) is required

## Getting started

```bash
npm install
npx expo start
```

Then open on:

- Android emulator/device: `npm run android` (requires Android setup)
- iOS simulator/device: `npm run ios` (requires macOS + Xcode)
- Expo Go: scan the QR code where supported (some native features may require a development build)

## Notes & limitations

- Device media access, audio playback behavior, and background file paths depend on platform permissions and runtime environment. Grant the requested permissions on first use.
- Synced lyrics support sidecar `.lrc` files for local `file://` audio tracks and manual `.lrc` selection per track (saved locally). Embedded lyrics metadata and remote lyric sources are not implemented.
- M3U import stores the paths/URIs found in the file; relative paths may need adjustment depending on where the playlist and audio files live on the device.
- Listening statistics, playlists, settings, lyrics associations, and last playback state are stored locally on device (AsyncStorage).
- This project provides source code and app structure. For personal Android use without a Mac, you can build an APK with EAS Build (cloud). iOS builds still require macOS/Xcode; on iPhone you may be able to try parts of the app via Expo Go depending on feature compatibility.
