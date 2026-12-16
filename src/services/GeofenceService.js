import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Alert,
  PermissionsAndroid,
  Platform,
  DeviceEventEmitter,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import AsyncStorage from '@react-native-async-storage/async-storage';

class GeofenceService {
  static instance = null;
  
  static getInstance() {
    if (!GeofenceService.instance) {
      GeofenceService.instance = new GeofenceService();
    }
    return GeofenceService.instance;
  }

  constructor() {
    this.geofences = [];
    this.watchId = null;
    this.isMonitoring = false;
  }

  async startMonitoring() {
    if (this.isMonitoring) return;
    
    try {
      await this.requestLocationPermission();
      this.geofences = await this.loadGeofences();
      
      if (this.geofences.length === 0) {
        console.log('No geofences to monitor');
        return;
      }

      this.watchId = Geolocation.watchPosition(
        (position) => this.handleLocationUpdate(position),
        (error) => console.error('Location watch error:', error),
        {
          enableHighAccuracy: true,
          distanceFilter: 10, // Update every 10 meters
          interval: 30000, // Check every 30 seconds
          fastestInterval: 10000,
        }
      );
      
      this.isMonitoring = true;
      console.log('Geofence monitoring started');
    } catch (error) {
      console.error('Error starting geofence monitoring:', error);
    }
  }

  async stopMonitoring() {
    if (this.watchId) {
      Geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    this.isMonitoring = false;
    console.log('Geofence monitoring stopped');
  }

  async requestLocationPermission() {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          throw new Error('Location permission denied');
        }
      } catch (err) {
        throw err;
      }
    }
  }

  async loadGeofences() {
    try {
      const existingGeofences = await AsyncStorage.getItem('geofences');
      return existingGeofences ? JSON.parse(existingGeofences) : [];
    } catch (error) {
      console.error('Error loading geofences:', error);
      return [];
    }
  }

  handleLocationUpdate(position) {
    const { latitude, longitude } = position.coords;
    
    this.geofences.forEach(geofence => {
      if (!geofence.isActive) return;
      
      const distance = this.calculateDistance(
        latitude,
        longitude,
        geofence.location.lat,
        geofence.location.lon
      );
      
      if (distance <= geofence.radius) {
        this.triggerGeofence(geofence, distance);
      }
    });
  }

  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
  }

  async triggerGeofence(geofence, distance) {
    // Check if we recently triggered this geofence (to avoid spam)
    const lastTriggered = geofence.lastTriggered;
    const now = Date.now();
    
    if (lastTriggered && (now - lastTriggered) < 300000) { // 5 minutes cooldown
      return;
    }

    // Update last triggered time
    geofence.lastTriggered = now;
    await this.updateGeofence(geofence);

    // Send notification for each list item
    geofence.listItems.forEach(item => {
      this.sendNotification(geofence.location.name, item);
    });

    // Emit event for React Native components
    DeviceEventEmitter.emit('geofenceTriggered', {
      geofence: geofence,
      distance: distance
    });
  }

  async updateGeofence(updatedGeofence) {
    try {
      const geofences = await this.loadGeofences();
      const index = geofences.findIndex(gf => gf.id === updatedGeofence.id);
      if (index !== -1) {
        geofences[index] = updatedGeofence;
        await AsyncStorage.setItem('geofences', JSON.stringify(geofences));
      }
    } catch (error) {
      console.error('Error updating geofence:', error);
    }
  }

  sendNotification(location, listItem) {
    // For Android, we'll use the native broadcast receiver
    if (Platform.OS === 'android') {
      // This would ideally use a native module to send the broadcast
      // For now, we'll use a simple alert
      Alert.alert(
        'Location Reminder',
        `You were in ${location}. Don't forget ${listItem}!`,
        [{ text: 'OK' }]
      );
    }
  }

  async addGeofence(geofence) {
    this.geofences.push(geofence);
    if (this.isMonitoring) {
      // Restart monitoring to include new geofence
      await this.stopMonitoring();
      await this.startMonitoring();
    }
  }

  async removeGeofence(geofenceId) {
    this.geofences = this.geofences.filter(gf => gf.id !== geofenceId);
    if (this.isMonitoring && this.geofences.length === 0) {
      await this.stopMonitoring();
    }
  }
}

export default GeofenceService;
