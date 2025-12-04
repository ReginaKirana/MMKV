/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */


/**
 * ================================================
 * PROJECT FEATURES:
 * 1. Firebase Authentication (Login)                                      
 * 2. MMKV untuk menyimpan sesi login agar tidak logout saat buka ulang aplikasi
 * 3. Firestore Database untuk menyimpan data mahasiswa
 * 4. Fetch & tampilkan daftar mahasiswa di Dashboard
 * ================================================
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  Modal,
  ActivityIndicator,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';


// FIREBASE AUTH
import auth from '@react-native-firebase/auth';

// FIRESTORE DATABASE
import firestore from '@react-native-firebase/firestore';

// MMKV STORAGE
import { storage, STORAGE_KEYS } from './src/utils/storage';

/* ========================================================
   ERROR MODAL
======================================================== */
const ErrorModal = ({ visible, message, onClose }) => (
  <Modal transparent visible={visible} animationType="fade">
    <View style={modalStyles.overlay}>
      <View style={modalStyles.modal}>
        <Text style={modalStyles.title}>Login Gagal</Text>
        <Text style={modalStyles.message}>{message}</Text>

        <TouchableOpacity style={modalStyles.button} onPress={onClose}>
          <Text style={modalStyles.buttonText}>OK</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

/* ========================================================
   MAIN APP
======================================================== */
const App = () => {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mahasiswaList, setMahasiswaList] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorModalMessage, setErrorModalMessage] = useState('');


  /* ======================================
     CEK SESI LOGIN + MMKV
  =======================================*/
  useEffect(() => {
    const checkLoginStatus = () => {
      const userJson = storage.getString(STORAGE_KEYS.USER_SESSION);

      if (userJson) {
        const userData = JSON.parse(userJson);
        setUser(userData);
        fetchMahasiswa();
      }
      setInitializing(false);
    };

    const subscriber = auth().onAuthStateChanged(activeUser => {
      if (activeUser) {
        storage.set(STORAGE_KEYS.USER_SESSION, JSON.stringify(activeUser));
        setUser(activeUser);

        if (!mahasiswaList.length) fetchMahasiswa();
      } else {
        storage.remove(STORAGE_KEYS.USER_SESSION);
        setUser(null);
        setMahasiswaList([]);
      }
    });

    checkLoginStatus();
    return subscriber;
  }, []);


  /* ======================================
     LOGIN HANDLER
  =======================================*/
  const handleLogin = async () => {
    if (!email || !password) {
      setErrorModalMessage('Email dan password tidak boleh kosong.');
      setErrorModalVisible(true);
      return;
    }

    try {
      const userCredential = await auth().signInWithEmailAndPassword(email, password);
      storage.set(STORAGE_KEYS.USER_SESSION, JSON.stringify(userCredential.user));
      setUser(userCredential.user);

      fetchMahasiswa();
    } catch (error) {
      let errorMessage = 'Terjadi kesalahan saat login.';

      if (
        error.code === 'auth/invalid-credential' ||
        error.code === 'auth/user-not-found' ||
        error.code === 'auth/wrong-password'
      ) {
        errorMessage = 'Email atau Password salah.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Format Email tidak valid.';
      }

      setErrorModalMessage(errorMessage);
      setErrorModalVisible(true);
    }
  };


  /* ======================================
     LOGOUT
  =======================================*/
  const handleLogout = async () => {
    try {
      await auth().signOut();
      storage.remove(STORAGE_KEYS.USER_SESSION);
      setUser(null);
      setMahasiswaList([]);
    } catch {
      setErrorModalMessage('Gagal logout');
      setErrorModalVisible(true);
    }
  };

  /* ======================================
     FETCH DATA FIRESTORE
  =======================================*/
  const fetchMahasiswa = async () => {
    setLoadingData(true);
    try {
      const snapshot = await firestore().collection('mahasiswa').get();
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMahasiswaList(list);
    } catch {
      setErrorModalMessage('Gagal mengambil data mahasiswa.');
      setErrorModalVisible(true);
    } finally {
      setLoadingData(false);
    }
  };


  /* ======================================
     LOADING SCREEN
  =======================================*/
  if (initializing) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={YELLOW} />
        <Text style={{ marginTop: 10, color: LIGHT_GRAY }}>Memeriksa sesi...</Text>
      </View>
    );
  }


  /* ======================================
     LOGIN PAGE
  =======================================*/
  if (!user) {
    return (
      <SafeAreaView style={styles.loginContainer}>

        <Text style={styles.appTitle}>Login</Text>
        <Text style={styles.subLoginNote}>We need to check you out before you in</Text>

        <View style={styles.loginCard}>
          <TextInput
            style={styles.inputField}
            placeholder="Email"
            placeholderTextColor="#7C8594"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
          />

          <TextInput
            style={styles.inputField}
            placeholder="Password"
            placeholderTextColor="#7C8594"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity style={styles.loginBtn} onPress={handleLogin}>
            <Text style={styles.loginBtnText}>masuk</Text>
          </TouchableOpacity>
        </View>

        
        <Text style={styles.madeBy}> Made with ❤️  by Regina</Text>
        <ErrorModal
          visible={errorModalVisible}
          message={errorModalMessage}
          onClose={() => setErrorModalVisible(false)}
        />
      </SafeAreaView>
    );
  }


  /* ======================================
     DASHBOARD
  =======================================*/
  return (
    <SafeAreaView style={styles.dashboardContainer}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greetingTitle}>Selamat Datang</Text>
          <Text style={styles.welcomeText}>{user.email}</Text>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutBtnText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* STATS */}
      <View style={styles.statsBox}>
        <Text style={styles.statsCount}>{mahasiswaList.length}</Text>
        <Text style={styles.statsLabel}>Total Mahasiswa</Text>

        <TouchableOpacity style={styles.refreshBtn} onPress={fetchMahasiswa}>
          <Text style={{ color: '#ffffff', fontWeight: 'bold' }}>
            {loadingData ? 'Memuat...' : 'Refresh'}
          </Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.dataTitle}>Daftar Mahasiswa</Text>

      {loadingData ? (
        <ActivityIndicator color={YELLOW} style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={mahasiswaList}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.nama}</Text>
              <Text style={styles.cardText}>NIM: {item.nim}</Text>
              <Text style={styles.cardText}>Jurusan: {item.jurusan}</Text>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>Tidak ada data mahasiswa.</Text>
          }
        />
      )}

      <ErrorModal
        visible={errorModalVisible}
        message={errorModalMessage}
        onClose={() => setErrorModalVisible(false)}
      />

    </SafeAreaView>
  );
};

