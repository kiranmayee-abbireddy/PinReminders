import { Platform, NativeModules } from 'react-native';

const { GeofenceModule } = NativeModules;

class NativeGeofenceService {
  static async addGeofence(id, latitude, longitude, radius, locationName, listItem) {
    if (!this.isAvailable()) return;
    try {
      const result = await GeofenceModule.addGeofence(
        id,
        latitude,
        longitude,
        radius,
        locationName,
        listItem
      );
      console.log('Geofence added:', result);
      return result;
    } catch (e) {
      console.error('Error adding geofence:', e);
      throw e;
    }
  }

  static async removeGeofence(id) {
    if (!this.isAvailable()) return;
    try {
      const result = await GeofenceModule.removeGeofence(id);
      console.log('Geofence removed:', result);
      return result;
    } catch (e) {
      console.error('Error removing geofence:', e);
      throw e;
    }
  }

  static isAvailable() {
    return Platform.OS === 'android' && !!GeofenceModule;
  }

  static async saveGeofencesList(jsonString) {
    if (!this.isAvailable()) return;
    return GeofenceModule.saveGeofencesList(jsonString);
  }

  static async getGeofencesList() {
    if (!this.isAvailable()) return '[]';
    return GeofenceModule.getGeofencesList();
  }

  static async startBackgroundService() {
    if (!this.isAvailable()) return;
    try {
      await GeofenceModule.startForegroundService();
    } catch(e) {
      console.error(e);
    }
  }
}

export default NativeGeofenceService;
