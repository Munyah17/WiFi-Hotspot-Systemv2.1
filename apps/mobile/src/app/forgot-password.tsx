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
import { colors } from '../lib/theme';

type Stage = 'email' | 'sent' | 'reset' | 'done';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>('email');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const requestLink = async () => {
    if (!email.trim()) {
      setError('Enter your account email');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await api.post<{ ok: true; devResetUrl?: string }>('/auth/forgot-password', {
        email: email.trim().toLowerCase(),
      });
      // Dev mode: the API returns the link itself — extract the token and go
      // straight to choosing a new password.
      const t = res.devResetUrl?.split('token=')[1];
      if (t) {
        setToken(decodeURIComponent(t));
        setStage('reset');
      } else {
        setStage('sent');
      }
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not reach the server');
    } finally {
      setBusy(false);
    }
  };

  const doReset = async () => {
    if (!token.trim() || password.length < 8) {
      setError('Paste the reset code and choose an 8+ character password');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api.post('/auth/reset-password', { token: token.trim(), password });
      setStage('done');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Reset failed — request a new link');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <Pressable style={styles.back} onPress={() => router.back()} hitSlop={8}>
            <Ionicons name="arrow-back" size={18} color={colors.brand} />
            <Text style={styles.backText}>Sign in</Text>
          </Pressable>

          <View style={styles.logo}>
            <Ionicons name="key-outline" size={24} color="#fff" />
          </View>
          <Text style={styles.title}>
            {stage === 'reset' ? 'Choose a new password' : 'Reset your password'}
          </Text>
          <Text style={styles.sub}>
            {stage === 'reset'
              ? 'Minimum 8 characters'
              : "We'll email you a reset link — it expires in 30 minutes"}
          </Text>

          <View style={styles.card}>
            {!!error && <Text style={styles.error}>{error}</Text>}

            {stage === 'email' && (
              <>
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
                  onSubmitEditing={requestLink}
                />
                <Pressable style={styles.button} onPress={requestLink} disabled={busy}>
                  {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send reset link</Text>}
                </Pressable>
                <Pressable onPress={() => setStage('reset')} style={styles.codeLink}>
                  <Text style={styles.codeLinkText}>I already have a reset code</Text>
                </Pressable>
              </>
            )}

            {stage === 'sent' && (
              <>
                <View style={styles.sentBox}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text style={styles.sentText}>
                    If an account exists for {email}, a reset link is on its way.
                  </Text>
                </View>
                <Pressable style={styles.button} onPress={() => setStage('reset')}>
                  <Text style={styles.buttonText}>Enter reset code</Text>
                </Pressable>
                <Pressable onPress={() => router.back()} style={styles.codeLink}>
                  <Text style={styles.codeLinkText}>Back to sign in</Text>
                </Pressable>
              </>
            )}

            {stage === 'reset' && (
              <>
                <Text style={styles.label}>Reset code</Text>
                <TextInput
                  style={[styles.input, styles.mono]}
                  value={token}
                  onChangeText={setToken}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="Paste code from the email link"
                  placeholderTextColor={colors.subtle}
                />
                <Text style={styles.label}>New password (8+ characters)</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoComplete="new-password"
                  placeholderTextColor={colors.subtle}
                  onSubmitEditing={doReset}
                />
                <Pressable style={styles.button} onPress={doReset} disabled={busy}>
                  {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Set new password</Text>}
                </Pressable>
              </>
            )}

            {stage === 'done' && (
              <>
                <View style={styles.sentBox}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text style={styles.sentText}>Password updated — sign in with it now.</Text>
                </View>
                <Pressable style={styles.button} onPress={() => router.back()}>
                  <Text style={styles.buttonText}>Back to sign in</Text>
                </Pressable>
              </>
            )}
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
  mono: { fontFamily: 'monospace', fontSize: 12 },
  error: { color: colors.danger, fontSize: 13, marginBottom: 10 },
  sentBox: {
    alignItems: 'flex-start',
    backgroundColor: colors.successBg,
    borderRadius: 10,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
    padding: 12,
  },
  sentText: { color: '#047857', flex: 1, fontSize: 13 },
  button: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: 10,
    marginTop: 4,
    paddingVertical: 13,
  },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  codeLink: { alignItems: 'center', marginTop: 14 },
  codeLinkText: { color: colors.brand, fontSize: 13, fontWeight: '600' },
});