/* ========================================================
   THEME COLORS
======================================================== */
const NAVY = '#2B3F63';    
const LIGHT_GRAY = '#E7E9EC';
const SOFT_BLUE = '#89A9C6';
const YELLOW = '#F4C21A';

/* ========================================================
   STYLE
======================================================== */
const styles = StyleSheet.create({
  /* GLOBAL */
  loadingScreen: {
    flex: 1,
    backgroundColor: NAVY,
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* LOGIN SCREEN */
  loginContainer: {
    flex: 1,
    backgroundColor: NAVY,
    padding: 20,
    justifyContent: 'center',
  },

  subLoginNote: {
  textAlign: 'center',
  color: LIGHT_GRAY,
  marginTop: -15,
  marginBottom: 20,
  fontStyle: 'italic',
  opacity: 0.8,
  },


  appTitle: {
    fontSize: 32,
    color: LIGHT_GRAY,
    textAlign: 'center',
    fontWeight: '800',
    marginBottom: 25,
  },

  loginCard: {
    backgroundColor: LIGHT_GRAY,
    padding: 25,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },

  inputField: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: SOFT_BLUE,
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    fontSize: 16,
    color: NAVY,
  },

  loginBtn: {
    backgroundColor: YELLOW,
    padding: 15,
    borderRadius: 12,
    marginTop: 10,
    alignItems: 'center',
  },

  loginBtnText: {
    color: NAVY,
    fontWeight: '800',
    fontSize: 17,
  },

  madeBy: {
  textAlign: 'center',
  marginTop: 18,
  color: LIGHT_GRAY,
  fontSize: 15,
  fontStyle: 'italic',
  opacity: 0.85,
},

  /* DASHBOARD */
  dashboardContainer: {
    flex: 1,
    backgroundColor: NAVY,
    padding: 20,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
  },

  greetingTitle: {
    color: YELLOW,
    fontSize: 24,
    fontWeight: '800',
  },

  welcomeText: {
    color: LIGHT_GRAY,
    fontSize: 14,
    marginTop: 2,
  },

  logoutBtn: {
    backgroundColor: '#FF5A5F',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },

  logoutBtnText: {
    color: '#fff',
    fontWeight: '800',
  },

  /* STATS */
  statsBox: {
    backgroundColor: LIGHT_GRAY,
    padding: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: SOFT_BLUE,
    alignItems: 'center',
    marginBottom: 20,
  },

  statsCount: {
    fontSize: 48,
    color: NAVY,
    fontWeight: '900',
  },

  statsLabel: {
    color: NAVY,
    opacity: 0.7,
    marginBottom: 10,
  },

  refreshBtn: {
    backgroundColor: SOFT_BLUE,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },

  /* LIST */
  dataTitle: {
    color: YELLOW,
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 12,
  },

  card: {
    backgroundColor: LIGHT_GRAY,
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: SOFT_BLUE,
  },

  cardTitle: {
    color: NAVY,
    fontSize: 18,
    fontWeight: '800',
  },

  cardText: {
    color: NAVY,
    opacity: 1,
    marginTop: 4,
    fontWeight: '450',
  },

  emptyText: {
    color: SOFT_BLUE,
    textAlign: 'center',
    marginTop: 20,
  },
});

/* ERROR MODAL STYLE */
const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: '80%',
    backgroundColor: LIGHT_GRAY,
    padding: 25,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: SOFT_BLUE,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: NAVY,
    marginBottom: 10,
  },
  message: {
    color: NAVY,
    fontSize: 15,
    opacity: 0.8,
    marginBottom: 20,
  },
  button: {
    backgroundColor: YELLOW,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: NAVY,
    fontSize: 16,
    fontWeight: '800',
  },
});

export default App;
