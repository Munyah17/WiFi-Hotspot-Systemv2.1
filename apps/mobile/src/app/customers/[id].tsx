import { useCallback, useState } from 'react';
import {
  View, Text, ScrollView, RefreshControl, StyleSheet,
  TextInput, Pressable, ActivityIndicator, Alert,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { colors } from '../../lib/theme';
import { Card, Badge } from '../../lib/ui';
import type { Customer, CustomerDevice, Entitlement, Package } from '@hotspotcloud/shared';

export default function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [devices, setDevices] = useState<CustomerDevice[]>([]);
  const [entitlements, setEntitlements] = useState<Entitlement[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  // Add-device form
  const [newLabel, setNewLabel] = useState('');
  const [newMac, setNewMac] = useState('');
  const [adding, setAdding] = useState(false);

  // Top-up form (per device)
  const [topUpDeviceId, setTopUpDeviceId] = useState<string | null>(null);
  const [topUpPkg, setTopUpPkg] = useState<string | 'custom'>('custom');
  const [dataMb, setDataMb] = useState('20000');
  const [speedKbps, setSpeedKbps] = useState('5000');
  const [days, setDays] = useState('7');
  const [topUpBusy, setTopUpBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setError('');
    try {
      const [c, d, e, p] = await Promise.all([
        api.get<Customer>(`/customers/${id}`),
        api.get<CustomerDevice[]>(`/customers/${id}/devices`),
        api.get<Entitlement[]>(`/customers/${id}/entitlements`),
        api.get<Package[]>('/packages'),
      ]);
      setCustomer(c);
      setDevices(d);
      setEntitlements(e);
      setPackages(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load customer');
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      setRefreshing(true);
      load().finally(() => setRefreshing(false));
    }, [load]),
  );

  const addDevice = async () => {
    if (!newMac.trim()) return;
    setAdding(true);
    setError('');
    try {
      const d = await api.post<CustomerDevice>(`/customers/${id}/devices`, {
        macAddress: newMac.trim(),
        label: newLabel.trim() || 'Device',
      });
      setDevices((ds) => [...ds, d]);
      setNewLabel('');
      setNewMac('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not register device');
    } finally {
      setAdding(false);
    }
  };

  const removeDevice = (device: CustomerDevice) => {
    Alert.alert('Remove device', `Unregister ${device.macAddress}? Any active access grants are revoked.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/customer-devices/${device.id}`);
            setDevices((ds) => ds.filter((d) => d.id !== device.id));
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Remove failed');
          }
        },
      },
    ]);
  };

  const runTopUp = async (device: CustomerDevice) => {
    setTopUpBusy(true);
    setError('');
    try {
      const body =
        topUpPkg === 'custom'
          ? {
              dataLimitMb: parseInt(dataMb, 10) || 0,
              rateLimitKbps: parseInt(speedKbps, 10) || undefined,
              durationDays: parseInt(days, 10) || 7,
            }
          : { packageId: topUpPkg };
      const result = await api.post<Entitlement & { results: { deviceName: string; ok: boolean }[] }>(
        `/customer-devices/${device.id}/topup`,
        body,
      );
      const pushed = result.results?.filter((r) => r.ok).length ?? 0;
      const total = result.results?.length ?? 0;
      setEntitlements((es) => [result, ...es]);
      setTopUpDeviceId(null);
      Alert.alert(
        'Top-up issued',
        total === 0
          ? 'Grant recorded — no connected routers to push to yet.'
          : `Pushed to ${pushed}/${total} routers.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Top-up failed');
    } finally {
      setTopUpBusy(false);
    }
  };

  if (!customer) {
    return (
      <View style={styles.screen}>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <ActivityIndicator style={styles.spinner} color={colors.brand} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.brand} />}
    >
      {!!error && <Text style={styles.error}>{error}</Text>}

      <Card style={styles.card}>
        <Text style={styles.name}>{customer.name}</Text>
        <Text style={styles.sub}>{[customer.phone, customer.email].filter(Boolean).join(' · ') || '—'}</Text>
        <View style={styles.spentRow}>
          <Text style={styles.spent}>Total spent: ${customer.totalSpent.toFixed(2)}</Text>
        </View>
      </Card>

      <Text style={styles.section}>Registered devices</Text>
      {devices.map((d) => (
        <Card key={d.id} style={styles.card}>
          <View style={styles.deviceHead}>
            <View style={styles.flex}>
              <Text style={styles.deviceLabel}>{d.label || 'Device'}</Text>
              <Text style={styles.mac}>{d.macAddress}</Text>
            </View>
          </View>
          <View style={styles.deviceActions}>
            <Pressable
              style={styles.topUpBtn}
              onPress={() => setTopUpDeviceId(topUpDeviceId === d.id ? null : d.id)}
            >
              <Ionicons name="flash-outline" size={14} color="#fff" />
              <Text style={styles.topUpBtnText}>Top up</Text>
            </Pressable>
            <Pressable onPress={() => removeDevice(d)} hitSlop={8}>
              <Text style={styles.removeText}>Remove</Text>
            </Pressable>
          </View>

          {topUpDeviceId === d.id && (
            <View style={styles.topUpForm}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pkgRow}>
                <Pressable
                  style={[styles.pkgChip, topUpPkg === 'custom' && styles.pkgChipActive]}
                  onPress={() => setTopUpPkg('custom')}
                >
                  <Text style={[styles.pkgChipText, topUpPkg === 'custom' && styles.pkgChipTextActive]}>Custom</Text>
                </Pressable>
                {packages.map((p) => (
                  <Pressable
                    key={p.id}
                    style={[styles.pkgChip, topUpPkg === p.id && styles.pkgChipActive]}
                    onPress={() => setTopUpPkg(p.id)}
                  >
                    <Text style={[styles.pkgChipText, topUpPkg === p.id && styles.pkgChipTextActive]}>
                      {p.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              {topUpPkg === 'custom' && (
                <View style={styles.customRow}>
                  <View style={styles.customField}>
                    <Text style={styles.fieldLabel}>Data (MB)</Text>
                    <TextInput
                      style={styles.field}
                      value={dataMb}
                      onChangeText={setDataMb}
                      keyboardType="number-pad"
                    />
                  </View>
                  <View style={styles.customField}>
                    <Text style={styles.fieldLabel}>Speed (kbps)</Text>
                    <TextInput
                      style={styles.field}
                      value={speedKbps}
                      onChangeText={setSpeedKbps}
                      keyboardType="number-pad"
                    />
                  </View>
                  <View style={styles.customField}>
                    <Text style={styles.fieldLabel}>Days</Text>
                    <TextInput
                      style={styles.field}
                      value={days}
                      onChangeText={setDays}
                      keyboardType="number-pad"
                    />
                  </View>
                </View>
              )}

              <Pressable
                style={[styles.confirmBtn, topUpBusy && styles.btnDisabled]}
                onPress={() => runTopUp(d)}
                disabled={topUpBusy}
              >
                {topUpBusy ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.confirmBtnText}>Grant access on routers</Text>
                )}
              </Pressable>
            </View>
          )}
        </Card>
      ))}

      <Card style={styles.card}>
        <Text style={styles.addTitle}>Register a device</Text>
        <TextInput
          style={styles.input}
          value={newLabel}
          onChangeText={setNewLabel}
          placeholder="Label (e.g. John's phone)"
          placeholderTextColor={colors.subtle}
        />
        <TextInput
          style={styles.input}
          value={newMac}
          onChangeText={setNewMac}
          placeholder="MAC address (AA:BB:CC:DD:EE:FF)"
          placeholderTextColor={colors.subtle}
          autoCapitalize="characters"
        />
        <Pressable
          style={[styles.confirmBtn, (!newMac.trim() || adding) && styles.btnDisabled]}
          onPress={addDevice}
          disabled={!newMac.trim() || adding}
        >
          {adding ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.confirmBtnText}>Register MAC</Text>
          )}
        </Pressable>
      </Card>

      <Text style={styles.section}>Access history</Text>
      {entitlements.map((e) => (
        <Card key={e.id} style={styles.card}>
          <View style={styles.deviceHead}>
            <View style={styles.flex}>
              <Text style={styles.deviceLabel}>
                {e.dataLimitMb} MB{e.rateLimitKbps ? ` · ${(e.rateLimitKbps / 1000).toFixed(1)} Mbps` : ''}
              </Text>
              <Text style={styles.mac}>
                {e.durationDays}d · issued {e.grantedAt.slice(0, 10)} · expires {e.expiresAt?.slice(0, 10) ?? '—'}
              </Text>
            </View>
            <Badge
              label={e.status}
              variant={e.status === 'active' ? 'success' : e.status === 'revoked' ? 'danger' : 'default'}
            />
          </View>
        </Card>
      ))}
      {entitlements.length === 0 && <Text style={styles.empty}>No top-ups yet.</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 48 },
  spinner: { marginTop: 60 },
  error: { color: colors.danger, fontSize: 13, marginBottom: 12 },
  card: { marginBottom: 10 },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  sub: { color: colors.muted, fontSize: 13, marginTop: 2 },
  spentRow: { marginTop: 8 },
  spent: { color: colors.text, fontSize: 13, fontWeight: '600' },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 10, marginBottom: 8 },
  deviceHead: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  flex: { flex: 1, marginRight: 10 },
  deviceLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  mac: { color: colors.muted, fontFamily: 'monospace', fontSize: 12, marginTop: 2 },
  deviceActions: {
    alignItems: 'center',
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
  },
  topUpBtn: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: 8,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  topUpBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  removeText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  topUpForm: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    marginTop: 10,
    padding: 10,
  },
  pkgRow: { marginBottom: 10 },
  pkgChip: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pkgChipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  pkgChipText: { color: colors.text, fontSize: 13 },
  pkgChipTextActive: { color: '#fff', fontWeight: '600' },
  customRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  customField: { flex: 1 },
  fieldLabel: { color: colors.muted, fontSize: 11, fontWeight: '600', marginBottom: 4 },
  field: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderColor: colors.line,
    borderRadius: 10,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  addTitle: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 10 },
  confirmBtn: {
    alignItems: 'center',
    backgroundColor: colors.brand,
    borderRadius: 10,
    paddingVertical: 11,
  },
  confirmBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  btnDisabled: { opacity: 0.5 },
  empty: { color: colors.subtle, fontSize: 13 },
});
