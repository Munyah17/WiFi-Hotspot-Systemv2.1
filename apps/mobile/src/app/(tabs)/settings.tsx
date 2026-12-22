import { useCallback, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api, API_URL } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { colors } from '../../lib/theme';
import { Card, Badge } from '../../lib/ui';

interface TrialStatus {
  plan: string;
  status: string;
  daysRemaining: number;
}

export default function SettingsScreen() {
  const { user, signOut } = useAuth();
  const [trial, setTrial] = useState<TrialStatus | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setTrial(await api.get<TrialStatus>('/billing/trial'));
    } catch {
      setTrial(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setRefreshing(true);
      load().finally(() => setRefreshing(false));
    }, [load]),
  );

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.brand} />}
    >
      <Card style={styles.card}>
        <Text style={styles.label}>Signed in as</Text>
        <Text style={styles.name}>
          {[user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email}
        </Text>
        <Text style={styles.sub}>{user?.email}</Text>
        <View style={styles.badgeRow}>
          <Badge label={user?.role ?? 'admin'} variant="brand" />
        </View>
      </Card>

      {trial && (
        <Card style={styles.card}>
          <Text style={styles.label}>Subscription</Text>
          <View style={styles.trialRow}>
            <Text style={styles.name}>{trial.plan}</Text>
            <Badge
              label={trial.status}
              variant={trial.status === 'trialing' ? 'warning' : 'success'}
            />
          </View>
          {trial.status === 'trialing' && (
            <Text style={styles.sub}>{trial.daysRemaining} days remaining</Text>
          )}
        </Card>
      )}

      <Card style={styles.card}>
        <Text style={styles.label}>API server</Text>
        <Text style={styles.mono}>{API_URL}</Text>
      </Card>

      <Pressable style={styles.signOut} onPress={signOut}>
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  card: { marginBottom: 10 },
  label: { color: colors.muted, fontSize: 12, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase' },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  mono: { fontFamily: 'monospace', fontSize: 13, color: colors.text },
  badgeRow: { flexDirection: 'row', marginTop: 8 },
  trialRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  signOut: {
    alignItems: 'center',
    backgroundColor: colors.dangerBg,
    borderColor: '#fecaca',
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 10,
    paddingVertical: 12,
  },
  signOutText: { color: colors.danger, fontSize: 15, fontWeight: '600' },
});
