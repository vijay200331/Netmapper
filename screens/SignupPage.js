import React, { useState } from 'react';
import { View, Text, TextInput, Button, StyleSheet, Alert, TouchableOpacity, Image } from 'react-native';

export default function SignupPage({ navigation, route }) {
  const initialRole = route?.params?.role || 'user';
  const [role, setRole] = useState(initialRole);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const handleSignup = () => {
    if (!username.trim()) {
      Alert.alert('Validation', 'Please enter a username');
      return;
    }
    if (password.length < 4) {
      Alert.alert('Validation', 'Password must be at least 4 characters');
      return;
    }
    if (password !== confirm) {
      Alert.alert('Validation', 'Passwords do not match');
      return;
    }

    // Placeholder: store credentials locally (not secure). Replace with real auth.
    (async () => {
      try {
        const usersKey = role === 'admin' ? 'admins' : 'users';
        // Simple storage using AsyncStorage could be implemented here.
        Alert.alert('Success', `${role} account created for ${username}`);
        navigation.navigate('Login', { role });
      } catch (err) {
          console.warn('Signup error', err);
          Alert.alert('Error', 'Failed to create account');
        }
    })();
  };

  return (
    <View style={styles.container}>
      {/* Logo / Symbol */}
      <Image source={require('../assets/icon.png')} style={styles.logo} />

      <Text style={styles.title}>Signup</Text>

      <View style={styles.roleRow}>
        <TouchableOpacity
          style={[styles.roleButton, role === 'user' && styles.roleButtonActive]}
          onPress={() => setRole('user')}
        >
          <Text style={[styles.roleText, role === 'user' && styles.roleTextActive]}>User</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.roleButton, role === 'admin' && styles.roleButtonActive]}
          onPress={() => setRole('admin')}
        >
          <Text style={[styles.roleText, role === 'admin' && styles.roleTextActive]}>Admin</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <TextInput
        style={styles.input}
        placeholder="Confirm Password"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
      />

      <Button title="Create account" onPress={handleSignup} />

      {/* Link back to Login */}
      <View style={styles.loginRow}>
        <TouchableOpacity onPress={() => navigation.navigate('Login', { role })}>
          <Text style={styles.loginText}>Already have an account? Login</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  roleRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
  },
  roleButton: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
    marginHorizontal: 8,
  },
  roleButtonActive: {
    backgroundColor: '#2196F3',
  },
  roleText: {
    color: '#333',
    fontWeight: '700',
  },
  roleTextActive: {
    color: '#fff',
  },
  input: {
    height: 50,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 20,
    paddingHorizontal: 10,
    backgroundColor: '#fff',
  },
  logo: {
    width: 96,
    height: 96,
    resizeMode: 'contain',
    alignSelf: 'center',
    marginBottom: 12,
  },
  loginRow: {
    marginTop: 12,
    alignItems: 'center',
  },
  loginText: {
    color: '#2196F3',
    fontWeight: '700',
  },
});
