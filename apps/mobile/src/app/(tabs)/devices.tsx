import { memo, useCallback, useState } from 'react';
import { View, Text, FlatList, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { api } from '../../lib/api';
import { colors } from '../../lib/theme';
import { Card, Badge, type BadgeVariant } from '../../lib/ui';
import type { Device } from '@hotspotcloud/shared';

const statusVariant: Record<string, BadgeVariant> = {
  online: 'success',
  offline: 'danger',
  degraded: 'warning',
};

const DeviceRow = memo(function DeviceRow({ device }: { device: Device }) {
  return (
    <Card style={styles.row}>
      <View style={styles.main}>
        <Text style={styles.name} numberOfLines={1}>{device.name}</Text>
        <Text style={styles.sub}>
          {device.vendor} · {device.model}
          {device.ipAddress ? ` · ${device.ipAddress}` : ''}
        </Text>
      </View>
      <Badge label={device.status} variant={statusVariant[device.status] ?? 'default'} />
    </Card>
  );
});

const keyExtractor = (d: Device) => d.id;

export default function DevicesScreen() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setDevices(await api.get<Device[]>('/devices'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load devices');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setRefreshing(true);
      load().finally(() => setRefreshing(false));
    }, [load]),
  );

  return (
    <View style={styles.screen}>
      {!!error && <Text style={styles.error}>{error}</Text>}
      <FlatList
        data={devices}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => <DeviceRow device={item} />}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.brand} />
        }
        ListEmptyComponent={<Text style={styles.empty}>No devices registered yet.</Text>}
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
  name: { fontSize: 14, fontWeight: '600', color: colors.text },
  sub: { color: colors.muted, fontSize: 12, marginTop: 1 },
  empty: { color: colors.subtle, fontSize: 13, textAlign: 'center', marginTop: 40 },
});
