import AsyncStorage from '@react-native-async-storage/async-storage';

// Simplified database service with local storage fallback
// Firebase imports will be loaded dynamically to avoid bundling issues

class DatabaseService {
  constructor() {
    this.signalDataCollection = 'signalData';
    this.ticketsCollection = 'tickets';
    this.firebaseLoaded = false;
    this.db = null;
  }

  // Dynamically load Firebase to avoid bundling issues
  async loadFirebase() {
    if (this.firebaseLoaded) return this.db;
    
    try {
      const { db, isDemo } = await import('../config/firebase');
      this.db = db;
      this.isDemo = isDemo;
      this.firebaseLoaded = true;
      
      if (this.isDemo || !this.db) {
        console.log('📱 Firebase not configured, using local storage only');
        return null;
      }
      
      console.log('✅ Firebase loaded successfully');
      return this.db;
    } catch (error) {
      console.warn('⚠️ Firebase loading failed:', error.message);
      return null;
    }
  }

  // Get device ID for data separation
  async getDeviceId() {
    try {
      let deviceId = await AsyncStorage.getItem('deviceId');
      if (!deviceId) {
        deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        await AsyncStorage.setItem('deviceId', deviceId);
      }
      return deviceId;
    } catch (error) {
  console.warn('Error getting device ID:', error);
      return 'device_unknown';
    }
  }

  // Save signal data point to Firebase
  async saveSignalDataPoint(signalPoint) {
    const db = await this.loadFirebase();
    
    // Use local storage if Firebase not available
    if (!db) {
      console.log('📱 Firebase not available, saving to local storage only');
      await this.saveToLocalStorage(signalPoint);
      return 'local_' + Date.now();
    }

    try {
      // Dynamic import of Firestore functions
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      
      const deviceId = await this.getDeviceId();
      const dataWithDevice = {
        ...signalPoint,
        deviceId,
        createdAt: serverTimestamp(),
        syncedAt: new Date().toISOString()
      };

      const docRef = await addDoc(collection(db, this.signalDataCollection), dataWithDevice);
      console.log('✅ Signal data saved to Firebase with ID:', docRef.id);
      return docRef.id;
    } catch (error) {
  console.warn('❌ Error saving signal data to Firebase:', error);
      // Fallback to local storage if Firebase fails
      await this.saveToLocalStorage(signalPoint);
      throw error;
    }
  }

  // Get all signal data from Firebase
  async getAllSignalData() {
    console.log('🔍 DatabaseService: getAllSignalData called');
    
    const db = await this.loadFirebase();
    console.log('🔍 DatabaseService: Firebase loaded, db =', !!db);
    
    // Use local storage if Firebase not available
    if (!db) {
      console.log('📱 DatabaseService: Firebase not available, loading from local storage');
      const localData = await this.loadFromLocalStorage();
      console.log(`📱 DatabaseService: Local storage returned ${localData.length} items`);
      return localData;
    }

    try {
      console.log('🔥 DatabaseService: Attempting to load from Firebase...');
      // Dynamic import of Firestore functions
      const { collection, getDocs, query, orderBy, limit } = await import('firebase/firestore');
      
      const q = query(
        collection(db, this.signalDataCollection), 
        orderBy('createdAt', 'desc'),
        limit(1000) // Limit to prevent large data downloads
      );
      
      console.log('🔥 DatabaseService: Executing Firebase query...');
      const querySnapshot = await getDocs(q);
      const signalData = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        signalData.push({
          id: doc.id,
          ...data,
          firestoreId: doc.id
        });
        console.log('📄 Firebase doc:', doc.id, 'data keys:', Object.keys(data));
      });
      
