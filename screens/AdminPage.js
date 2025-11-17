import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Alert, Modal, TextInput } from 'react-native';
import Heatmap from '../components/Heatmap';
import TicketList from '../components/TicketList';
import DatabaseService from '../services/DatabaseService';



export default function AdminPage({ navigation }) {
  const [currentTab, setCurrentTab] = useState('Heatmap');
  const [signalData, setSignalData] = useState([]);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [modalDataItem, setModalDataItem] = useState(null);
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDescription, setTicketDescription] = useState('');
  const [ticketDeviceId, setTicketDeviceId] = useState('');

  useEffect(() => {
    console.log('🏢 AdminPage: Component mounted and useEffect triggered');
    loadSignalData();
  }, []);

  console.log('🏢 AdminPage: Component rendering...');

  const loadSignalData = async () => {
    try {
      const data = await DatabaseService.getAllSignalData();
      setSignalData(data || []);
    } catch (error) {
      console.warn('Error loading signal data in admin:', error);
      setSignalData([]);
    }
  };

  const renderDataView = () => (
    <View style={{ flex: 1, padding: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
        <Text style={{ fontSize: 16, fontWeight: '700' }}>Collected Data ({signalData.length})</Text>
        <TouchableOpacity
          style={{ backgroundColor: '#2196F3', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 }}
          onPress={async () => {
            await loadSignalData();
            Alert.alert('Refreshed', 'Data list refreshed');
          }}
        >
          <Text style={{ color: '#fff', fontWeight: '700' }}>Refresh</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={signalData}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={{ padding: 10, backgroundColor: '#fff', borderRadius: 8, marginBottom: 8 }}>
            <Text style={{ fontWeight: '700' }}>{`Signal: ${item.signalStrength}`}</Text>
            <Text style={{ color: '#666' }}>{`Time: ${item.timestamp ? new Date(item.timestamp).toLocaleString() : ''}`}</Text>
            <Text style={{ color: '#666' }}>{`Lat: ${item.latitude?.toFixed ? item.latitude.toFixed(5) : item.latitude}, Lon: ${item.longitude?.toFixed ? item.longitude.toFixed(5) : item.longitude}`}</Text>
            {item.cellularInfo && (
              <Text style={{ color: '#666' }}>{`Carrier: ${item.cellularInfo.carrier || 'Unknown'}`}</Text>
            )}
            {/* Create Ticket action for this data point */}
            <View style={{ marginTop: 8, flexDirection: 'row', justifyContent: 'flex-end' }}>
              <TouchableOpacity
                style={{ backgroundColor: '#FF9800', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}
                onPress={() => {
                  // Open modal to create a ticket targeted to this data's device (if available)
                  setModalDataItem(item);
                  setTicketTitle(`Ticket: signal ${item.signalStrength}`);
                  setTicketDescription(`Issue reported at ${item.timestamp ? new Date(item.timestamp).toLocaleString() : ''}\nLocation: ${item.latitude || ''}, ${item.longitude || ''}`);
                  setTicketDeviceId(item.deviceId || item.deviceId || '');
                  setShowTicketModal(true);
                }}
              >
                <Text style={{ color: '#fff', fontWeight: '700' }}>Create Ticket</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: '#666', marginTop: 20 }}>No data found</Text>}
      />
    </View>
  );

  // Create ticket handler used by modal
  const createTicketFromModal = async () => {
    if (!ticketTitle || ticketTitle.trim().length === 0) {
      Alert.alert('Validation', 'Please provide a ticket title');
      return;
    }

    const payload = {
      title: ticketTitle.trim(),
      description: ticketDescription || '',
      targetDeviceId: ticketDeviceId || undefined,
      // keep optional metadata to help troubleshooting
      dataItemId: modalDataItem?.id,
      latitude: modalDataItem?.latitude,
      longitude: modalDataItem?.longitude,
      createdBy: 'admin',
    };

    try {
      const savedId = await DatabaseService.saveTicket(payload);
      console.log('✅ Admin created ticket id=', savedId);
      setShowTicketModal(false);
      setModalDataItem(null);
      setTicketTitle('');
      setTicketDescription('');
      setTicketDeviceId('');
      // Switch to Tickets tab so admin sees it (TicketList will load on mount)
      setCurrentTab('Tickets');
      Alert.alert('Success', 'Ticket created successfully');
    } catch (error) {
      console.warn('Error creating ticket from Admin data view:', error);
      Alert.alert('Error', 'Failed to create ticket');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Admin Dashboard</Text>

      {/* Navigation Buttons */}
      <View style={styles.navigationContainer}>
        <TouchableOpacity
          style={[styles.logoutButton, { flex: 1 }]}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.buttonText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        <TouchableOpacity style={[styles.tabButton, currentTab === 'Heatmap' && styles.tabActive]} onPress={() => setCurrentTab('Heatmap')}>
          <Text style={styles.tabText}>Heatmap</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabButton, currentTab === 'Data' && styles.tabActive]} onPress={() => setCurrentTab('Data')}>
          <Text style={styles.tabText}>Data</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tabButton, currentTab === 'Tickets' && styles.tabActive]} onPress={() => setCurrentTab('Tickets')}>
          <Text style={styles.tabText}>Tickets</Text>
        </TouchableOpacity>
      </View>

      {/* Tab content */}
      <View style={{ flex: 1 }}>
        {currentTab === 'Heatmap' && <Heatmap />}
        {currentTab === 'Data' && renderDataView()}
        {currentTab === 'Tickets' && <TicketList />}
      </View>

      {/* Ticket creation modal */}
      <Modal
        visible={showTicketModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowTicketModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 8, padding: 16 }}>
            <Text style={{ fontSize: 18, fontWeight: '700', marginBottom: 8 }}>Create Ticket</Text>

            <Text style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>Target Device ID (optional)</Text>
            <TextInput
              value={ticketDeviceId}
              onChangeText={setTicketDeviceId}
              placeholder="device id"
              style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 6, padding: 8, marginBottom: 10 }}
            />

            <Text style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>Title</Text>
            <TextInput
              value={ticketTitle}
              onChangeText={setTicketTitle}
              placeholder="Ticket title"
              style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 6, padding: 8, marginBottom: 10 }}
            />

            <Text style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>Description</Text>
            <TextInput
              value={ticketDescription}
              onChangeText={setTicketDescription}
              placeholder="Description"
              multiline
              numberOfLines={4}
              style={{ borderWidth: 1, borderColor: '#ddd', borderRadius: 6, padding: 8, marginBottom: 12, minHeight: 80 }}
            />

            <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
              <TouchableOpacity onPress={() => setShowTicketModal(false)} style={{ paddingHorizontal: 12, paddingVertical: 8, marginRight: 8 }}>
                <Text style={{ color: '#666' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={createTicketFromModal} style={{ backgroundColor: '#2196F3', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 }}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>Create</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  userButton: {
    flex: 1,
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginRight: 10,
    alignItems: 'center',
  },
  logoutButton: {
    flex: 1,
    backgroundColor: '#F44336',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginLeft: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  tabRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    marginHorizontal: 6,
    borderRadius: 8,
    backgroundColor: '#e0e0e0',
  },
  tabActive: {
    backgroundColor: '#2196F3',
  },
  tabText: {
    color: '#fff',
    fontWeight: '700',
  },
});