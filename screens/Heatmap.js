import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

export default function Heatmap() {
  const signalData = [
    // Replace with real signal data
    { id: 1, latitude: 37.78825, longitude: -122.4324, signalStrength: -65 },
    { id: 2, latitude: 37.78925, longitude: -122.4334, signalStrength: -80 },
  ];

  const getSignalColor = (strength) => {
    if (strength > -60) return 'green';
    if (strength > -80) return 'orange';
    return 'red';
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Heatmap</Text>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: 37.78825,
          longitude: -122.4324,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        {signalData.map((point) => (
          <Marker
            key={point.id}
            coordinate={{
              latitude: point.latitude,
              longitude: point.longitude,
            }}
            pinColor={getSignalColor(point.signalStrength)}
          />
        ))}
      </MapView>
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
  },
  map: {
    height: 300,
    borderRadius: 8,
  },
});