import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert } from 'react-native';
import DatabaseService from '../services/DatabaseService';

export default function TicketList() {
  const [tickets, setTickets] = useState([]);
  const [newTicketTitle, setNewTicketTitle] = useState('');
  const [showAddTicket, setShowAddTicket] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    try {
      console.log('📋 Loading tickets from database...');
      const ticketData = await DatabaseService.getAllTickets();
      // For admin view, show only non-closed tickets by default
      const visible = (ticketData || []).filter(t => (t.status || 'Open') !== 'Closed');
      setTickets(visible);
      console.log(`✅ Loaded ${ticketData.length} tickets (showing ${visible.length} open tickets)`);
    } catch (error) {
      console.warn('Error loading tickets:', error);
      // Fallback to sample data if database fails
      setTickets([
        { id: '1', title: 'Network Issue', status: 'Open', createdAt: new Date() },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const addTicket = async () => {
    if (!newTicketTitle.trim()) {
      Alert.alert('Error', 'Please enter a ticket title');
      return;
    }

    try {
      const newTicket = {
        title: newTicketTitle.trim(),
        status: 'Open',
        description: 'Created from admin panel',
        priority: 'Medium'
      };

      const savedId = await DatabaseService.saveTicket(newTicket);
      console.log('✅ Ticket created successfully, id=', savedId);

      // Optimistically update UI with the created ticket (helps when local storage is used)
      const optimisticTicket = {
        id: savedId || ('local_' + Date.now()),
        title: newTicket.title,
        status: newTicket.status,
        description: newTicket.description,
        priority: newTicket.priority,
        createdAt: new Date().toISOString(),
      };

      setTickets((prev) => [optimisticTicket, ...(prev || [])]);

      // Try to reload tickets from storage/db to ensure consistency
      try {
        await loadTickets();
      } catch (e) {
        console.warn('Warning: reload after ticket create failed', e);
      }

      // Reset form
      setNewTicketTitle('');
      setShowAddTicket(false);

      Alert.alert('Success', 'Ticket created successfully');
    } catch (error) {
      console.warn('Error creating ticket:', error);
      Alert.alert('Error', 'Failed to create ticket');
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Tickets</Text>
        <Text style={styles.loadingText}>Loading tickets...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Tickets ({tickets.length})</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddTicket(!showAddTicket)}
        >
          <Text style={styles.addButtonText}>
            {showAddTicket ? 'Cancel' : 'Add Ticket'}
          </Text>
        </TouchableOpacity>
      </View>

      {showAddTicket && (
        <View style={styles.addTicketForm}>
          <TextInput
            style={styles.input}
            placeholder="Enter ticket title"
            value={newTicketTitle}
            onChangeText={setNewTicketTitle}
          />
          <TouchableOpacity style={styles.createButton} onPress={addTicket}>
            <Text style={styles.createButtonText}>Create Ticket</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={tickets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.ticket}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.ticketTitle}>{item.title}</Text>
                <Text style={styles.ticketStatus}>Status: {item.status}</Text>
              </View>
              {item.status !== 'Closed' && (
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => {
                    Alert.alert('Close ticket', 'Mark this ticket as Closed?', [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Close',
                        onPress: async () => {
                          try {
                            await DatabaseService.updateTicketStatus(item.id, 'Closed');
                            await loadTickets();
                            Alert.alert('Closed', 'Ticket marked as Closed');
                          } catch (error) {
                            console.warn('Error closing ticket:', error);
                            Alert.alert('Error', 'Failed to close ticket');
                          }
                        }
                      }
                    ]);
                  }}
                >
                  <Text style={{ color: '#fff', fontWeight: '700' }}>Close</Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={styles.ticketDate}>
              Created: {formatDate(item.createdAt)}
            </Text>
            {item.description && (
              <Text style={styles.ticketDescription}>{item.description}</Text>
            )}
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No tickets found</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 5,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  addTicketForm: {
    backgroundColor: '#f0f0f0',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    fontSize: 16,
  },
  createButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: 'center',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  ticket: {
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 8,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  ticketTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  ticketStatus: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  ticketDate: {
    fontSize: 12,
    color: '#999',
    marginBottom: 5,
  },
  ticketDescription: {
    fontSize: 14,
    color: '#555',
    fontStyle: 'italic',
  },
  closeButton: {
    backgroundColor: '#F44336',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginLeft: 10,
  },
  loadingText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    marginTop: 20,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 16,
    marginTop: 20,
    fontStyle: 'italic',
  },
});