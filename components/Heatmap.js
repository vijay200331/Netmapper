import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Cellular from 'expo-cellular';
import DatabaseService from '../services/DatabaseService';

export default function Heatmap() {
  const [location, setLocation] = useState(null);
  const [signalData, setSignalData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentSignal, setCurrentSignal] = useState(null);
  const [firebaseStatus, setFirebaseStatus] = useState('Checking...');

  useEffect(() => {
    initializeHeatmap();
    
    // Set up real-time listener for admin panel
    const setupRealtimeListener = async () => {
      try {
        console.log('🔄 Setting up real-time Firebase listener for admin...');
        const unsubscribe = await DatabaseService.listenToSignalData((data) => {
          console.log(`📡 Real-time update received: ${data.length} data points`);
          setSignalData(data);
          setFirebaseStatus(`Connected - ${data.length} points`);
        });
        
        // Cleanup listener on component unmount
        return () => {
          if (unsubscribe) unsubscribe();
        };
      } catch (error) {
  console.warn('Error setting up real-time listener:', error);
        setFirebaseStatus('Connection failed');
      }
    };
    
    setupRealtimeListener();
  }, []);

  const initializeHeatmap = async () => {
    try {
      // Load stored signal data first
      await loadStoredSignalData();
      
      // Get current location and signal
      await getCurrentLocationAndSignalData();
    } catch (error) {
  console.warn('Error initializing heatmap:', error);
      setLoading(false);
    }
  };

  const loadStoredSignalData = async () => {
    try {
      // Load data from Firebase for real-time admin view
      console.log('🔄 Admin loading signal data from Firebase...');
      setFirebaseStatus('Loading from Firebase...');
      
      const firebaseData = await DatabaseService.getAllSignalData();
      if (firebaseData && firebaseData.length > 0) {
        setSignalData(firebaseData);
        setFirebaseStatus(`Firebase: ${firebaseData.length} points`);
        console.log(`📡 Admin loaded ${firebaseData.length} signal data points from Firebase`);
        return;
      }
      
      // Fallback to local storage
      console.log('📱 No Firebase data, checking local storage...');
      const storedData = await AsyncStorage.getItem('signalData');
      if (storedData) {
        const parsedData = JSON.parse(storedData);
        setSignalData(parsedData);
        setFirebaseStatus(`Local: ${parsedData.length} points`);
        console.log(`💾 Admin loaded ${parsedData.length} stored signal data points from local storage`);
      } else {
        setFirebaseStatus('No data found');
        console.log('❌ No signal data found in Firebase or local storage');
      }
    } catch (error) {
  console.warn('❌ Error loading stored signal data:', error);
      setFirebaseStatus(`Error: ${error.message}`);
    }
  };

  const getCurrentLocationAndSignalData = async () => {
    try {
      // Request location permissions
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required to show the heatmap');
        setLoading(false);
        return;
      }

      // Get current location
      let currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      setLocation(currentLocation);

      // Try to get cellular information as a fallback for signal data
      try {
        const cellularInfo = await getCellularInfo();
        if (cellularInfo) {
          const simulatedSignal = {
            dBm: getSimulatedSignalStrength(cellularInfo.generation),
            type: cellularInfo.generation ? `${cellularInfo.generation}G` : 'Unknown',
            carrier: cellularInfo.carrier || 'Unknown',
            timestamp: Date.now()
          };
          setCurrentSignal(simulatedSignal);
          console.log('Simulated signal strength based on cellular info:', simulatedSignal);
        }
      } catch (error) {
        console.warn('Could not get cellular info for signal simulation:', error);
      }

      setLoading(false);
    } catch (error) {
      console.warn('Error getting location and signal data:', error);
      Alert.alert('Error', 'Failed to get your location');
      setLoading(false);
    }
  };

  const getCellularInfo = async () => {
    try {
      const carrierName = await Cellular.getCarrierNameAsync();
      const cellularGeneration = await Cellular.getCellularGenerationAsync();
      const isoCountryCode = await Cellular.getIsoCountryCodeAsync();
      
      return {
        carrier: carrierName,
        generation: cellularGeneration,
        countryCode: isoCountryCode,
      };
    } catch (error) {
      console.warn('Error getting cellular info:', error);
      return null;
    }
  };

  const getSimulatedSignalStrength = (generation) => {
    // Base signal strength based on network generation
    let baseSignal = -75;
    switch (generation) {
      case 5: // 5G
        baseSignal = -60;
        break;
      case 4: // 4G/LTE
        baseSignal = -65;
        break;
      case 3: // 3G
        baseSignal = -80;
        break;
      case 2: // 2G
        baseSignal = -95;
        break;
      default:
        baseSignal = -85;
    }
    
    // Add some realistic variation
    const variation = (Math.random() - 0.5) * 20;
    return Math.round(baseSignal + variation);
  };

  const getSignalDescription = (point) => {
    const timeString = new Date(point.timestamp).toLocaleString();
    const networkType = point.cellularInfo?.generation ? `${point.cellularInfo.generation}G` : 'Unknown';
    const carrier = point.cellularInfo?.carrier || 'Unknown';
    const isReal = point.isRealSignal ? 'Real' : 'Simulated';
    
    return `${isReal} Signal: ${point.signalStrength} dBm\n${networkType} - ${carrier}\n${timeString}`;
  };

  const getSignalColor = (strength) => {
    // More detailed color coding based on signal strength
    if (strength >= -70) {
      return '#00FF00'; // Bright green for excellent signal
    } else if (strength >= -85) {
      return '#FFFF00'; // Yellow for good signal
    } else if (strength >= -100) {
      return '#FF8000'; // Orange for fair signal
    } else {
      return '#FF0000'; // Red for poor signal
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Network Signal Heatmap</Text>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196F3" />
          <Text style={styles.loadingText}>Getting your location...</Text>
        </View>
      </View>
    );
  }

  if (!location) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Network Signal Heatmap</Text>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Unable to get location</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Network Signal Heatmap (Admin)</Text>
      
      {/* Firebase Status and Refresh */}
      <View style={styles.statusContainer}>
        <Text style={styles.statusText}>📡 {firebaseStatus}</Text>
        <TouchableOpacity 
          style={styles.refreshButton}
          onPress={() => {
            console.log('🔄 Manual refresh requested by admin');
            loadStoredSignalData();
          }}
        >
          <Text style={styles.refreshButtonText}>🔄 Refresh</Text>
        </TouchableOpacity>
      </View>
      
      {currentSignal && (
        <View style={styles.currentSignalContainer}>
          <Text style={styles.currentSignalText}>
            Current: {currentSignal.dBm} dBm ({currentSignal.type})
          </Text>
          <Text style={styles.currentSignalSubtext}>
            {currentSignal.carrier}
          </Text>
        </View>
      )}
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        showsUserLocation={true}
        showsMyLocationButton={true}
      >
        {signalData.map((point, index) => {
          const pinColor = getSignalColor(point.signalStrength);
          
          return (
            <Marker
              key={point.id || index}
              coordinate={{
                latitude: point.latitude,
                longitude: point.longitude,
              }}
              pinColor={pinColor}
              title={`Signal: ${point.signalStrength} dBm`}
              description={`${getSignalDescription(point)}\nDevice: ${point.deviceId || 'Unknown'}`}
            />
          );
        })}
      </MapView>
      {/* Signal Strength Legend */}
      <View style={styles.legendContainer}>
        <Text style={styles.legendTitle}>Signal Strength Legend</Text>
        <View style={styles.legendRow}>
          <View style={[styles.legendColor, { backgroundColor: '#00FF00' }]} />
          <Text style={styles.legendText}>Excellent (≥ -70 dBm)</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendColor, { backgroundColor: '#FFFF00' }]} />
          <Text style={styles.legendText}>Good (-70 to -85 dBm)</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendColor, { backgroundColor: '#FF8000' }]} />
          <Text style={styles.legendText}>Fair (-85 to -100 dBm)</Text>
        </View>
        <View style={styles.legendRow}>
          <View style={[styles.legendColor, { backgroundColor: '#FF0000' }]} />
          <Text style={styles.legendText}>Poor (&lt; -100 dBm)</Text>
        </View>
      </View>
      
      <View style={styles.dataInfo}>
        <Text style={styles.dataInfoText}>
          Showing {signalData.length} signal data points
        </Text>
        <Text style={styles.dataInfoSubtext}>
          {signalData.filter(p => p.isRealSignal).length} real measurements, {signalData.filter(p => !p.isRealSignal).length} simulated
        </Text>
        <Text style={styles.dataInfoSubtext}>
          Last updated: {signalData.length > 0 ? new Date().toLocaleTimeString() : 'Never'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  map: {
    height: 300,
    borderRadius: 8,
  },
  loadingContainer: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    height: 300,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#f44336',
  },
  currentSignalContainer: {
    backgroundColor: '#e3f2fd',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  currentSignalText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1976d2',
  },
  currentSignalSubtext: {
    fontSize: 12,
    color: '#1976d2',
    marginTop: 2,
  },
  statusContainer: {
    backgroundColor: '#fff3e0',
    padding: 8,
    borderRadius: 6,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f57c00',
  },
  refreshButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  legendContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 10,
    margin: 10,
    borderRadius: 8,
    position: 'absolute',
    top: 80,
    left: 10,
    zIndex: 1000,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  legendTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  legendText: {
    fontSize: 12,
    color: '#333',
  },
  dataInfo: {
    backgroundColor: '#f5f5f5',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  dataInfoText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  dataInfoSubtext: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
});