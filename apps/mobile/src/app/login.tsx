import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth, ApiError } from '../lib/auth';
import { colors } from '../lib/theme';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('Enter your email and password');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signIn(email.trim().toLowerCase(), password);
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
        <View style={styles.center}>
          <View style={styles.logo}>
            <Ionicons name="wifi" size={26} color="#fff" />
          </View>
          <Text style={styles.title}>HotspotCloud</Text>
          <Text style={styles.sub}>Sign in to your hotspot console</Text>

          <View style={styles.card}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              placeholder="you@business.co.zw"
              placeholderTextColor={colors.subtle}
            />
            <View style={styles.passwordLabelRow}>
              <Text style={styles.label}>Password</Text>
              <Pressable onPress={() => router.push('/forgot-password')} hitSlop={8}>
                <Text style={styles.forgot}>Forgot password?</Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor={colors.subtle}
              onSubmitEditing={submit}
            />
            {!!error && <Text style={styles.error}>{error}</Text>}
            <Pressable
              style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
              onPress={submit}
              disabled={busy}
            >
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign in</Text>}
            </Pressable>
          </View>

          <Pressable style={styles.register} onPress={() => router.push('/register')} hitSlop={8}>
            <Text style={styles.registerText}>
              New to HotspotCloud? <Text style={styles.registerLink}>Start your free trial</Text>
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#e0f2fe' },
  flex: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', padding: 24 },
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
  label: { fontSize: 12, fontWeight: '600', color: colors.muted, marginBottom: 6 },
  passwordLabelRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  forgot: { color: colors.brand, fontSize: 12, fontWeight: '600', marginBottom: 6 },
  register: { marginTop: 18 },
  registerText: { color: colors.muted, fontSize: 14, textAlign: 'center' },
  registerLink: { color: colors.brand, fontWeight: '600' },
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
