# PinReminders

A React Native location-based reminder application that lets you pin places on an interactive map, attach reminder items to those locations, and receive native notifications when you enter a geofenced area.

## Features

- **Interactive Map**: Displays saved pins and clusters using Leaflet and `leaflet.markercluster` inside a `react-native-webview`.
- **Location Search**: Searches for places using the OpenStreetMap Nominatim API.
- **Geofence Reminders**: Create geofenced pins with custom reminder items.
- **Background Monitoring (Android)**: Uses a native Android foreground service (`LocationForegroundService.kt`), `GeofenceModule.kt`, and `GeofenceBroadcastReceiver.java` to monitor geofence transitions in the background and trigger native notifications.
- **Offline Persistence**: Saves and loads geofence lists through `PersistentStorage.js` backed by `NativeGeofenceService.js` (`GeofenceModule`).

## Tech Stack

- **Framework**: React Native `0.84.1` (React `19.2.3`)
- **Map & UI**: `react-native-webview` (Leaflet + MarkerCluster), `react-native-svg`, `react-native-safe-area-context`
- **Location & Geofencing**: `@react-native-community/geolocation`, `react-native-geolocation-service`, `@turf/distance`, `@turf/helpers`, plus custom Android native `GeofenceModule`
- **Notifications**: `@notifee/react-native` and native Android `GeofenceBroadcastReceiver`

## Project Structure

```text
├── App.js                                  # Main application UI, map WebView, and reminder flows
├── index.js                                # React Native entry point
├── app.json                                # App configuration
├── package.json                            # Dependencies and npm scripts
├── src/
│   ├── hooks/
│   │   └── useGeofence.js                  # Geofence hook
│   └── services/
│       ├── GeofenceService.js              # JS geofence service
│       ├── NativeGeofenceService.js        # Bridge to Android native GeofenceModule
│       └── PersistentStorage.js            # Persistent geofence storage via NativeGeofenceService
└── android/app/src/main/
    ├── res/values/strings.xml              # App display name (PinReminders)
    └── java/com/geofenceapp/
        ├── GeofenceModule.kt               # Native module for geofences, storage, and foreground service
        ├── GeofencePackage.kt              # React Native package registration
        ├── LocationForegroundService.kt    # Background location foreground service
        └── GeofenceBroadcastReceiver.java  # Native geofence transition receiver
```

## Getting Started

> **Note**: Make sure you have completed the [React Native Environment Setup](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Metro

```bash
npm start
```

### 3. Run the App

#### Android

```bash
npm run android
```

#### iOS

```bash
cd ios && pod install && cd ..
npm run ios
```

## Permissions

- **Location (Fine & Coarse)** and **Background Location**: Required for tracking user position and triggering geofence reminders.
- **Notifications**: Required to alert the user when entering a saved geofence.
