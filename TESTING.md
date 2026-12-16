# GeoFence App Testing Guide

## Testing the Native Geofencing

### 1. Grant Permissions
The app should automatically request:
- ✅ Location permission (ACCESS_FINE_LOCATION)
- ✅ Background location permission (ACCESS_BACKGROUND_LOCATION)

### 2. Create a Test Geofence
1. Search for a location (e.g., "DMart Mumbai" or any nearby place)
2. Select the location from search results
3. Add list items (e.g., "Buy groceries", "Check offers")
4. Save the geofence

### 3. Test Geofence Triggers

#### Method 1: Physical Testing (Best)
- Walk or drive to within 1km radius of the saved location
- You should receive a notification: "You were in [Location]. Don't forget [Item]!"

#### Method 2: Emulator Testing
If using Android Studio emulator:
1. Open Extended Controls (⋮ button)
2. Go to Location tab
3. Set coordinates near your saved geofence
4. Click "Send" to simulate location change

#### Method 3: Mock Location Testing
1. Enable mock location in developer settings
2. Use a fake GPS app to set your location near the geofence
3. App should trigger notifications

### 4. Verify Background Notifications
- Close the app completely
- Move to the geofenced area
- You should still receive notifications even when app is closed

### 5. Check Notification Content
Notifications should show:
- Title: "Location Reminder"
- Body: "You were in [Location Name]. Don't forget [List Item]!"

### 6. Debugging
If notifications don't work:
1. Check if Google Play Services is installed
2. Verify location permissions are granted
3. Check notification settings on your device
4. Look at Android Logcat for geofence events

### 7. Multiple Geofences
You can create multiple geofences:
- Each list item creates a separate geofence
- All geofences work independently
- Notifications are sent for each triggered geofence

## Key Features Implemented

✅ **Native Android Geofencing** - Uses Google Play Services Geofencing API
✅ **Background Notifications** - Works even when app is closed
✅ **1km Radius** - Automatically triggers when entering 1000m radius
✅ **Multiple List Items** - Each item gets its own notification
✅ **Location Search** - Uses OpenStreetMap Nominatim API
✅ **Smart Filtering** - Identifies villages/areas vs common places
✅ **Persistent Storage** - Geofences are saved locally

## Technical Implementation

- **GeofenceModule.java** - Native module for geofence management
- **GeofenceBroadcastReceiver.java** - Handles geofence triggers and notifications
- **NativeGeofenceService.js** - React Native bridge to native module
- **App.js** - Main UI and logic

The app now uses proper native geofencing that works reliably in background!
