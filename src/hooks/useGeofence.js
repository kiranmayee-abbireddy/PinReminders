import GeofenceService from '../services/GeofenceService';

const useGeofence = () => {
  const geofenceService = GeofenceService.getInstance();

  const startMonitoring = async () => {
    await geofenceService.startMonitoring();
  };

  const stopMonitoring = async () => {
    await geofenceService.stopMonitoring();
  };

  const addGeofence = async (geofence) => {
    await geofenceService.addGeofence(geofence);
  };

  const removeGeofence = async (geofenceId) => {
    await geofenceService.removeGeofence(geofenceId);
  };

  return {
    startMonitoring,
    stopMonitoring,
    addGeofence,
    removeGeofence,
  };
};

export default useGeofence;
