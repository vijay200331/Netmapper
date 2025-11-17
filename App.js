// import React, { useState, useEffect } from 'react';
// import {
//   View,
//   Text,
//   StyleSheet,
//   TouchableOpacity,
//   Alert,
//   ScrollView,
//   SafeAreaView,
//   ActivityIndicator,
//   Dimensions,
//   NativeModules,
//   PermissionsAndroid,
//   Platform,
// } from 'react-native';
// import { StatusBar } from 'expo-status-bar';
// import * as Location from 'expo-location';
// import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
// import * as Cellular from 'expo-cellular';
// import AsyncStorage from '@react-native-async-storage/async-storage';

// const { width, height } = Dimensions.get('window');

// export default function App() {
//   const [location, setLocation] = useState(null);
//   const [signalData, setSignalData] = useState([]);
//   const [isCollecting, setIsCollecting] = useState(false);
//   const [signalStrength, setSignalStrength] = useState(null);
//   const [currentPage, setCurrentPage] = useState('Map');
//   const [collectionInterval, setCollectionInterval] = useState(null);
//   const [cellularInfo, setCellularInfo] = useState({});

//   // Initialize location permissions and request phone permissions
//   useEffect(() => {
//     (async () => {
//       // Request location permissions
//       let { status } = await Location.requestForegroundPermissionsAsync();
//       if (status !== 'granted') {
//         Alert.alert('Permission denied', 'Location permission is required for this app');
//         return;
//       }

//       // Request phone state permissions for signal strength (Android only)
//       if (Platform.OS === 'android') {
//         try {
//           const granted = await PermissionsAndroid.request(
//             PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
//             {
//               title: 'Phone State Permission',
//               message: 'This app needs access to phone state to read signal strength',
//               buttonNeutral: 'Ask Me Later',
//               buttonNegative: 'Cancel',
//               buttonPositive: 'OK',
//             }
//           );
//           console.log('Phone state permission:', granted);
//         } catch (err) {
//           console.warn('Permission request failed:', err);
//         }
//       }

//       // Get initial location
//       let initialLocation = await Location.getCurrentPositionAsync({});
//       setLocation(initialLocation);

//       // Get cellular information
//       await getCellularInfo();

//       // Load saved data
//       loadSignalData();
//     })();
//   }, []);

//   // Get cellular information (what's actually available in Expo)
//   const getCellularInfo = async () => {
//     try {
//       const carrierName = await Cellular.getCarrierNameAsync();
//       const cellularGeneration = await Cellular.getCellularGenerationAsync();
//       const isoCountryCode = await Cellular.getIsoCountryCodeAsync();
//       const mobileCountryCode = await Cellular.getMobileCountryCodeAsync();
//       const mobileNetworkCode = await Cellular.getMobileNetworkCodeAsync();
      
//       const info = {
//         carrier: carrierName,
//         generation: cellularGeneration,
//         countryCode: isoCountryCode,
//         mcc: mobileCountryCode,
//         mnc: mobileNetworkCode,
//       };
      
//       console.log('Cellular Info:', info);
//       setCellularInfo(info);
//     } catch (error) {
//       console.error('Error getting cellular info:', error);
//     }
//   };

//   // Get signal strength (now with real data attempt)
//   const getSignalStrength = async () => {
//     try {
//       console.log('🔍 Getting signal strength...');
      
//       // First, try to get real signal strength (development build only)
//       if (Platform.OS === 'android' && NativeModules.TelephonyManager) {
//         try {
//           const realSignalData = await NativeModules.TelephonyManager.getSignalStrength();
//           if (realSignalData && realSignalData.dBm !== undefined) {
//             console.log('🎉 REAL signal strength:', realSignalData.dBm, 'dBm');
//             setSignalStrength(realSignalData.dBm);
//             return { value: realSignalData.dBm, isReal: true };
//           }
//         } catch (error) {
//           console.log('⚠️ Native signal strength not available:', error.message);
//         }
//       }

//       // Fallback to enhanced simulation based on network type
//       let baseSignal = -75; // Default signal strength
      
//       // Adjust based on cellular generation (real data from Expo)
//       if (cellularInfo && cellularInfo.generation) {
//         switch (cellularInfo.generation) {
//           case 4: // 4G/LTE
//             baseSignal = -65; // Better signal for 4G
//             break;
//           case 3: // 3G
//             baseSignal = -80;
//             break;
//           case 2: // 2G
//             baseSignal = -95;
//             break;
//           case 5: // 5G
//             baseSignal = -60; // Best signal
//             break;
//           default:
//             baseSignal = -85;
//         }
//         console.log(`📡 Base signal for ${cellularInfo.generation}G: ${baseSignal} dBm`);
//       } else {
//         console.log('⚠️ No cellular info available, using default base signal');
//       }

