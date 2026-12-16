import NativeGeofenceService from './NativeGeofenceService';

class PersistentStorage {
  static async saveGeofences(geofences) {
    try {
      await NativeGeofenceService.saveGeofencesList(JSON.stringify(geofences));
      console.log('Geofences saved offline successfully via Native Module');
    } catch (error) {
      console.error('Error saving geofences:', error);
    }
  }

  static async getGeofences() {
    try {
      const geofencesJson = await NativeGeofenceService.getGeofencesList();
      if (!geofencesJson || geofencesJson.trim() === '') {
        return [];
      }
      return JSON.parse(geofencesJson);
    } catch (error) {
      console.error('Error getting geofences:', error);
      return [];
    }
  }
}

export default PersistentStorage;
