import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  PermissionsAndroid,
  Platform,
  Modal,
  KeyboardAvoidingView,
  ScrollView,
  Linking,
  StatusBar,
  ActivityIndicator,
  Animated,
  PanResponder,
  Dimensions,
  AppState
} from 'react-native';
import { WebView } from 'react-native-webview';
import Geolocation from '@react-native-community/geolocation';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import NativeGeofenceService from './src/services/NativeGeofenceService';
import PersistentStorage from './src/services/PersistentStorage';

const PinIcon = ({ color='#fff', size=24 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <Circle cx="12" cy="10" r="3" />
  </Svg>
);

const SearchIcon = ({ color='#fff', size=20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="11" cy="11" r="8"/><Path d="M21 21l-4.35-4.35"/>
  </Svg>
);

const CheckIcon = ({ color='#3EBD93', size=16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M20 6L9 17l-5-5" />
  </Svg>
);

const TrashIcon = ({ color='#FF6B6B', size=20 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M3 6h18" /><Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </Svg>
);

const EmptyStateIcon = () => (
  <Svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="#A7D7C5" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><Path d="M9 12l2 2 4-4" />
  </Svg>
);

const TargetIcon = ({ color='#2D3748', size=24 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <Circle cx="12" cy="12" r="10" />
    <Circle cx="12" cy="12" r="3" />
  </Svg>
);

const MapHTML = `
<!DOCTYPE html>
<html>
<head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.4.1/dist/MarkerCluster.css" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet.markercluster@1.4.1/dist/MarkerCluster.Default.css" />
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <script src="https://unpkg.com/leaflet.markercluster@1.4.1/dist/leaflet.markercluster.js"></script>
    <style>
        body { padding: 0; margin: 0; }
        #map { height: 100vh; width: 100vw; }
        .custom-div-icon {
            background-color: transparent;
            border: none;
            display: flex; justify-content: center; align-items:flex-end;
        }
        .user-div-icon {
            background-color: #2196F3;
            border-radius: 50%;
            border: 3px solid #fff;
            box-shadow: 0 4px 6px rgba(0,0,0,0.3);
        }
        .cluster-icon {
            background-color: transparent;
            border: none;
        }
    </style>
</head>
<body>
    <div id="map"></div>
    <script>
        const map = L.map('map', {zoomControl: false}).setView([37.0902, -95.7129], 4);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
            attribution: '©OpenStreetMap', maxZoom: 19
        }).addTo(map);

        let markersGroup = L.markerClusterGroup({
             maxClusterRadius: 50,
             iconCreateFunction: function(cluster) {
                 var count = cluster.getChildCount();
                 return L.divIcon({
                     html: '<div style="position:relative;"><svg xmlns="http://www.w3.org/2000/svg" width="36" height="46" viewBox="0 0 24 34"><path d="M12 2C8 2 4 6 4 11c0 5.25 8 21 8 21s8-15.75 8-21c0-5-4-9-8-9z" fill="#3EBD93" stroke="white" stroke-width="2"/><circle cx="12" cy="11" r="4" fill="white"/></svg><div style="position:absolute; top:-6px; right:-12px; background:#FF6B6B; color:white; border-radius:12px; min-width:18px; height:18px; font-size:11px; font-weight:bold; display:flex; align-items:center; justify-content:center; border:2px solid white; padding:0 5px; box-shadow:0 2px 4px rgba(0,0,0,0.2);">' + count + '</div></div>',
                     className: 'cluster-icon',
                     iconSize: [36, 46],
                     iconAnchor: [18, 46]
                 });
             }
        });
        map.addLayer(markersGroup);

        let markers = {};
        let userMarker = null;
        let tempMarker = null;

        map.on('click', function(e) {
            if(tempMarker) map.removeLayer(tempMarker);
            tempMarker = L.marker([e.latlng.lat, e.latlng.lng], {
               icon: L.divIcon({
                  html: '<div style="position:relative;"><svg width="36" height="46" viewBox="0 0 24 34"><path d="M12 2C8 2 4 6 4 11c0 5.25 8 21 8 21s8-15.75 8-21c0-5-4-9-8-9z" fill="#cbd5e1" stroke="white" stroke-width="2"/><circle cx="12" cy="11" r="4" fill="white"/></svg><div style="position:absolute; top:-4px; right:-8px; background:#A0AEC0; color:white; border-radius:12px; font-size:10px; font-weight:bold; padding:2px 6px; border:2px solid white; white-space:nowrap;">Loading...</div></div>',
                  className: 'custom-div-icon',
                  iconSize: [36, 46],
                  iconAnchor: [18, 46]
               })
            }).addTo(map);

            window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'MAP_CLICK', lat: e.latlng.lat, lon: e.latlng.lng
            }));
        });

        document.addEventListener('message', function(event) {
            const data = JSON.parse(event.data);
            if (data.type === 'SYNC_PINS') {
                markersGroup.clearLayers();
                markers = {};
                data.pins.forEach(p => {
                    const icon = L.divIcon({
                        className: 'custom-div-icon',
                        iconSize: [36, 46], 
                        iconAnchor: [18, 46],
                        html: '<div style="position:relative;"><svg width="36" height="46" viewBox="0 0 24 34"><path d="M12 2C8 2 4 6 4 11c0 5.25 8 21 8 21s8-15.75 8-21c0-5-4-9-8-9z" fill="#3EBD93" stroke="white" stroke-width="2"/><circle cx="12" cy="11" r="4" fill="white"/></svg></div>'
                    });
                    const marker = L.marker([p.lat, p.lon], {icon: icon});
                    marker.on('click', (e) => {
                        L.DomEvent.stopPropagation(e);
                        window.ReactNativeWebView.postMessage(JSON.stringify({
                            type: 'PIN_CLICK', id: p.id
                        }));
                    });
                    markersGroup.addLayer(marker);
                    markers[p.id] = marker;
                });
            } else if (data.type === 'CLEAR_TEMP') {
                if(tempMarker) map.removeLayer(tempMarker);
                tempMarker = null;
            } else if (data.type === 'SET_USER_LOC') {
                if (userMarker) map.removeLayer(userMarker);
                const uicon = L.divIcon({ className: 'user-div-icon', iconSize: [20, 20] });
                userMarker = L.marker([data.lat, data.lon], {icon: uicon, zIndexOffset: 1000}).addTo(map);
                if (data.center) map.flyTo([data.lat, data.lon], 14, {animate: true});
            } else if (data.type === 'CENTER_ON') {
                map.flyTo([data.lat, data.lon], 16, {animate: true});
            }
        });
    </script>
</body>
</html>
`;

const LocationService = {
  async searchLocations(query) {
    try {
      if (!query || query.trim().length === 0) {
        return [];
      }

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=10`,
        {
          headers: {
            'User-Agent': 'GeoFenceApp/1.0'
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const text = await response.text();
      
      if (!text || text.trim() === '') {
        return [];
      }
      
      let data;
      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error('JSON parsing error:', parseError, 'Response text:', text);
        return [];
      }
      
      if (!Array.isArray(data)) {
        console.error('Expected array but got:', typeof data);
        return [];
      }
      
      return data.map(item => ({
        id: item.place_id || Math.random().toString(),
        name: item.display_name || 'Unknown Location',
        lat: parseFloat(item.lat) || 0,
        lon: parseFloat(item.lon) || 0,
        type: item.type || 'unknown',
        importance: item.importance || 0,
      }));
    } catch (error) {
      console.error('Error searching locations:', error);
      return [];
    }
  },

  async getCurrentPosition() {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        position => resolve(position),
        error => reject(error),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    });
  },

  isCommonPlace(locationName) {
    const commonPlaces = [
      'dmart', 'big bazaar', 'reliance fresh', 'more', 'spencer',
      'starbucks', 'cafe', 'restaurant', 'mall', 'cinema',
      'hospital', 'school', 'college', 'bank', 'atm',
      'petrol pump', 'gas station', 'pharmacy', 'grocery'
    ];
    
    const lowerName = locationName.toLowerCase();
    return commonPlaces.some(place => lowerName.includes(place));
  },

  isVillageOrArea(locationName) {
    const areaIndicators = [
      'village', 'area', 'colony', 'nagar', 'pur', 'ganj',
      'street', 'road', 'layout', 'sector', 'phase'
    ];
    
    const lowerName = locationName.toLowerCase();
    return areaIndicators.some(indicator => lowerName.includes(indicator));
  }
};

const GeofenceManager = {
  async saveGeofence(geofence) {
    try {
      const existingGeofences = await PersistentStorage.getGeofences();
      const geofences = Array.isArray(existingGeofences) ? existingGeofences : [];
      geofences.push(geofence);
      await PersistentStorage.saveGeofences(geofences);
    } catch (error) {
      console.error('Error saving geofence:', error);
    }
  },

  async getGeofences() {
    try {
      return await PersistentStorage.getGeofences();
    } catch (error) {
      console.error('Error getting geofences:', error);
      return [];
    }
  },

  async deleteGeofence(geofenceId) {
    try {
      const existingGeofences = await PersistentStorage.getGeofences();
      const geofences = Array.isArray(existingGeofences) ? existingGeofences : [];
      const filteredGeofences = geofences.filter(gf => gf.id !== geofenceId);
      await PersistentStorage.saveGeofences(filteredGeofences);
    } catch (error) {
      console.error('Error deleting geofence:', error);
    }
  }
};

export default function App() {
  const webviewRef = React.useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [pinName, setPinName] = useState('');
  const [listItems, setListItems] = useState([]);
  const [newListItem, setNewListItem] = useState('');
  const [pinRadius, setPinRadius] = useState('1000');
  const [savedGeofences, setSavedGeofences] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showListModal, setShowListModal] = useState(false);
  const [viewingGeofence, setViewingGeofence] = useState(null);
  const [editingPinId, setEditingPinId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [initialMapCentered, setInitialMapCentered] = useState(false);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [isGpsOff, setIsGpsOff] = useState(false);
  const appState = useRef(AppState.currentState);
  
  const SCREEN_HEIGHT = Dimensions.get('window').height;
  const CLOSED_POSITION = SCREEN_HEIGHT + 200; // Aggressively force fully off OS screen bounds
  const sheetY = useRef(new Animated.Value(CLOSED_POSITION)).current;
  const lastY = useRef(CLOSED_POSITION);

  const snapTo = (val) => {
      lastY.current = val;
      Animated.spring(sheetY, {
          toValue: val,
          tension: 50,
          friction: 8,
          useNativeDriver: true
      }).start();
  };

  useEffect(() => {
     if (showListModal) {
         snapTo(SCREEN_HEIGHT * 0.45); // Minimized
     } else {
         snapTo(CLOSED_POSITION); // Closed
     }
  }, [showListModal]);

  const panResponder = useRef(
      PanResponder.create({
          onStartShouldSetPanResponder: () => true,
          onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 10,
          onPanResponderGrant: () => {
             sheetY.setOffset(lastY.current);
             sheetY.setValue(0);
          },
          onPanResponderMove: (_, g) => {
             sheetY.setValue(g.dy);
          },
          onPanResponderRelease: (_, g) => {
             sheetY.flattenOffset();
             const currentY = lastY.current + g.dy;
             
             if (g.vy > 1.5 || currentY > SCREEN_HEIGHT * 0.8) {
                 setShowListModal(false);
             } else if (g.vy < -1.5 || currentY < SCREEN_HEIGHT * 0.3) {
                 snapTo(100); // Expanded
             } else {
                 snapTo(SCREEN_HEIGHT * 0.45); // Snap Minimized
             }
          }
      })
  ).current;

  useEffect(() => {
    loadGeofences();
    setTimeout(() => {
        requestLocationPermission();
    }, 1500); 
  }, []);

  const forceSyncPins = (fences) => {
     if (webviewRef.current && isMapLoaded) {
        const pins = fences.map(gf => ({
           id: gf.id,
           lat: gf.location.lat,
           lon: gf.location.lon,
           count: gf.listItems.filter(i => !i.checked).length,
           name: gf.location.name
        }));
        webviewRef.current.postMessage(JSON.stringify({ type: 'SYNC_PINS', pins }));
     }
  };

  const checkGpsStatus = () => {
     Geolocation.getCurrentPosition(
        (position) => {
           setIsGpsOff(false);
           setCurrentLocation(position.coords);
        },
        (error) => {
           // Error Code 2 means POSITION_UNAVAILABLE (GPS explicit off)
           if (error.code === 2 || error.code === 3 || error.message.includes('No location provider')) {
              setIsGpsOff(true);
           }
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 10000 }
     );
  };

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
        checkGpsStatus();
      }
      appState.current = nextAppState;
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
     forceSyncPins(savedGeofences);
  }, [savedGeofences, isMapLoaded]);

  useEffect(() => {
     if (currentLocation && webviewRef.current && isMapLoaded) {
        webviewRef.current.postMessage(JSON.stringify({ 
           type: 'SET_USER_LOC', lat: currentLocation.latitude, lon: currentLocation.longitude, 
           center: !initialMapCentered 
        }));
        if (!initialMapCentered) setInitialMapCentered(true);
     }
  }, [currentLocation, isMapLoaded]);

  const handleWebViewMessage = (event) => {
     try {
       const data = JSON.parse(event.nativeEvent.data);
       if (data.type === 'MAP_CLICK') {
          // Drop a pin!
          setLoading(true);
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${data.lat}&lon=${data.lon}`)
            .then(res => res.json())
            .then(json => {
               let locName = 'Unknown Location';
               if (json.address) {
                  locName = json.address.building || json.address.amenity || json.address.shop || json.address.road || json.address.suburb || json.address.city || (json.display_name ? json.display_name.split(',')[0].trim() : 'Unknown');
               } else if (json.display_name) {
                  locName = json.display_name.split(',')[0].trim();
               }
               
               setSelectedLocation({ lat: data.lat, lon: data.lon, name: locName});
               setPinName(locName);
               setSearchQuery(locName);
               setEditingPinId(null);
               setShowAddModal(true);
               setLoading(false);
            })
            .catch(() => {
               const rawName = 'Coordinate: ' + data.lat.toFixed(4) + ', ' + data.lon.toFixed(4);
               setSelectedLocation({ lat: data.lat, lon: data.lon, name: rawName});
               setPinName(rawName);
               setSearchQuery('');
               setEditingPinId(null);
               setShowAddModal(true);
               setLoading(false);
            });
       } else if (data.type === 'PIN_CLICK') {
          const pin = savedGeofences.find(g => g.id === data.id);
          if (pin) {
             setViewingGeofence(pin);
             setShowListModal(true);
          }
       }
     } catch (e) {}
  };

  const startLocationTracking = () => {
    if (Platform.OS === 'android') {
      try {
        NativeGeofenceService.startBackgroundService();
      } catch (err) {
        console.warn(err);
      }
      
      const watchId = Geolocation.watchPosition(
        (position) => {
          setIsGpsOff(false);
          setCurrentLocation(position.coords);
          console.log('Got BG Location:', position.coords.latitude);
        },
        (error) => {
          console.error('Location tracking error:', error);
          if (error.code === 2 || error.message.includes('No location provider')) {
             setIsGpsOff(true);
          }
        },
        {
          enableHighAccuracy: true,
          distanceFilter: 10,
          interval: 5000,
          fastestInterval: 2000,
        }
      );
      
      console.log('Location tracking started with watchId:', watchId);
    }
  };

  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs access to your location for geofencing',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          console.log('Location permission granted');
          
          // Android's background watchPosition is notoriously dormant if the physical device isn't moving.
          // Force an explicit hard cache read first.
          Geolocation.getCurrentPosition(
             (position) => {
                setCurrentLocation(position.coords);
             },
             (error) => {},
             { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
          );

          startLocationTracking(); // ONLY start binding FGS natively AFTER explicit OS approval!
          
          // Request background location for Android 10+
          const backgroundGranted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION
          );
          
          if (backgroundGranted === PermissionsAndroid.RESULTS.GRANTED) {
            console.log('Background location permission granted');
          } else {
            console.log('Background location denied, showing setting prompt');
            Alert.alert(
               'Action Required',
               'Geofencing absolutely requires background location permissions. To receive notifications securely when the app is closed, please tap Open Settings -> Permissions -> Location, and choose "Allow all the time".',
               [
                 { text: 'Cancel', style: 'cancel' },
                 { text: 'Open Settings', onPress: () => Linking.openSettings() }
               ]
            );
          }
            
          // Request push notification permission for Android 13+
          if (Platform.Version >= 33) {
            await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
          }
        } else {
          console.log('Location permission denied');
        }
      } catch (err) {
        console.warn(err);
      }
    }
  };

  const loadGeofences = async () => {
    const geofences = await GeofenceManager.getGeofences();
    setSavedGeofences(geofences);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    try {
      const results = await LocationService.searchLocations(searchQuery);
      setSearchResults(results);
    } catch (error) {
      Alert.alert('Error', 'Failed to search locations');
    } finally {
      setLoading(false);
    }
  };

  const selectLocation = (location) => {
    setSelectedLocation(location);
    setSearchResults([]);
    setSearchQuery(location.name);
  };

  const addListItem = () => {
    if (newListItem.trim()) {
      setListItems([...listItems, newListItem.trim()]);
      setNewListItem('');
    }
  };

  const removeListItem = (index) => {
    setListItems(listItems.filter((_, i) => i !== index));
  };

  const handleEditPin = (pin) => {
     setEditingPinId(pin.id);
     setSelectedLocation({lat: pin.location.lat, lon: pin.location.lon, name: pin.location.name});
     setPinName(pin.location.name);
     setPinRadius(pin.radius.toString());
     setListItems(pin.listItems.map(item => item.text || item));
     setShowListModal(false);
     setShowAddModal(true);
  };

  const saveGeofence = async () => {
    if (!selectedLocation) {
      Alert.alert('Error', 'Please map a location first.');
      return;
    }

    const finalName = pinName.trim() || selectedLocation.name;
    const formattedListItems = listItems.map(item => ({ text: item, checked: false }));
    const parsedRadius = parseFloat(pinRadius);
    const geofence = {
      id: editingPinId || Date.now().toString(),
      location: {
        ...selectedLocation,
        name: finalName
      },
      listItems: formattedListItems,
      radius: isNaN(parsedRadius) || parsedRadius <= 0 ? 1000 : parsedRadius,
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    try {
      if (editingPinId) {
         await GeofenceManager.deleteGeofence(editingPinId); // Clear old map ID math manually from localstorage
         const updated = savedGeofences.map(gf => gf.id === editingPinId ? geofence : gf);
         setSavedGeofences(updated);
         await PersistentStorage.saveGeofences(updated);
         Alert.alert('Success', 'Pin successfully updated on the map!');
      } else {
         await GeofenceManager.saveGeofence(geofence);
         Alert.alert('Success', 'Pin successfully saved on the map!');
         setSavedGeofences([...savedGeofences, geofence]);
      }
      
      // Reset form
      setSelectedLocation(null);
      setPinName('');
      setListItems([]);
      setSearchQuery('');
      setPinRadius('1000');
      setEditingPinId(null);
      setShowAddModal(false);
      if (webviewRef.current) webviewRef.current.postMessage(JSON.stringify({ type: 'CLEAR_TEMP' }));
      
    } catch (error) {
      console.error('Error saving pin:', error);
      Alert.alert('Error', 'Failed to save pin: ' + error.message);
    }
  };

  const deleteGeofence = async (geofenceId) => {
    try {
      await GeofenceManager.deleteGeofence(geofenceId);
      setSavedGeofences(savedGeofences.filter(gf => gf.id !== geofenceId));
      if (viewingGeofence?.id === geofenceId) {
         setShowListModal(false);
      }
    } catch (error) {
      console.error('Error deleting pin:', error);
      Alert.alert('Error', 'Failed to delete pin: ' + error.message);
    }
  };

  const toggleItemCheck = async (geofenceId, itemIndex) => {
    try {
      const updated = savedGeofences.map(gf => {
         if (gf.id === geofenceId) {
            const newList = [...gf.listItems];
            if (typeof newList[itemIndex] === 'string') {
                newList[itemIndex] = { text: newList[itemIndex], checked: true };
            } else {
                newList[itemIndex] = { ...newList[itemIndex], checked: !newList[itemIndex].checked };
            }
            return { ...gf, listItems: newList };
         }
         return gf;
      });
      setSavedGeofences(updated);
      await PersistentStorage.saveGeofences(updated);
      if (viewingGeofence?.id === geofenceId) {
         setViewingGeofence(updated.find(g => g.id === geofenceId));
      }
    } catch(e) {}
  };

  const centerOnUser = async () => {
    if (currentLocation && webviewRef.current) {
        webviewRef.current.postMessage(JSON.stringify({ 
           type: 'CENTER_ON', lat: currentLocation.latitude, lon: currentLocation.longitude 
        }));
    } else {
        try {
            Geolocation.getCurrentPosition(
               (position) => {
                   setCurrentLocation(position.coords);
                   if (webviewRef.current) {
                       webviewRef.current.postMessage(JSON.stringify({ 
                          type: 'CENTER_ON', lat: position.coords.latitude, lon: position.coords.longitude 
                       }));
                   }
               },
               (e) => {},
               { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
            );
        } catch(e){}
    }
  };

  const centerOnSearch = (item) => {
     const pin = item;
     setEditingPinId(null);
     setSelectedLocation(pin);
     setPinName(pin.name);
     setSearchQuery(pin.name);
     setSearchResults([]);
     if (webviewRef.current) {
        webviewRef.current.postMessage(JSON.stringify({ 
           type: 'CENTER_ON', lat: pin.lat, lon: pin.lon 
        }));
     }
     setShowAddModal(true);
  };

  const renderGeofence = ({ item }) => (
    <View style={styles.geofenceItem}>
      <View style={styles.geofenceHeader}>
        <View style={styles.locationTitleRow}>
          <PinIcon color="#3EBD93" size={20} />
          <Text style={styles.geofenceLocation}>{item.location.name}</Text>
        </View>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deleteGeofence(item.id)}
        >
          <TrashIcon />
        </TouchableOpacity>
      </View>
      <View style={styles.geofenceItemsContainer}>
        {item.listItems.map((li, idx) => {
          const isString = typeof li === 'string';
          const text = isString ? li : li.text;
          const checked = isString ? false : li.checked;
          return (
            <TouchableOpacity key={idx} style={styles.checkItem} onPress={() => toggleItemCheck(item.id, idx)}>
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked && <CheckIcon color="#fff" size={14}/>}
              </View>
              <Text style={[styles.checkText, checked && styles.checkTextDone]}>{text}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  const renderSearchResult = ({ item }) => (
    <TouchableOpacity style={styles.searchResult} onPress={() => selectLocation(item)}>
      <PinIcon color="#A7D7C5" size={16} />
      <Text style={styles.searchResultText}>{item.name}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="transparent" translucent barStyle="dark-content" />
      
      {/* Full Screen Map */}
      <WebView
        ref={webviewRef}
        source={{ html: MapHTML }}
        style={styles.mapWebview}
        onMessage={handleWebViewMessage}
        onLoadEnd={() => setIsMapLoaded(true)}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        geolocationEnabled={true}
      />

      {isGpsOff && (
        <View style={styles.gpsOverlay}>
           <Text style={styles.gpsOverlayTitle}>GPS is Turned Off</Text>
           <Text style={styles.gpsOverlayText}>We strictly require device Location Services to securely map targets and reliably trigger Native Background Reminders when driving or walking.</Text>
           <TouchableOpacity 
              style={styles.gpsEnableButton} 
              onPress={() => {
                 if (Platform.OS === 'android') {
                    Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
                 }
              }}
           >
              <Text style={styles.gpsEnableText}>Open OS Settings to Enable GPS</Text>
           </TouchableOpacity>
        </View>
      )}

      {/* Floating Header UI */}
      <View style={styles.floatingHeader}>
        <View style={styles.headerIconRow}>
          <PinIcon color="#3EBD93" size={28} />
          <Text style={styles.floatingTitle}>PinReminders</Text>
        </View>
        <Text style={styles.floatingSubtitle}>{savedGeofences.length} Active Pins on Map</Text>
      </View>

      {/* Floating Target Center Button */}
      <TouchableOpacity style={styles.floatingTargetButton} onPress={centerOnUser}>
        <TargetIcon color="#3EBD93" size={28} />
      </TouchableOpacity>
      {/* Loading Overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
           <ActivityIndicator size="large" color="#3EBD93" />
        </View>
      )}

      {/* Draggable Fluid Bottom Sheet */}
      <Animated.View 
        pointerEvents={showListModal ? 'auto' : 'none'} 
        style={[styles.bottomSheetWrapper, { transform: [{ translateY: sheetY }] }]}
      >
         <View style={styles.bottomSheet}>
            {/* Draggable Hook Handle */}
            <View {...panResponder.panHandlers} style={{width: '100%', alignItems: 'center', paddingVertical: 18, marginTop: -10}}>
                <View style={{width: 50, height: 6, backgroundColor: '#CBD5E0', borderRadius: 3}} />
            </View>

            {viewingGeofence && (
              <>
                <View style={[styles.sheetHeader, { alignItems: 'flex-start' }]}>
                  <View style={{flexDirection: 'row', alignItems: 'flex-start', flex: 1, marginRight: 15}}>
                    <View style={{marginTop: 2}}><PinIcon color="#20B2AA" size={26} /></View>
                    <View style={{flex: 1, marginLeft: 12}}>
                       <Text style={{fontSize: 20, fontWeight: '800', color: '#2D3748', lineHeight: 28}}>{viewingGeofence.location.name}</Text>
                       <Text style={{color: '#718096', fontSize: 13, marginTop: 4, fontWeight: '600'}}>Trigger Radius: {viewingGeofence.radius} meters</Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => setShowListModal(false)} style={{padding: 4}}>
                    <Text style={styles.closeButton}>×</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView style={styles.sheetContent} contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
                  {viewingGeofence.listItems.map((li, idx) => {
                     const isString = typeof li === 'string';
                     const text = isString ? li : li.text;
                     const checked = isString ? false : li.checked;
                     return (
                       <TouchableOpacity key={idx} style={styles.checkItem} onPress={() => toggleItemCheck(viewingGeofence.id, idx)}>
                         <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                           {checked && <CheckIcon color="#fff" size={14}/>}
                         </View>
                         <Text style={[styles.checkText, checked && styles.checkTextDone]}>{text}</Text>
                       </TouchableOpacity>
                     );
                  })}
                  <View style={{flexDirection: 'row', justifyContent: 'space-between', marginTop: 20}}>
                      <TouchableOpacity style={[styles.sheetDeleteButton, {flex: 1, marginRight: 8, backgroundColor: '#20B2AA'}]} onPress={() => handleEditPin(viewingGeofence)}>
                         <Text style={{color: 'white', fontWeight: 'bold'}}>Edit Pin</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.sheetDeleteButton, {flex: 1, marginLeft: 8}]} onPress={() => deleteGeofence(viewingGeofence.id)}>
                         <TrashIcon color="white" size={18}/>
                         <Text style={{color: 'white', fontWeight: 'bold', marginLeft: 8}}>Delete Pin</Text>
                      </TouchableOpacity>
                  </View>
                </ScrollView>
              </>
            )}
         </View>
      </Animated.View>

      {/* Floating Add Pin Button */}
      <TouchableOpacity style={{position: 'absolute', bottom: 120, right: 20, backgroundColor: '#3EBD93', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.15, shadowRadius: 5, zIndex: 1000}} onPress={() => setShowAddModal(true)}>
         <Text style={{color: 'white', fontSize: 32, fontWeight: '300', marginBottom: 4}}>+</Text>
      </TouchableOpacity>

      <Modal
        visible={showAddModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editingPinId ? 'Edit Pin Details' : 'New Pin'}</Text>
            <TouchableOpacity onPress={() => { setShowAddModal(false); setEditingPinId(null); setPinName(''); if (webviewRef.current) webviewRef.current.postMessage(JSON.stringify({ type: 'CLEAR_TEMP' })); }}>
              <Text style={styles.closeButton}>×</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent} contentContainerStyle={{ paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>1. Search Target Area:</Text>
              <View style={styles.searchContainer}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Drop a pin on map, or search..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmitEditing={handleSearch}
                  placeholderTextColor="#888"
                />
                <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
                  <SearchIcon color="#fff" size={20} />
                </TouchableOpacity>
              </View>

              {searchResults.length > 0 && (
                <View style={{maxHeight: 180, marginBottom: 12}}>
                  <ScrollView nestedScrollEnabled={true} style={styles.searchResults}>
                    {searchResults.map((item) => (
                       <TouchableOpacity key={item.id} style={styles.searchResult} onPress={() => centerOnSearch(item)}>
                          <PinIcon color="#A7D7C5" size={16} />
                          <Text style={styles.searchResultText}>{item.name}</Text>
                       </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              <Text style={[styles.selectedLocation, {marginTop: searchResults.length > 0 ? 0 : 5, marginBottom: 10}]}>
                Locked Map Pin: {selectedLocation ? selectedLocation.name : 'Nothing selected yet'}
              </Text>
              
              {selectedLocation && (
                <>
                  <Text style={[styles.label, {fontSize: 14, color: '#718096'}]}>Label this Map Pin:</Text>
                  <TextInput
                    style={[styles.listInput, {marginBottom: 10, borderColor: '#3EBD93'}]}
                    placeholder="Enter custom pin name..."
                    value={pinName}
                    onChangeText={setPinName}
                    placeholderTextColor="#888"
                  />
                </>
              )}
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>2. Notification Radius (Meters):</Text>
              <TextInput
                style={[styles.listInput, {marginBottom: 10}]}
                placeholder="Ex: 5 for 5m, 1000 for 1km"
                value={pinRadius}
                onChangeText={setPinRadius}
                keyboardType="numeric"
                placeholderTextColor="#888"
              />
              <Text style={{color: '#718096', fontSize: 13, marginBottom: 5}}>How close you need to be to trigger the notification.</Text>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>3. Pin Tasks:</Text>
              <View style={styles.listItemInput}>
                <TextInput
                  style={styles.listInput}
                  placeholder="Task you need to do here..."
                  value={newListItem}
                  onChangeText={setNewListItem}
                />
                <TouchableOpacity style={styles.addListItemButton} onPress={addListItem}>
                  <Text style={styles.addListItemText}>Add</Text>
                </TouchableOpacity>
              </View>

              {listItems.map((item, index) => (
                <View key={index} style={styles.listItem}>
                  <Text style={styles.listItemText}>{item}</Text>
                  <TouchableOpacity onPress={() => removeListItem(index)}>
                    <Text style={styles.removeItem}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={[styles.saveButton, (!selectedLocation) && styles.disabledButton]}
              onPress={saveGeofence}
              disabled={!selectedLocation}
            >
              <Text style={styles.saveButtonText}>{editingPinId ? 'Update Pin' : 'Save Pin'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  mapWebview: {
    flex: 1,
    width: '100%',
  },
  floatingHeader: {
    position: 'absolute',
    top: 50, // Avoid status bar
    left: 20,
    right: 20,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 16,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    alignItems: 'center',
  },
  floatingTargetButton: {
    position: 'absolute',
    bottom: 40,
    right: 20,
    backgroundColor: 'white',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  loadingOverlay: {
    position: 'absolute', top:0, left:0, right:0, bottom:0,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.7)', zIndex: 999
  },
  bottomSheetWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: '100%',
    zIndex: 999,
    elevation: 100,
  },
  bottomSheet: {
    flex: 1,
    backgroundColor: '#F4FAF6',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 24,
    shadowColor: '#000', shadowOffset: { width: 0, height: -6 }, shadowOpacity: 0.25, shadowRadius: 10, elevation: 120
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 16,
  },
  sheetTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2D3748',
    marginLeft: 0,
    flex: 1,
  },
  sheetContent: {
    flex: 1,
    marginTop: 10,
  },
  sheetDeleteButton: {
    backgroundColor: '#FF6B6B',
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  headerIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  floatingTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#20B2AA',
    marginLeft: 8,
    letterSpacing: 0.5,
  },
  floatingSubtitle: {
    fontSize: 14,
    color: '#718096',
    fontWeight: '600',
  },
  searchContainer: {
    flexDirection: 'row',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    borderWidth: 0,
    borderRadius: 12,
    padding: 14,
    marginRight: 10,
    backgroundColor: 'white',
    fontSize: 16,
    color: '#2D3748',
  },
  searchButton: {
    backgroundColor: '#3EBD93',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchResults: {
    backgroundColor: 'white',
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F4F2',
  },
  searchResultText: {
    fontSize: 15,
    color: '#2D3748',
    marginLeft: 10,
  },
  locationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  geofenceLocation: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D3748',
    marginLeft: 8,
    flex: 1,
  },
  geofenceItemsContainer: {
    marginTop: 4,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#3EBD93',
    borderRadius: 6,
    marginRight: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  checkboxChecked: {
    backgroundColor: '#3EBD93',
    borderColor: '#3EBD93',
  },
  checkText: {
    fontSize: 16,
    color: '#4A5568',
    fontWeight: '500',
  },
  checkTextDone: {
    textDecorationLine: 'line-through',
    color: '#A0AEC0',
  },
  deleteButton: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#FFF5F5',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F4FAF6',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    elevation: 2,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#20B2AA',
  },
  closeButton: {
    fontSize: 28,
    color: '#A0AEC0',
    fontWeight: '300',
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
    color: '#2D3748',
  },
  selectedLocation: {
    fontSize: 15,
    color: '#4A5568',
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    fontWeight: '500',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  listItemInput: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  listInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 14,
    marginRight: 12,
    backgroundColor: 'white',
    fontSize: 16,
  },
  addListItemButton: {
    backgroundColor: '#20B2AA',
    paddingHorizontal: 20,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addListItemText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 15,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#EDF2F7',
  },
  listItemText: {
    fontSize: 16,
    color: '#2D3748',
    fontWeight: '500',
  },
  removeItem: {
    fontSize: 22,
    color: '#FF6B6B',
    fontWeight: 'bold',
  },
  saveButton: {
    backgroundColor: '#3EBD93',
    padding: 18,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
    elevation: 3,
    shadowColor: '#3EBD93',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  disabledButton: {
    backgroundColor: '#CBD5E0',
    elevation: 0,
    shadowOpacity: 0,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
});
