import { memo, useCallback, useState } from 'react';
import { View, Text, FlatList, RefreshControl, StyleSheet, Pressable, Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from '../../lib/api';
import { colors } from '../../lib/theme';
import { Card, Badge, type BadgeVariant } from '../../lib/ui';
import type { Voucher, Package } from '@hotspotcloud/shared';

const statusVariant: Record<string, BadgeVariant> = {
  active: 'success',
  unused: 'info',
  expired: 'warning',
  revoked: 'danger',
};

const VoucherRow = memo(function VoucherRow({
  voucher,
  packageName,
  onRevoke,
}: {
  voucher: Voucher;
  packageName: string;
  onRevoke: (id: string) => void;
}) {
  return (
    <Card style={styles.row}>
      <View style={styles.main}>
        <Text style={styles.code}>{voucher.code}</Text>
        <Text style={styles.sub}>
          {packageName} · {voucher.dataUsedMb} MB used · {voucher.devicesUsed}/{voucher.maxDevices} devices
        </Text>
      </View>
      <View style={styles.actions}>
        <Badge label={voucher.status} variant={statusVariant[voucher.status] ?? 'default'} />
        {voucher.status !== 'revoked' && (
          <Pressable onPress={() => onRevoke(voucher.id)} hitSlop={8}>
            <Text style={styles.revoke}>Revoke</Text>
          </Pressable>
        )}
      </View>
    </Card>
  );
});

const keyExtractor = (v: Voucher) => v.id;

export default function VouchersScreen() {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [v, p] = await Promise.all([
        api.get<Voucher[]>('/vouchers'),
        api.get<Package[]>('/packages'),
      ]);
      setVouchers(v);
      setPackages(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load vouchers');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setRefreshing(true);
      load().finally(() => setRefreshing(false));
    }, [load]),
  );

  const revoke = useCallback(
    (id: string) => {
      Alert.alert('Revoke voucher', 'This deactivates the code on the router too.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/vouchers/${id}`);
              setVouchers((vs) => vs.map((v) => (v.id === id ? { ...v, status: 'revoked' } : v)));
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Revoke failed');
            }
          },
        },
      ]);
    },
    [],
  );

  const packageName = useCallback(
    (id: string) => packages.find((p) => p.id === id)?.name ?? '—',
    [packages],
  );

  return (
    <View style={styles.screen}>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <FlatList
        data={vouchers}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => (
          <VoucherRow voucher={item} packageName={packageName(item.packageId)} onRevoke={revoke} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.brand} />
        }
        ListEmptyComponent={<Text style={styles.empty}>No vouchers generated yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.bg, flex: 1 },
  list: { padding: 16 },
  error: { color: colors.danger, fontSize: 13, padding: 16, paddingBottom: 0 },
  row: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  main: { flex: 1, marginRight: 10 },
  code: { fontFamily: 'monospace', fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  actions: { alignItems: 'flex-end', gap: 6 },
  revoke: { color: colors.danger, fontSize: 12, fontWeight: '600' },
  empty: { color: colors.subtle, fontSize: 13, textAlign: 'center', marginTop: 40 },
});
