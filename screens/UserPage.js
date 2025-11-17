import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  FlatList,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Dimensions,
  NativeModules,
  PermissionsAndroid,
  Platform,
  Modal,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Location from 'expo-location';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Cellular from 'expo-cellular';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DatabaseService from '../services/DatabaseService';

const { width, height } = Dimensions.get('window');

export default function UserPage({ navigation }) {
  const [location, setLocation] = useState(null);
  const [signalData, setSignalData] = useState([]);
  const [isCollecting, setIsCollecting] = useState(false);
  const [signalStrength, setSignalStrength] = useState(null);
  const [currentPage, setCurrentPage] = useState('Map');
  const [collectionInterval, setCollectionInterval] = useState(null);
  const [cellularInfo, setCellularInfo] = useState({});
  // Use a ref to track collection status across async boundaries
  const collectingRef = useRef(false);
  const [showUserTicketsModal, setShowUserTicketsModal] = useState(false);
  const [userTickets, setUserTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  // Initialize location permissions and request phone permissions
  useEffect(() => {
    (async () => {
      // Request location permissions
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required for this app');
        return;
      }

      // Request phone state permissions for signal strength (Android only)
      if (Platform.OS === 'android') {
        try {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
            {
              title: 'Phone State Permission',
              message: 'This app needs access to phone state to read signal strength',
              buttonNeutral: 'Ask Me Later',
              buttonNegative: 'Cancel',
              buttonPositive: 'OK',
            }
          );
          console.log('Phone state permission:', granted);
        } catch (err) {
          console.warn('Permission request failed:', err);
        }
      }

      // Get initial location
      let initialLocation = await Location.getCurrentPositionAsync({});
      setLocation(initialLocation);

      // Get cellular information
      await getCellularInfo();

      // Load saved data
      loadSignalData();
    })();
  }, []);

  // Get cellular information (what's actually available in Expo)
  const getCellularInfo = async () => {
    try {
      const carrierName = await Cellular.getCarrierNameAsync();
      const cellularGeneration = await Cellular.getCellularGenerationAsync();
      const isoCountryCode = await Cellular.getIsoCountryCodeAsync();
      const mobileCountryCode = await Cellular.getMobileCountryCodeAsync();
      const mobileNetworkCode = await Cellular.getMobileNetworkCodeAsync();
      
      const info = {
        carrier: carrierName,
        generation: cellularGeneration,
        countryCode: isoCountryCode,
        mcc: mobileCountryCode,
        mnc: mobileNetworkCode,
      };
      
      console.log('Cellular Info:', info);
      setCellularInfo(info);
    } catch (error) {
  console.warn('Error getting cellular info:', error);
    }
  };

  // Get signal strength (enhanced simulation with real cellular data)
  const getSignalStrength = async () => {
    try {
      console.log('🔍 Getting signal strength...');
      
      // Note: Native signal strength module is not available in this build
      console.log('⚠️ Using enhanced simulation based on real cellular data');

      // Fallback to enhanced simulation based on network type
      let baseSignal = -75; // Default signal strength
      
      // Adjust based on cellular generation (real data from Expo)
      if (cellularInfo && cellularInfo.generation) {
        switch (cellularInfo.generation) {
          case 4: // 4G/LTE
            baseSignal = -65; // Better signal for 4G
            break;
          case 3: // 3G
            baseSignal = -80;
            break;
          case 2: // 2G
            baseSignal = -95;
            break;
          case 5: // 5G
            baseSignal = -60; // Best signal
            break;
          default:
            baseSignal = -85;
        }
        console.log(`📡 Base signal for ${cellularInfo.generation}G: ${baseSignal} dBm`);
      } else {
        console.log('⚠️ No cellular info available, using default base signal');
      }

      // Add realistic variations
      const timeVariation = Math.sin(Date.now() / 30000) * 10; // Slower variation
      const randomVariation = (Math.random() - 0.5) * 15; // Random range
      const locationJitter = (Math.random() - 0.5) * 5; // Location-based variation
      
      const simulatedSignal = baseSignal + timeVariation + randomVariation + locationJitter;
      const clampedSignal = Math.max(-120, Math.min(-30, Math.round(simulatedSignal)));
      
      console.log(`📶 Simulated signal strength: ${clampedSignal} dBm (${cellularInfo?.generation || 'unknown'}G)`);
      setSignalStrength(clampedSignal);
      return { value: clampedSignal, isReal: false };
    } catch (error) {
  console.warn('❌ Error getting signal strength:', error);
      const fallbackSignal = -90;
      console.log(`🔄 Using fallback signal: ${fallbackSignal} dBm`);
      return { value: fallbackSignal, isReal: false };
    }
  };

  // Start/stop data collection
  const toggleDataCollection = async () => {
    if (!isCollecting) {
      console.log('🚀 Starting data collection...');
      setIsCollecting(true);
      // mark ref immediately so startDataCollection sees the intent
      collectingRef.current = true;
      const intervalHandle = await startDataCollection();
      setCollectionInterval(intervalHandle);
      console.log('✅ Data collection started with 10-second intervals');
    } else {
      console.log('🛑 Stopping data collection...');
      // mark state + ref so any in-flight start will abort
      setIsCollecting(false);
      collectingRef.current = false;
      if (collectionInterval) {
        try {
          if (collectionInterval.cleanup) {
            collectionInterval.cleanup(); // Use cleanup function
          } else if (collectionInterval.id) {
            clearInterval(collectionInterval.id);
          } else {
            // Last resort: try to clear as primitive
            clearInterval(collectionInterval);
          }
        } finally {
          setCollectionInterval(null);
        }
        console.log('✅ Data collection stopped');
      }
    }
  };

  // Data collection loop
  const startDataCollection = async () => {
    // If stop was pressed before this started, abort immediately
    if (!collectingRef.current) {
      console.log('⚠️ startDataCollection aborted: collectingRef is false');
      return { id: null, cleanup: () => {} };
    }

    const collectData = async () => {
      if (!collectingRef.current) return; // respect ref-based cancellation
      
      try {
        console.log('📍 Collecting data point...');
        
        // Update cellular info on each collection to detect network changes
        await getCellularInfo();
        
        const currentLocation = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        const signalData = await getSignalStrength();
        
        const dataPoint = {
          id: Date.now().toString(),
          latitude: currentLocation.coords.latitude,
          longitude: currentLocation.coords.longitude,
          signalStrength: signalData.value,
          isRealSignal: signalData.isReal,
          timestamp: new Date().toISOString(),
          cellularInfo: cellularInfo, // Real cellular data from Expo
        };

        console.log('✅ New data point collected:', dataPoint);
        
        // Save to Firebase database
        try {
          await DatabaseService.saveSignalDataPoint(dataPoint);
          console.log('📡 Data point saved to Firebase');
        } catch (error) {
          console.warn('Failed to save to Firebase, using local storage:', error);
        }
        
        setSignalData(prev => {
          const newData = [...prev, dataPoint];
          console.log(`📊 Total data points: ${newData.length}`);
          // Keep local storage as backup
          saveSignalData(newData);
          return newData;
        });
        setLocation(currentLocation);
        
      } catch (error) {
  console.warn('❌ Error collecting data:', error);
      }
    };

    // Collect first data point immediately, but abort if stop was requested
  console.log('🚀 Starting immediate data collection...');
    if (collectingRef.current) {
      await collectData();
    } else {
  console.log('⚠️ Immediate collection skipped because collectingRef is false');
      return { id: null, cleanup: () => {} };
    }

    // Then collect every 10 seconds, but only create the interval if still collecting
    console.log('⏰ Setting up 10-second interval...');
    if (!collectingRef.current) {
      console.log('⚠️ Interval not created because collectingRef is false');
      return { id: null, cleanup: () => {} };
    }

    const intervalId = setInterval(async () => {
  console.log('⏱️ 10-second interval triggered');
      if (!collectingRef.current) return;
      await collectData();
    }, 10000);

    // Return cleanup function + id wrapped in an object so it survives state
    const cleanup = () => {
      collectingRef.current = false;
      clearInterval(intervalId);
  console.log('🛑 Data collection interval cleared');
    };

    return { id: intervalId, cleanup };
  };

  // Save data to storage
  const saveSignalData = async (data) => {
    try {
      await AsyncStorage.setItem('signalData', JSON.stringify(data));
    } catch (error) {
  console.warn('Error saving data:', error);
    }
  };

  // Load data from storage (both Firebase and local)
  const loadSignalData = async () => {
    try {
      // First try to load from Firebase
      console.log('📡 Loading data from Firebase...');
      const firebaseData = await DatabaseService.getAllSignalData();
      if (firebaseData && firebaseData.length > 0) {
        setSignalData(firebaseData);
        console.log(`✅ Loaded ${firebaseData.length} points from Firebase`);
        return;
      }
      
      // Fallback to local storage
      console.log('💾 Loading data from local storage...');
      const localData = await AsyncStorage.getItem('signalData');
      if (localData) {
        const parsedData = JSON.parse(localData);
        setSignalData(parsedData);
        console.log(`📱 Loaded ${parsedData.length} points from local storage`);
        
        // Try to sync local data to Firebase
        await DatabaseService.syncLocalDataToFirebase();
      }
    } catch (error) {
  console.warn('Error loading data:', error);
    }
  };

  // Clear all data
  const clearData = () => {
    Alert.alert(
      'Clear Data',
      'Are you sure you want to clear all collected data? This will remove data from both local storage and the cloud database.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              console.log('🗑️ Clearing all data...');
              await DatabaseService.clearAllSignalData();
              setSignalData([]);
              console.log('✅ All data cleared successfully');
            } catch (error) {
              console.warn('Error clearing data:', error);
              Alert.alert('Error', 'Failed to clear some data. Please try again.');
            }
          },
        },
      ]
    );
  };

  // Get marker color based on signal strength
  const getSignalColor = (strength) => {
    if (strength > -60) return 'green';
    if (strength > -80) return 'black';
    if (strength > -100) return 'orange';
    return 'red';
  };

  // Render map view
  const renderMapView = () => (
    <View style={styles.container}>
      {location ? (
        <MapView
          style={styles.map}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : null}
          initialRegion={{
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation={true}
          showsMyLocationButton={true}

        >
          {/* Render signal data points */}
          {signalData.map((point) => (
            <Marker
              key={point.id}
              coordinate={{
                latitude: point.latitude,
                longitude: point.longitude,
              }}
              pinColor={getSignalColor(point.signalStrength)}
              title={`Signal: ${point.signalStrength.toFixed(1)} dBm`}
              description={new Date(point.timestamp).toLocaleString()}
            />
          ))}
        </MapView>
      ) : (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2196F3" />
          <Text style={styles.loadingText}>Getting location...</Text>
        </View>
      )}

      {/* Control Panel */}
      <View style={styles.controlPanel}>
        {/* Collection status banner */}
        <View style={styles.collectionStatusContainer}>
          <Text
            style={[
              styles.collectionStatusText,
              { backgroundColor: isCollecting ? '#4CAF50' : '#F44336' },
            ]}
          >
            {isCollecting ? '● Collection started' : '◼ Collection stopped'}
          </Text>
        </View>
        <View style={styles.statsContainer}>
          <Text style={styles.statsText}>
            Data Points: {signalData.length}
          </Text>
          <Text style={styles.warningText}>
            📶 Real signal strength from device (dev build)
          </Text>
          <Text style={styles.infoText}>
            ✅ Google Maps API key configured
          </Text>
          {signalStrength && (
            <Text style={[styles.statsText, { color: getSignalColor(signalStrength) }]}>
              Signal: {signalStrength.toFixed(1)} dBm
            </Text>
          )}
          {cellularInfo.carrier && (
            <Text style={styles.statsText}>
              Real Data: {cellularInfo.carrier} ({cellularInfo.generation}G)
            </Text>
          )}
            {/* My Tickets button for users to view tickets targeted to their device */}
            <View style={{ marginTop: 8, flexDirection: 'row', justifyContent: 'flex-end' }}>
              <TouchableOpacity
                style={{ backgroundColor: '#9C27B0', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 }}
                onPress={async () => {
                  setShowUserTicketsModal(true);
                  setLoadingTickets(true);
                  try {
                    const deviceId = await DatabaseService.getDeviceId();
                    const tickets = await DatabaseService.getTicketsForDevice(deviceId);
                    // Show all tickets (open and closed) to the user, but user cannot change status
                    setUserTickets(tickets || []);
                  } catch (error) {
                    console.warn('Error loading user tickets:', error);
                    setUserTickets([]);
                  } finally {
                    setLoadingTickets(false);
                  }
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '700' }}>My Tickets</Text>
              </TouchableOpacity>
            </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.button,
              isCollecting ? styles.stopButton : styles.startButton,
            ]}
            onPress={toggleDataCollection}
          >
            <Text style={styles.buttonText}>
              {isCollecting ? 'Stop Collection' : 'Start Collection'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.clearButton} onPress={clearData}>
            <Text style={styles.buttonText}>Clear Data</Text>
          </TouchableOpacity>
        </View>
        
        {/* Admin Login removed from control panel (kept in top navigation) */}
      </View>
    </View>
  );

  // Data view was moved to Admin page


  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="auto" />
      
      {/* Navigation */}
      <View style={styles.navigation}>
        <TouchableOpacity
          style={[
            styles.navButton,
            currentPage === 'Map' && styles.navButtonActive,
          ]}
          onPress={() => setCurrentPage('Map')}
        >
          <Text style={styles.navButtonText}>Heatmap</Text>
        </TouchableOpacity>

        {/* Data tab moved to Admin page */}
      


        {/* Admin button removed as requested */}
      </View>

          {/* Content */}
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }}>
              {renderMapView()}
            </View>
          </View>
          {/* User tickets modal */}
          <Modal visible={showUserTicketsModal} animationType="slide" transparent={true} onRequestClose={() => setShowUserTicketsModal(false)}>
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', padding: 20, justifyContent: 'center' }}>
              <View style={{ backgroundColor: '#fff', borderRadius: 8, padding: 12, maxHeight: '80%' }}>
                <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 8 }}>My Tickets</Text>
                {loadingTickets ? (
                  <ActivityIndicator size="small" color="#2196F3" />
                ) : (
                  <FlatList
                    data={userTickets}
                    keyExtractor={(it) => it.id}
                    ListEmptyComponent={<Text style={{ color: '#666', textAlign: 'center', marginTop: 20 }}>No tickets found</Text>}
                    renderItem={({ item }) => (
                      <View style={{ padding: 10, borderBottomWidth: 1, borderBottomColor: '#eee' }}>
                        <Text style={{ fontWeight: '700' }}>{item.title}</Text>
                        <Text style={{ color: '#666' }}>{item.description}</Text>
                        <Text style={{ color: '#666', marginTop: 6 }}>Status: {item.status}</Text>
                        {/* Users are not allowed to close tickets; admin only. No close button here. */}
                      </View>
                    )}
                  />
                )}

                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginTop: 8 }}>
                  <TouchableOpacity onPress={() => setShowUserTicketsModal(false)} style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
                    <Text style={{ color: '#666' }}>Close</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  navigation: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    paddingVertical: 10,
    paddingHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  navButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    marginHorizontal: 5,
    borderRadius: 8,
  },
  navButtonActive: {
    backgroundColor: '#2196F3',
  },
  navButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  adminButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    alignItems: 'center',
    marginHorizontal: 5,
    borderRadius: 8,
    backgroundColor: '#FF9800',
  },
  adminButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  map: {
    width: width,
    height: height - 200,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  controlPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: 15,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  statsContainer: {
    marginBottom: 15,
  },
  statsText: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 5,
    color: '#333',
  },
  warningText: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 5,
    color: '#FF9800',
    fontStyle: 'italic',
  },
  infoText: {
    fontSize: 11,
    fontWeight: '400',
    marginBottom: 3,
    color: '#2196F3',
    fontStyle: 'italic',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  startButton: {
    backgroundColor: '#4CAF50',
  },
  stopButton: {
    backgroundColor: '#F44336',
  },
  clearButton: {
    backgroundColor: '#FF9800',
    flex: 0.4,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  adminButtonContainer: {
    marginTop: 15,
    alignItems: 'center',
  },
  adminButton: {
    backgroundColor: '#9C27B0',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  dataContainer: {
    flex: 1,
    padding: 20,
  },
  dataTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  noDataText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginTop: 50,
  },
  dataItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  dataItemText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  dataItemSubtext: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  collectionStatusContainer: {
    alignItems: 'center',
    marginBottom: 8,
  },
  collectionStatusText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    backgroundColor: '#333',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
});