//       // Add realistic variations
//       const timeVariation = Math.sin(Date.now() / 30000) * 10; // Slower variation
//       const randomVariation = (Math.random() - 0.5) * 15; // Random range
//       const locationJitter = (Math.random() - 0.5) * 5; // Location-based variation
      
//       const simulatedSignal = baseSignal + timeVariation + randomVariation + locationJitter;
//       const clampedSignal = Math.max(-120, Math.min(-30, Math.round(simulatedSignal)));
      
//       console.log(`📶 Simulated signal strength: ${clampedSignal} dBm (${cellularInfo?.generation || 'unknown'}G)`);
//       setSignalStrength(clampedSignal);
//       return { value: clampedSignal, isReal: false };
//     } catch (error) {
//       console.error('❌ Error getting signal strength:', error);
//       const fallbackSignal = -90;
//       console.log(`🔄 Using fallback signal: ${fallbackSignal} dBm`);
//       return { value: fallbackSignal, isReal: false };
//     }
//   };

//   // Start/stop data collection
//   const toggleDataCollection = async () => {
//     if (!isCollecting) {
//       console.log('🚀 Starting data collection...');
//       setIsCollecting(true);
//       const interval = await startDataCollection();
//       setCollectionInterval(interval);
//       console.log('✅ Data collection started with 10-second intervals');
//     } else {
//       console.log('🛑 Stopping data collection...');
//       setIsCollecting(false);
//       if (collectionInterval) {
//         if (collectionInterval.cleanup) {
//           collectionInterval.cleanup(); // Use cleanup function if available
//         } else {
//           clearInterval(collectionInterval); // Fallback to regular clear
//         }
//         setCollectionInterval(null);
//         console.log('✅ Data collection stopped');
//       }
//     }
//   };

//   // Data collection loop
//   const startDataCollection = async () => {
//     let collecting = true; // Local variable to track collection state
    
//     const collectData = async () => {
//       if (!collecting) return; // Use local variable instead of state
      
//       try {
//         console.log('📍 Collecting data point...');
        
//         // Update cellular info on each collection to detect network changes
//         await getCellularInfo();
        
//         const currentLocation = await Location.getCurrentPositionAsync({
//           accuracy: Location.Accuracy.High,
//         });
//         const signalData = await getSignalStrength();
        
//         const dataPoint = {
//           id: Date.now().toString(),
//           latitude: currentLocation.coords.latitude,
//           longitude: currentLocation.coords.longitude,
//           signalStrength: signalData.value,
//           isRealSignal: signalData.isReal,
//           timestamp: new Date().toISOString(),
//           cellularInfo: cellularInfo, // Real cellular data from Expo
//         };

//         console.log('✅ New data point collected:', dataPoint);
        
//         setSignalData(prev => {
//           const newData = [...prev, dataPoint];
//           console.log(`📊 Total data points: ${newData.length}`);
//           saveSignalData(newData);
//           return newData;
//         });
//         setLocation(currentLocation);
        
//       } catch (error) {
//         console.error('❌ Error collecting data:', error);
//       }
//     };

//     // Collect first data point immediately
//     console.log('🚀 Starting immediate data collection...');
//     await collectData();
    
//     // Then collect every 10 seconds
//     console.log('⏰ Setting up 10-second interval...');
//     const interval = setInterval(async () => {
//       console.log('⏱️ 10-second interval triggered');
//       await collectData();
//     }, 10000);
    
//     // Return cleanup function
//     const cleanup = () => {
//       collecting = false;
//       clearInterval(interval);
//       console.log('🛑 Data collection interval cleared');
//     };
    
//     // Store cleanup function for later use
//     interval.cleanup = cleanup;
    
//     return interval;
//   };

//   // Save data to storage
//   const saveSignalData = async (data) => {
//     try {
//       await AsyncStorage.setItem('signalData', JSON.stringify(data));
//     } catch (error) {
//       console.error('Error saving data:', error);
//     }
//   };

//   // Load data from storage
//   const loadSignalData = async () => {
//     try {
//       const data = await AsyncStorage.getItem('signalData');
//       if (data) {
//         setSignalData(JSON.parse(data));
//       }
//     } catch (error) {
//       console.error('Error loading data:', error);
//     }
//   };