      console.log(`📊 DatabaseService: Loaded ${signalData.length} signal data points from Firebase`);
      return signalData;
    } catch (error) {
  console.warn('❌ DatabaseService: Error loading signal data from Firebase:', error);
  console.warn('❌ Error details:', error.message, error.code);
      // Fallback to local storage
      const fallbackData = await this.loadFromLocalStorage();
      console.log(`📱 DatabaseService: Fallback to local storage, got ${fallbackData.length} items`);
      return fallbackData;
    }
  }

  // Get signal data from a specific device
  async getSignalDataByDevice(deviceId) {
    const db = await this.loadFirebase();
    
    if (!db) {
      // Filter local data by device ID
      const localData = await this.loadFromLocalStorage();
      return localData.filter(item => item.deviceId === deviceId);
    }

    try {
      // Dynamic import of Firestore functions
      const { collection, getDocs, query, where, orderBy } = await import('firebase/firestore');
      
      const q = query(
        collection(db, this.signalDataCollection),
        where('deviceId', '==', deviceId),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const signalData = [];
      
      querySnapshot.forEach((doc) => {
        signalData.push({
          id: doc.id,
          ...doc.data()
        });
      });
      
      return signalData;
    } catch (error) {
  console.warn('Error loading device-specific signal data:', error);
      return [];
    }
  }

  // Listen to real-time updates for admin panel
  async listenToSignalData(callback) {
    console.log('🎧 DatabaseService: Setting up real-time listener...');
    
    const db = await this.loadFirebase();
    console.log('🎧 DatabaseService: Firebase loaded for listener, db =', !!db);
    
    if (!db) {
      console.log('📱 DatabaseService: Firebase not available for real-time listening, loading local data');
      // For local storage, just call callback with current data
      const localData = await this.loadFromLocalStorage();
      console.log(`📱 DatabaseService: Fallback listener got ${localData.length} local items`);
      callback(localData);
      return () => {}; // Return empty unsubscribe function
    }

    try {
      console.log('🔥 DatabaseService: Setting up Firebase real-time listener...');
      // Dynamic import of Firestore functions
      const { collection, query, orderBy, limit, onSnapshot } = await import('firebase/firestore');
      
      const q = query(
        collection(db, this.signalDataCollection), 
        orderBy('createdAt', 'desc'),
        limit(500)
      );
      
      console.log('🎧 DatabaseService: Calling onSnapshot...');
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        console.log('🔄 DatabaseService: onSnapshot triggered, snapshot size:', querySnapshot.size);
        
        const signalData = [];
        querySnapshot.forEach((doc) => {
          const data = doc.data();
          signalData.push({
            id: doc.id,
            ...data
          });
        });
        
        console.log(`🔄 DatabaseService: Real-time update: ${signalData.length} data points`);
        console.log('🔄 DatabaseService: Calling callback with data...');
        callback(signalData);
      }, (error) => {
        console.warn('❌ DatabaseService: Real-time listener error:', error);
          console.warn('❌ Error details:', error.message, error.code);
      });
      
      console.log('✅ DatabaseService: Real-time listener set up successfully');
      return unsubscribe;
    } catch (error) {
  console.warn('❌ DatabaseService: Error setting up real-time listener:', error);
  console.warn('❌ Error details:', error.message, error.code);
      // Fallback to local data
      const localData = await this.loadFromLocalStorage();
      console.log(`📱 DatabaseService: Listener fallback got ${localData.length} local items`);
      callback(localData);
      return () => {}; // Return empty function
    }
  }

  // Clear all signal data (admin function)
  async clearAllSignalData() {
    const db = await this.loadFirebase();
    
    try {
      if (db) {
        // Dynamic import of Firestore functions
        const { collection, getDocs, deleteDoc, doc } = await import('firebase/firestore');
        
        const querySnapshot = await getDocs(collection(db, this.signalDataCollection));
        const deletePromises = [];
        
        querySnapshot.forEach((document) => {
          deletePromises.push(deleteDoc(doc(db, this.signalDataCollection, document.id)));
        });
        
        await Promise.all(deletePromises);
        console.log('🗑️ All signal data cleared from Firebase');
      } else {
        console.log('🗑️ Firebase not available, clearing local storage only');
      }
      
      // Always clear local storage
      await AsyncStorage.removeItem('signalData');
    } catch (error) {
  console.warn('Error clearing signal data:', error);
      throw error;
    }
  }

  // Save ticket (for admin panel)
  async saveTicket(ticket) {
    const db = await this.loadFirebase();
    
    const ticketWithTimestamp = {
      ...ticket,
      createdAt: new Date().toISOString(),
      status: ticket.status || 'Open'
    };

    console.log('🔖 DatabaseService.saveTicket called with:', ticketWithTimestamp);

    if (!db) {
      // Save to local storage if Firebase not available (robust atomic update)
      try {
        console.log('💾 Saving ticket to local storage');
        const raw = await AsyncStorage.getItem('tickets');
        const localTickets = raw ? JSON.parse(raw) : [];

        const newTicket = {
          ...ticketWithTimestamp,
          id: 'local_' + Date.now(),
          createdAt: ticketWithTimestamp.createdAt || new Date().toISOString(),
        };

        localTickets.push(newTicket);
        await AsyncStorage.setItem('tickets', JSON.stringify(localTickets));
        console.log('💾 Ticket saved locally with id:', newTicket.id);
        return newTicket.id;
      } catch (err) {
        console.warn('Error saving ticket to local storage:', err);
        // Return a fallback id so caller can continue
        const fallbackId = 'local_' + Date.now();
        return fallbackId;
      }
    }

    try {
      // Dynamic import of Firestore functions
      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
      
      const ticketData = {
        ...ticket,
        createdAt: serverTimestamp(),
        status: ticket.status || 'Open'
      };

      const docRef = await addDoc(collection(db, this.ticketsCollection), ticketData);
      console.log('Ticket saved with ID:', docRef.id);
      return docRef.id;
    } catch (error) {
      console.warn('Error saving ticket to Firebase, falling back to local storage:', error);
      // Fallback to local storage if Firebase save fails
      try {
        const raw = await AsyncStorage.getItem('tickets');
        const localTickets = raw ? JSON.parse(raw) : [];
        const fallbackTicket = {
          ...ticketWithTimestamp,
          id: 'local_' + Date.now(),
        };
        localTickets.push(fallbackTicket);
        await AsyncStorage.setItem('tickets', JSON.stringify(localTickets));
        console.log('💾 Ticket saved locally (fallback) with id:', fallbackTicket.id);
        return fallbackTicket.id;
      } catch (err) {
        console.warn('Error saving ticket to local storage (fallback):', err);
        // As a last resort, rethrow the original Firebase error
        throw error;
      }
    }
  }

  // Get all tickets
  async getAllTickets() {
    const db = await this.loadFirebase();
    
    if (!db) {
      console.log('💾 Loading tickets from local storage');
      return await this.loadLocalTickets();
    }

    try {
      // Dynamic import of Firestore functions
      const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
      
      const q = query(collection(db, this.ticketsCollection), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const remoteTickets = [];

      querySnapshot.forEach((doc) => {
        remoteTickets.push({
          id: doc.id,
          ...doc.data()
        });
      });

      // Merge with local tickets so local changes (e.g., closed local tickets) are respected.
      const localTickets = await this.loadLocalTickets();
      const localById = new Map(localTickets.map(t => [t.id, t]));

      // Start with local tickets (they may include tickets created while offline)
      const merged = [...localTickets];

      // Add remote tickets that are not overridden by local storage
      for (const rt of remoteTickets) {
        if (!localById.has(rt.id)) merged.push(rt);
      }

      return merged;
    } catch (error) {
  console.warn('Error loading tickets:', error);
      // Fallback to local storage
      return await this.loadLocalTickets();
    }
  }

  // Get tickets targeted to a specific device id
  async getTicketsForDevice(deviceId) {
    try {
      const all = await this.getAllTickets();
      if (!deviceId) return [];
      return all.filter(t => t.targetDeviceId === deviceId || t.deviceId === deviceId);
    } catch (error) {
      console.warn('Error getting tickets for device:', error);
      return [];
    }
  }

  // Helper method to load tickets from local storage
  async loadLocalTickets() {
    try {
      const data = await AsyncStorage.getItem('tickets');
      const list = data ? JSON.parse(data) : [];
      // Deduplicate by id in case of accidental duplicates
      const seen = new Set();
      const deduped = [];
      for (const t of list) {
        if (!t || !t.id) continue;
        if (seen.has(t.id)) continue;
        seen.add(t.id);
        deduped.push(t);
      }
      if (deduped.length !== list.length) {
        console.log(`♻️ Deduplicated tickets: ${list.length} -> ${deduped.length}`);
        // Save cleaned list back to storage to prevent future duplicates
        await AsyncStorage.setItem('tickets', JSON.stringify(deduped));
      }
      return deduped;
    } catch (error) {
  console.warn('Error loading local tickets:', error);
      return [];
    }
  }

  // Update a single ticket's status
  async updateTicketStatus(id, status = 'Closed') {
    const db = await this.loadFirebase();

    if (!id) return;

    try {
      // If this is a local-only ticket id, update local storage directly and return
      if (id.startsWith && id.startsWith('local_')) {
        const localTickets = await this.loadLocalTickets();
        const updated = localTickets.map(t => t.id === id ? { ...t, status } : t);
        await AsyncStorage.setItem('tickets', JSON.stringify(updated));
        console.log(`✅ Updated local ticket ${id} to status=${status}`);
        return;
      }

      if (!db) {
        const localTickets = await this.loadLocalTickets();
        const updated = localTickets.map(t => t.id === id ? { ...t, status } : t);
        await AsyncStorage.setItem('tickets', JSON.stringify(updated));
        console.log(`✅ Updated local ticket ${id} to status=${status}`);
        return;
      }

      const { doc, updateDoc } = await import('firebase/firestore');
      await updateDoc(doc(db, this.ticketsCollection, id), { status });
      console.log(`✅ Updated ticket ${id} to status=${status} in Firebase`);
    } catch (error) {
      console.warn('Error updating ticket status in Firebase:', error);
      // Attempt to fallback to local storage update so admin actions still work offline
      try {
        const localTickets = await this.loadLocalTickets();
        const updated = localTickets.map(t => t.id === id ? { ...t, status } : t);
        // If we found and updated a local ticket, save and return
        const found = updated.some(t => t.id === id && t.status === status);
        if (found) {
          await AsyncStorage.setItem('tickets', JSON.stringify(updated));
          console.log(`✅ Fallback: updated local ticket ${id} to status=${status}`);
          return;
        }
      } catch (localErr) {
        console.warn('Fallback local update failed:', localErr);
      }

      // If fallback didn't work, rethrow original error
      throw error;
    }
  }

  // Fallback methods for local storage
  async saveToLocalStorage(signalPoint) {
    try {
      const existingData = await AsyncStorage.getItem('signalData');
      const signalData = existingData ? JSON.parse(existingData) : [];

      // Ensure a deviceId is attached for local-only points so admin can target tickets
      try {
        if (!signalPoint.deviceId) {
          const deviceId = await this.getDeviceId();
          signalPoint = { ...signalPoint, deviceId };
        }
      } catch (err) {
        console.warn('Could not attach deviceId to local signal point:', err);
      }

      signalData.push(signalPoint);
      await AsyncStorage.setItem('signalData', JSON.stringify(signalData));
      console.log('💾 Saved to local storage as fallback');
    } catch (error) {
  console.warn('Error saving to local storage:', error);
    }
  }

  async loadFromLocalStorage() {
    try {
      const data = await AsyncStorage.getItem('signalData');
      return data ? JSON.parse(data) : [];
    } catch (error) {
  console.warn('Error loading from local storage:', error);
      return [];
    }
  }

  // Sync local data to Firebase (useful for offline scenarios)
  async syncLocalDataToFirebase() {
    try {
      const localData = await this.loadFromLocalStorage();
      if (localData.length === 0) return;

      console.log(`🔄 Syncing ${localData.length} local data points to Firebase...`);
      
      const syncPromises = localData.map(async (point) => {
        if (!point.synced) {
          try {
            await this.saveSignalDataPoint({ ...point, synced: true });
          } catch (error) {
        console.warn('Failed to sync data point:', error);
          }
        }
      });

      await Promise.all(syncPromises);
      console.log('✅ Local data synced to Firebase');
    } catch (error) {
  console.warn('Error syncing local data:', error);
    }
  }
}

export default new DatabaseService();