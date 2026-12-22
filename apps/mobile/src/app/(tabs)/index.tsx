import { useCallback, useState } from 'react';
import { View, Text, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from '../../lib/api';
import { colors } from '../../lib/theme';
import { Card, Badge } from '../../lib/ui';
import type { Device, Voucher, Payment, Customer } from '@hotspotcloud/shared';

interface TrialStatus {
  plan: string;
  status: string;
  daysRemaining: number;
}

export default function OverviewScreen() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [trial, setTrial] = useState<TrialStatus | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [d, v, p, c, t] = await Promise.all([
        api.get<Device[]>('/devices'),
        api.get<Voucher[]>('/vouchers'),
        api.get<Payment[]>('/payments'),
        api.get<Customer[]>('/customers'),
        api.get<TrialStatus>('/billing/trial').catch(() => null),
      ]);
      setDevices(d);
      setVouchers(v);
      setPayments(p);
      setCustomers(c);
      setTrial(t);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setRefreshing(true);
      load().finally(() => setRefreshing(false));
    }, [load]),
  );

  const online = devices.filter((d) => d.status === 'online').length;
  const activeVouchers = vouchers.filter((v) => v.status === 'active' || v.status === 'unused').length;
  const revenue = payments
    .filter((p) => p.status === 'completed')
    .reduce((s, p) => s + p.amount, 0);

  const stats = [
    { label: 'Devices online', value: `${online}/${devices.length}` },
    { label: 'Customers', value: String(customers.length) },
    { label: 'Vouchers', value: String(activeVouchers) },
    { label: 'Revenue', value: `$${revenue.toFixed(2)}` },
  ];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.brand} />}
    >
      {!!error && <Text style={styles.error}>{error}</Text>}

      {trial?.status === 'trialing' && (
        <View style={styles.trialBanner}>
          <Text style={styles.trialText}>
            Free trial — {trial.daysRemaining} day{trial.daysRemaining === 1 ? '' : 's'} left
          </Text>
        </View>
      )}

      <View style={styles.grid}>
        {stats.map((s) => (
          <Card key={s.label} style={styles.statCard}>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </Card>
        ))}
      </View>

      <Text style={styles.section}>Devices</Text>
      {devices.slice(0, 5).map((d) => (
        <Card key={d.id} style={styles.row}>
          <View style={styles.rowMain}>
            <Text style={styles.rowTitle} numberOfLines={1}>{d.name}</Text>
            <Text style={styles.rowSub}>{d.vendor} · {d.model}</Text>
          </View>
          <Badge
            label={d.status}
            variant={d.status === 'online' ? 'success' : d.status === 'offline' ? 'danger' : 'warning'}
          />
        </Card>
      ))}
      {devices.length === 0 && <Text style={styles.empty}>No devices yet.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  error: { color: colors.danger, fontSize: 13, marginBottom: 12 },
  trialBanner: {
    backgroundColor: colors.warningBg,
    borderColor: '#fde68a',
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
    padding: 12,
  },
  trialText: { color: '#b45309', fontSize: 13, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  statCard: { flexBasis: '47%', flexGrow: 1 },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.text },
  statLabel: { color: colors.muted, fontSize: 12, marginTop: 2 },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 8 },
  row: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  rowMain: { flex: 1, marginRight: 10 },
  rowTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  rowSub: { color: colors.muted, fontSize: 12, marginTop: 1 },
  empty: { color: colors.subtle, fontSize: 13 },
});
