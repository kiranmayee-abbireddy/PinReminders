package com.geofenceapp

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.location.Location
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import org.json.JSONArray

class LocationForegroundService : Service() {

    private val notifiedGeofences = mutableSetOf<String>()

    private val locationListener = object : android.location.LocationListener {
        override fun onLocationChanged(location: Location) {
            checkGeofences(location)
        }
    }

    private fun checkGeofences(currentLocation: Location) {
        try {
            val prefs = getSharedPreferences("GeofenceListData", Context.MODE_PRIVATE)
            val jsonString = prefs.getString("geofences", "[]")
            if (jsonString.isNullOrEmpty() || jsonString == "[]") return

            val array = JSONArray(jsonString)

            for (i in 0 until array.length()) {
                val geofence = array.getJSONObject(i)
                val id = geofence.getString("id")
                
                val locObj = geofence.getJSONObject("location")
                val lat = locObj.getDouble("lat")
                val lon = locObj.getDouble("lon")
                val name = locObj.getString("name")
                val radius = geofence.optDouble("radius", 1000.0)
                
                val itemsArray = geofence.getJSONArray("listItems")
                val itemsList = mutableListOf<String>()
                for (j in 0 until itemsArray.length()) {
                    val item = itemsArray.get(j)
                    if (item is String) {
                        itemsList.add(item)
                    } else if (item is org.json.JSONObject) {
                        if (!item.optBoolean("checked", false)) {
                            itemsList.add(item.optString("text"))
                        }
                    }
                }

                if (itemsList.isEmpty()) continue

                val itemsStr = itemsList.joinToString(", ")

                val results = FloatArray(1)
                Location.distanceBetween(currentLocation.latitude, currentLocation.longitude, lat, lon, results)
                val distance = results[0]

                if (distance <= radius.toFloat()) {
                    if (!notifiedGeofences.contains(id)) {
                        notifiedGeofences.add(id)
                        sendNotification(name, itemsStr, id.hashCode())
                    }
                } else {
                    // They walked out of the boundary! Reset so it fires if they walk back in.
                    notifiedGeofences.remove(id)
                }
            }
        } catch (e: Exception) {
            // Ignore parse errors safely
        }
    }

    private fun sendNotification(locationName: String, items: String, notificationId: Int) {
        val channelId = "geofence_channel_01"
        val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Geofence Alerts",
                NotificationManager.IMPORTANCE_HIGH
            )
            notificationManager.createNotificationChannel(channel)
        }

        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        val pendingIntent = PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val notification = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(android.R.drawable.ic_dialog_alert)
            .setContentTitle("Reminder: $locationName")
            .setContentText(items)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()

        notificationManager.notify(notificationId, notification)
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val channelId = "location_tracking_channel"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Background Location Tracking",
                NotificationManager.IMPORTANCE_LOW
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager?.createNotificationChannel(channel)
        }

        val notification = NotificationCompat.Builder(this, channelId)
            .setContentTitle("GeoFence Tracker")
            .setContentText("Actively monitoring geofences in the background")
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(123456, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION)
        } else {
            startForeground(123456, notification)
        }

        try {
            val locationManager = getSystemService(Context.LOCATION_SERVICE) as android.location.LocationManager
            locationManager.requestLocationUpdates(android.location.LocationManager.GPS_PROVIDER, 3000, 0f, locationListener)
        } catch (e: SecurityException) {
            // Fallback gracefully
        }

        return START_STICKY
    }

    override fun onDestroy() {
        super.onDestroy()
        try {
            val locationManager = getSystemService(Context.LOCATION_SERVICE) as android.location.LocationManager
            locationManager.removeUpdates(locationListener)
        } catch (e: Exception) {}
    }

    override fun onBind(intent: Intent?): IBinder? {
        return null
    }
}
