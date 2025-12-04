import { createMMKV } from 'react-native-mmkv';

// Kunci untuk penyimpanan
export const STORAGE_KEYS = {
  USER_SESSION: 'user_session',
};

// Inisialisasi MMKV menggunakan function baru
export const storage = createMMKV();
