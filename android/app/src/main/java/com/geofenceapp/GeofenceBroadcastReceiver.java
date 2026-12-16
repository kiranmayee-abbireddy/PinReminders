package com.geofenceapp;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import com.google.android.gms.location.Geofence;
import com.google.android.gms.location.GeofencingEvent;

import java.util.List;

public class GeofenceBroadcastReceiver extends BroadcastReceiver {

    private static final String TAG = "GeofenceReceiver";
    private static final String CHANNEL_ID = "geofence_channel";

    @Override
    public void onReceive(Context context, Intent intent) {
        Log.d(TAG, "Geofence broadcast received");
        
        GeofencingEvent geofencingEvent = GeofencingEvent.fromIntent(intent);
        if (geofencingEvent == null) {
            Log.e(TAG, "GeofencingEvent is null");
            return;
        }

        if (geofencingEvent.hasError()) {
            Log.e(TAG, "Geofencing error: " + geofencingEvent.getErrorCode());
            return;
        }

        // Get the transition type.
        int geofenceTransition = geofencingEvent.getGeofenceTransition();

        // Test that the reported transition was of interest.
        if (geofenceTransition == Geofence.GEOFENCE_TRANSITION_ENTER ||
                geofenceTransition == Geofence.GEOFENCE_TRANSITION_EXIT) {

            // Get the geofences that were triggered. A single event can trigger
            // multiple geofences.
            List<Geofence> triggeringGeofences = geofencingEvent.getTriggeringGeofences();

            if (triggeringGeofences != null) {
                for (Geofence geofence : triggeringGeofences) {
                    String geofenceId = geofence.getRequestId();
                    Log.d(TAG, "Geofence triggered: " + geofenceId);
                    
                    // Fetch location details from SharedPreferences
                    android.content.SharedPreferences prefs = context.getSharedPreferences("GeofenceData", Context.MODE_PRIVATE);
                    String locationName = prefs.getString(geofenceId + "_location", "Unknown Location");
                    String listItem = prefs.getString(geofenceId + "_item", "Unknown Item");
                    
                    // Create and show notification
                    showNotification(context, locationName, listItem, geofenceId);
                    
                    // Log the notification
                    Log.d(TAG, "Notification sent for: " + locationName + " - " + listItem);
                }
            }
        } else {
            // Log the error.
            Log.e(TAG, "Invalid geofence transition type: " + geofenceTransition);
        }
    }

    private void showNotification(Context context, String location, String listItem, String geofenceId) {
        // Create notification channel (for Android 8.0 and higher)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Geofence Notifications",
                NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Notifications for geofence alerts");
            channel.enableLights(true);
            channel.enableVibration(true);
            
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }

        // Create intent for when notification is tapped
        Intent notificationIntent = new Intent(context, MainActivity.class);
        notificationIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            context, 
            0, 
            notificationIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE
        );

        // Build notification
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("Location Reminder")
                .setContentText("You were in " + location + ". Don't forget " + listItem + "!")
                .setStyle(new NotificationCompat.BigTextStyle()
                        .bigText("You were in " + location + ".\n\nDon't forget: " + listItem))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setAutoCancel(true)
                .setContentIntent(pendingIntent)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setCategory(NotificationCompat.CATEGORY_REMINDER);

        // Show notification
        NotificationManagerCompat notificationManager = NotificationManagerCompat.from(context);
        
        // Use a unique notification ID based on geofence ID and current time
        int notificationId = (geofenceId.hashCode() + (int) System.currentTimeMillis()) % 10000;
        
        try {
            notificationManager.notify(notificationId, builder.build());
            Log.d(TAG, "Notification displayed with ID: " + notificationId);
        } catch (SecurityException e) {
            Log.e(TAG, "SecurityException when showing notification: " + e.getMessage());
        }
    }
}
