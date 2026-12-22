import { memo, useCallback, useState } from 'react';
import { View, Text, FlatList, RefreshControl, StyleSheet, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { colors } from '../../lib/theme';
import { Card, Badge, type BadgeVariant } from '../../lib/ui';
import type { Customer } from '@hotspotcloud/shared';

const statusVariant: Record<string, BadgeVariant> = {
  active: 'success',
  suspended: 'warning',
  blocked: 'danger',
};

const CustomerRow = memo(function CustomerRow({
  customer,
  onPress,
}: {
  customer: Customer;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress}>
      <Card style={styles.row}>
        <View style={styles.main}>
          <Text style={styles.name} numberOfLines={1}>{customer.name}</Text>
          <Text style={styles.sub}>{customer.phone || customer.email || '—'}</Text>
        </View>
        <Badge label={customer.status} variant={statusVariant[customer.status] ?? 'default'} />
        <Ionicons name="chevron-forward" size={16} color={colors.subtle} style={styles.chevron} />
      </Card>
    </Pressable>
  );
});

const keyExtractor = (c: Customer) => c.id;

export default function CustomersScreen() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setCustomers(await api.get<Customer[]>('/customers'));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load customers');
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
        data={customers}
        keyExtractor={keyExtractor}
        renderItem={({ item }) => (
          <CustomerRow
            customer={item}
            onPress={() => router.push(`/customers/${item.id}`)}
          />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.brand} />
        }
        ListEmptyComponent={<Text style={styles.empty}>No customers yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.bg, flex: 1 },
  list: { padding: 16 },
  error: { color: colors.danger, fontSize: 13, padding: 16, paddingBottom: 0 },
  row: { alignItems: 'center', flexDirection: 'row', marginBottom: 8 },
  main: { flex: 1, marginRight: 10 },
  name: { fontSize: 14, fontWeight: '600', color: colors.text },
  sub: { color: colors.muted, fontSize: 12, marginTop: 1 },
  chevron: { marginLeft: 8 },
  empty: { color: colors.subtle, fontSize: 13, textAlign: 'center', marginTop: 40 },
});
