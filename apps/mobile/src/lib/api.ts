import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createApi, ApiError } from '@hotspotcloud/shared';
import type { AuthTokens, User } from '@hotspotcloud/shared';

export { ApiError };

/**
 * API base URL resolution:
 *  - EXPO_PUBLIC_API_URL always wins (set it to your LAN IP for physical
 *    devices, e.g. http://192.168.1.50:3001)
 *  - Android emulator: 10.0.2.2 is the host machine's loopback
 *  - iOS simulator: localhost works directly
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001');

const TOKEN_KEY = 'hc_token';
const USER_KEY = 'hc_user';

export const api = createApi({
  baseUrl: API_URL,
  getToken: () => AsyncStorage.getItem(TOKEN_KEY),
});

export const authStore = {
  async getToken() {
    return AsyncStorage.getItem(TOKEN_KEY);
  },
  async getUser(): Promise<User | null> {
    const raw = await AsyncStorage.getItem(USER_KEY);
    try {
      return raw ? (JSON.parse(raw) as User) : null;
    } catch {
      return null;
    }
  },
  async signIn(res: AuthTokens) {
    await AsyncStorage.multiSet([
      [TOKEN_KEY, res.accessToken],
      [USER_KEY, JSON.stringify(res.user)],
    ]);
  },
  async signOut() {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  },
};