//   // Clear all data
//   const clearData = () => {
//     Alert.alert(
//       'Clear Data',
//       'Are you sure you want to clear all collected data?',
//       [
//         { text: 'Cancel', style: 'cancel' },
//         {
//           text: 'Clear',
//           style: 'destructive',
//           onPress: async () => {
//             console.log('Clearing all data...');
//             setSignalData([]);
//             await AsyncStorage.removeItem('signalData');
//           },
//         },
//       ]
//     );
//   };

//   // Get marker color based on signal strength
//   const getSignalColor = (strength) => {
//     if (strength > -60) return 'green';
//     if (strength > -80) return 'black';
//     if (strength > -100) return 'orange';
//     return 'red';
//   };

//   // Render map view
//   const renderMapView = () => (
//     <View style={styles.container}>
//       {location ? (
//         <MapView
//           style={styles.map}
//           provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : null}
//           initialRegion={{
//             latitude: location.coords.latitude,
//             longitude: location.coords.longitude,
//             latitudeDelta: 0.01,
//             longitudeDelta: 0.01,
//           }}
//           showsUserLocation={true}
//           showsMyLocationButton={true}

//         >
//           {/* Render signal data points */}
//           {signalData.map((point) => (
//             <Marker
//               key={point.id}
//               coordinate={{
//                 latitude: point.latitude,
//                 longitude: point.longitude,
//               }}
//               pinColor={getSignalColor(point.signalStrength)}
//               title={`Signal: ${point.signalStrength.toFixed(1)} dBm`}
//               description={new Date(point.timestamp).toLocaleString()}
//             />
//           ))}
//         </MapView>
//       ) : (
//         <View style={styles.loadingContainer}>
//           <ActivityIndicator size="large" color="#2196F3" />
//           <Text style={styles.loadingText}>Getting location...</Text>
//         </View>
//       )}

//       {/* Control Panel */}
//       <View style={styles.controlPanel}>
//         <View style={styles.statsContainer}>
//           <Text style={styles.statsText}>
//             Data Points: {signalData.length}
//           </Text>
//           <Text style={styles.warningText}>
//             📶 Real signal strength from device (dev build)
//           </Text>
//           <Text style={styles.infoText}>
//             ✅ Google Maps API key configured
//           </Text>
//           {signalStrength && (
//             <Text style={[styles.statsText, { color: getSignalColor(signalStrength) }]}>
//               Signal: {signalStrength.toFixed(1)} dBm
//             </Text>
//           )}
//           {cellularInfo.carrier && (
//             <Text style={styles.statsText}>
//               Real Data: {cellularInfo.carrier} ({cellularInfo.generation}G)
//             </Text>
//           )}
//         </View>

//         <View style={styles.buttonContainer}>
//           <TouchableOpacity
//             style={[
//               styles.button,
//               isCollecting ? styles.stopButton : styles.startButton,
//             ]}
//             onPress={toggleDataCollection}
//           >
//             <Text style={styles.buttonText}>
//               {isCollecting ? 'Stop Collection' : 'Start Collection'}
//             </Text>
//           </TouchableOpacity>

//           <TouchableOpacity style={styles.clearButton} onPress={clearData}>
//             <Text style={styles.buttonText}>Clear Data</Text>
//           </TouchableOpacity>
//         </View>
//       </View>
//     </View>
//   );

//   // Render data list view
//   const renderDataView = () => (
//     <ScrollView style={styles.dataContainer}>
//       <Text style={styles.dataTitle}>Collected Signal Data</Text>
//       {signalData.length === 0 ? (
//         <Text style={styles.noDataText}>No data collected yet</Text>
//       ) : (
//         signalData.map((point) => (
//           <View key={point.id} style={styles.dataItem}>
//             <Text style={styles.dataItemText}>
//               📶 Real Signal: {point.signalStrength.toFixed(1)} dBm
//             </Text>
//             <Text style={styles.dataItemSubtext}>
//               Location: {point.latitude.toFixed(6)}, {point.longitude.toFixed(6)}
//             </Text>
//             <Text style={styles.dataItemSubtext}>
//               Time: {new Date(point.timestamp).toLocaleString()}
//             </Text>
//             {point.cellularInfo && point.cellularInfo.carrier && (
//               <Text style={styles.dataItemSubtext}>
//                 Real: {point.cellularInfo.carrier} ({point.cellularInfo.generation}G)
//               </Text>
//             )}
//           </View>
//         ))
//       )}
//     </ScrollView>
//   );

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar style="auto" />
      
