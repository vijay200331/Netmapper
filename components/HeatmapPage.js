import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MapView, { Heatmap, PROVIDER_GOOGLE } from 'react-native-maps';

export default function HeatmapPage() {
  // Example signal strength data (replace with real data)
  const signalData = [
    { latitude: 37.78825, longitude: -122.4324, weight: 1 },
    { latitude: 37.78925, longitude: -122.4334, weight: 0.8 },
    { latitude: 37.78725, longitude: -122.4314, weight: 0.6 },
    { latitude: 37.78625, longitude: -122.4304, weight: 0.4 },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Heatmap</Text>
      <MapView
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: 37.78825,
          longitude: -122.4324,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        <Heatmap
          points={signalData}
          opacity={0.7}
          radius={50}
          gradient={{
            colors: ['green', 'yellow', 'red'],
            startPoints: [0.1, 0.5, 1],
            colorMapSize: 256,
          }}
        />
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  map: {
    flex: 1,
    borderRadius: 10,
  },
});