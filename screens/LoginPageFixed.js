import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  Alert,
  TouchableOpacity,
  Image,
} from 'react-native';

export default function LoginPageFixed({ navigation, route }) {
  const initialRole = route?.params?.role || 'user';
  const [role, setRole] = useState(initialRole);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = () => {
    // Placeholder authentication: empty username+password = success
    if (username === '' && password === '') {
      if (role === 'admin') navigation.navigate('Admin');
      else navigation.navigate('User');
    } else {
      Alert.alert('Login Failed', 'Invalid username or password');
    }
  };

  return (
    <View style={styles.container}>
      {/* Logo / Symbol */}
      <Image source={require('../assets/icon.png')} style={styles.logo} />

      <Text style={styles.title}>{role === 'admin' ? 'Admin Login' : 'User Login'}</Text>

      {/* Role selector */}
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
      <Button title="Login" onPress={handleLogin} />

      <View style={styles.signupRow}>
        <TouchableOpacity onPress={() => navigation.navigate('Signup', { role })}>
          <Text style={styles.signupText}>Signup</Text>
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
  logo: {
    width: 96,
    height: 96,
    resizeMode: 'contain',
    alignSelf: 'center',
    marginBottom: 12,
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
  signupRow: {
    marginTop: 12,
    alignItems: 'center', 
  },
  signupText: {
    color: '#2196F3',
    fontWeight: '700',
  },
});
