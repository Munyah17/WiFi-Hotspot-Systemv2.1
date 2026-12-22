import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../lib/api';
import { ApiError } from '@hotspotcloud/shared';
import type { AuthTokens } from '@hotspotcloud/shared';
import { colors } from '../lib/theme';
import { useAuth } from '../lib/auth';

export default function RegisterScreen() {
  const router = useRouter();
  const { applyTokens } = useAuth();
  const [tenantName, setTenantName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!tenantName.trim() || !firstName.trim() || !email.trim() || password.length < 8) {
      setError('Fill all fields — password needs 8+ characters');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await api.post<AuthTokens>('/auth/register', {
        tenantName: tenantName.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
      });
      await applyTokens(res);
      router.replace('/(tabs)');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <Pressable style={styles.back} onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={18} color={colors.brand} />
            <Text style={styles.backText}>Sign in</Text>
          </Pressable>

          <View style={styles.logo}>
            <Ionicons name="wifi" size={26} color="#fff" />
          </View>
          <Text style={styles.title}>Start your free trial</Text>
          <Text style={styles.sub}>14 days · no card required</Text>

          <View style={styles.card}>
            <Text style={styles.label}>Business name</Text>
            <TextInput style={styles.input} value={tenantName} onChangeText={setTenantName} placeholder="Cafe WiFi" placeholderTextColor={colors.subtle} />
            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={styles.label}>First name</Text>
                <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} placeholderTextColor={colors.subtle} />
              </View>
              <View style={styles.half}>
                <Text style={styles.label}>Last name</Text>
                <TextInput style={styles.input} value={lastName} onChangeText={setLastName} placeholderTextColor={colors.subtle} />
              </View>
            </View>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              placeholder="you@business.co.zw"
              placeholderTextColor={colors.subtle}
            />
            <Text style={styles.label}>Password (8+ characters)</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
              placeholderTextColor={colors.subtle}
              onSubmitEditing={submit}
            />
            {!!error && <Text style={styles.error}>{error}</Text>}
            <Pressable
              style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
              onPress={submit}
              disabled={busy}
            >
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create account</Text>}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#e0f2fe' },
  flex: { flex: 1 },
  scroll: { padding: 24, paddingBottom: 48 },
  back: { alignItems: 'center', flexDirection: 'row', gap: 4, marginBottom: 16 },
  backText: { color: colors.brand, fontSize: 15, fontWeight: '600' },
  logo: {
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: 16,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center', marginTop: 14, color: colors.text },
  sub: { fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 4, marginBottom: 24 },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  row: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  label: { fontSize: 12, fontWeight: '600', color: colors.muted, marginBottom: 6 },
  input: {
    backgroundColor: '#f8fafc',
    borderColor: colors.line,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 15,
    marginBottom: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: 13, marginBottom: 10 },
  button: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: 10,
    marginTop: 4,
    paddingVertical: 13,
  },
  buttonPressed: { backgroundColor: colors.brandDark },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});