//       {/* Navigation */}
//       <View style={styles.navigation}>
//         <TouchableOpacity
//           style={[
//             styles.navButton,
//             currentPage === 'Map' && styles.navButtonActive,
//           ]}
//           onPress={() => setCurrentPage('Map')}
//         >
//           <Text style={styles.navButtonText}>Heatmap</Text>
//         </TouchableOpacity>
        
//         <TouchableOpacity
//           style={[
//             styles.navButton,
//             currentPage === 'Data' && styles.navButtonActive,
//           ]}
//           onPress={() => setCurrentPage('Data')}
//         >
//           <Text style={styles.navButtonText}>Data List</Text>
//         </TouchableOpacity>
//       </View>

//       {/* Content */}
//       {currentPage === 'Map' ? renderMapView() : renderDataView()}
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#f5f5f5',
//   },
//   navigation: {
//     flexDirection: 'row',
//     backgroundColor: '#fff',
//     paddingVertical: 10,
//     paddingHorizontal: 20,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 3,
//   },
//   navButton: {
//     flex: 1,
//     paddingVertical: 12,
//     alignItems: 'center',
//     marginHorizontal: 5,
//     borderRadius: 8,
//   },
//   navButtonActive: {
//     backgroundColor: '#2196F3',
//   },
//   navButtonText: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: '#333',
//   },
//   map: {
//     width: width,
//     height: height - 200,
//   },
//   loadingContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   loadingText: {
//     marginTop: 10,
//     fontSize: 16,
//     color: '#666',
//   },
//   controlPanel: {
//     position: 'absolute',
//     bottom: 0,
//     left: 0,
//     right: 0,
//     backgroundColor: '#fff',
//     padding: 15,
//     borderTopLeftRadius: 20,
//     borderTopRightRadius: 20,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: -2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 4,
//     elevation: 5,
//   },
//   statsContainer: {
//     marginBottom: 15,
//   },
//   statsText: {
//     fontSize: 14,
//     fontWeight: '600',
//     marginBottom: 5,
//     color: '#333',
//   },
//   warningText: {
//     fontSize: 12,
//     fontWeight: '500',
//     marginBottom: 5,
//     color: '#FF9800',
//     fontStyle: 'italic',
//   },
//   infoText: {
//     fontSize: 11,
//     fontWeight: '400',
//     marginBottom: 3,
//     color: '#2196F3',
//     fontStyle: 'italic',
//   },
//   buttonContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//   },
//   button: {
//     flex: 1,
//     paddingVertical: 12,
//     paddingHorizontal: 20,
//     borderRadius: 8,
//     marginHorizontal: 5,
//     alignItems: 'center',
//   },
//   startButton: {
//     backgroundColor: '#4CAF50',
//   },
//   stopButton: {
//     backgroundColor: '#F44336',
//   },
//   clearButton: {
//     backgroundColor: '#FF9800',
//     flex: 0.4,
//     paddingVertical: 12,
//     paddingHorizontal: 20,
//     borderRadius: 8,
//     marginHorizontal: 5,
//     alignItems: 'center',
//   },
//   buttonText: {
//     color: '#fff',
//     fontSize: 16,
//     fontWeight: '600',
//   },
//   dataContainer: {
//     flex: 1,
//     padding: 20,
//   },
//   dataTitle: {
//     fontSize: 24,
//     fontWeight: 'bold',
//     marginBottom: 20,
//     color: '#333',
//   },
//   noDataText: {
//     fontSize: 16,
//     color: '#666',
//     textAlign: 'center',
//     marginTop: 50,
//   },
//   dataItem: {
//     backgroundColor: '#fff',
//     padding: 15,
//     borderRadius: 8,
//     marginBottom: 10,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.1,
//     shadowRadius: 2,
//     elevation: 2,
//   },
//   dataItemText: {
//     fontSize: 16,
//     fontWeight: '600',
//     color: '#333',
//     marginBottom: 5,
//   },
//   dataItemSubtext: {
//     fontSize: 14,
//     color: '#666',
//     marginBottom: 2,
//   },
// });

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import LoginPage from './screens/LoginPageFixed';
import AdminPage from './screens/AdminPage';
import UserPage from './screens/UserPage';
import SignupPage from './screens/SignupPage';

const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
  <Stack.Navigator initialRouteName="Login">
        <Stack.Screen 
          name="User" 
          component={UserPage} 
          options={{ title: 'Network Monitor' }}
        />
        <Stack.Screen 
          name="Login" 
          component={LoginPage} 
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Signup"
          component={SignupPage}
          options={{ title: 'Signup' }}
        />
        <Stack.Screen 
          name="Admin" 
          component={AdminPage} 
          options={{ title: 'Admin Dashboard' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}