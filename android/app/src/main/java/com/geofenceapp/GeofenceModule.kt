package com.geofenceapp

import android.Manifest
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.util.Log
import androidx.core.app.ActivityCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.google.android.gms.location.Geofence
import com.google.android.gms.location.GeofencingClient
import com.google.android.gms.location.GeofencingRequest
import com.google.android.gms.location.LocationServices

class GeofenceModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private val geofencingClient: GeofencingClient = LocationServices.getGeofencingClient(reactContext)
    private val TAG = "GeofenceModule"

    override fun getName(): String {
        return "GeofenceModule"
    }

    private val geofencePendingIntent: PendingIntent by lazy {
        val intent = Intent(reactApplicationContext, GeofenceBroadcastReceiver::class.java)
        // We use FLAG_UPDATE_CURRENT so that we get the same pending intent back when calling addGeofences() and removeGeofences().
        PendingIntent.getBroadcast(
            reactApplicationContext,
            0,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
        )
    }

    @ReactMethod
    fun addGeofence(id: String, latitude: Double, longitude: Double, radius: Float, locationName: String, listItem: String, promise: Promise) {
        if (ActivityCompat.checkSelfPermission(reactApplicationContext, Manifest.permission.ACCESS_BACKGROUND_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            // Need to return error, but for robustness we attempt to check coarse/fine first.
            // Foreground geolocation could trigger it too, but we need location permission.
        }

        // Save location details to SharedPreferences safely to bypass geofence ID limits
        val prefs = reactApplicationContext.getSharedPreferences("GeofenceData", android.content.Context.MODE_PRIVATE)
        prefs.edit()
             .putString(id + "_location", locationName)
             .putString(id + "_item", listItem)
             .apply()

        val geofence = Geofence.Builder()
            .setRequestId(id)
            .setCircularRegion(latitude, longitude, radius)
            .setExpirationDuration(Geofence.NEVER_EXPIRE)
            .setTransitionTypes(Geofence.GEOFENCE_TRANSITION_ENTER)
            .build()
            
        val geofencingRequest = GeofencingRequest.Builder()
            .setInitialTrigger(GeofencingRequest.INITIAL_TRIGGER_ENTER)
            .addGeofence(geofence)
            .build()

        try {
            geofencingClient.addGeofences(geofencingRequest, geofencePendingIntent)?.run {
                addOnSuccessListener {
                    Log.d(TAG, "Geofence added: $id")
                    promise.resolve("Geofence added successfully")
                }
                addOnFailureListener {
                    Log.e(TAG, "Failed to add geofence: $id", it)
                    prefs.edit().remove(id + "_location").remove(id + "_item").apply()
                    promise.reject("Error", "Failed to add geofence")
                }
            }
        } catch (e: SecurityException) {
            Log.e(TAG, "SecurityException: Missing permissions", e)
            promise.reject("Permission Error", "Missing permissions for Geofence")
        }
    }

    @ReactMethod
    fun removeGeofence(id: String, promise: Promise) {
        val prefs = reactApplicationContext.getSharedPreferences("GeofenceData", android.content.Context.MODE_PRIVATE)
        prefs.edit().remove(id + "_location").remove(id + "_item").apply()

        geofencingClient.removeGeofences(listOf(id))?.run {
            addOnSuccessListener {
                Log.d(TAG, "Geofence removed: $id")
                promise.resolve("Geofence removed successfully")
            }
            addOnFailureListener {
                Log.e(TAG, "Failed to remove geofence: $id", it)
                promise.reject("Error", "Failed to remove geofence")
            }
        }
    }

    @ReactMethod
    fun saveGeofencesList(jsonString: String, promise: Promise) {
        val prefs = reactApplicationContext.getSharedPreferences("GeofenceListData", android.content.Context.MODE_PRIVATE)
        prefs.edit().putString("geofences", jsonString).apply()
        promise.resolve("saved")
    }

    @ReactMethod
    fun getGeofencesList(promise: Promise) {
        val prefs = reactApplicationContext.getSharedPreferences("GeofenceListData", android.content.Context.MODE_PRIVATE)
        val jsonString = prefs.getString("geofences", "[]")
        promise.resolve(jsonString)
    }

    @ReactMethod
    fun startForegroundService(promise: Promise) {
        try {
            val intent = Intent(reactApplicationContext, LocationForegroundService::class.java)
            androidx.core.content.ContextCompat.startForegroundService(reactApplicationContext, intent)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("Error", e.message)
        }
    }
}
