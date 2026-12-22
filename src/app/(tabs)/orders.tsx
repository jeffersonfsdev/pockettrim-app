import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, Search, X } from 'lucide-react-native';
import { OrderCard } from '../../components/OrderCard';
import { OrderFilterType } from '../../repositories/orderRepository';
import { orderService } from '../../services/orderService';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';
import { OrderListItem } from '../../types/models';

const FILTERS: Array<{ key: OrderFilterType; label: string }> = [
  { key: 'ALL', label: 'Todos' },
  { key: 'OVERDUE', label: 'Atrasados' },
  { key: 'RECEIVED', label: 'Recebidos' },
  { key: 'IN_PROGRESS', label: 'Em Andamento' },
  { key: 'READY', label: 'Prontos' },
  { key: 'DELIVERED', label: 'Entregues' },
  { key: 'PENDING_PAYMENT', label: 'Com Pendência' },
];

export default function OrdersScreen() {
  const { colors, fontSizes } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ filter?: string }>();

  const [filter, setFilter] = useState<OrderFilterType>('ALL');
  const [search, setSearch] = useState('');
  const [orders, setOrders] = useState<OrderListItem[]>([]);

  useEffect(() => {
    if (params.filter && FILTERS.some((f) => f.key === params.filter)) {
      setFilter(params.filter as OrderFilterType);
    }
  }, [params.filter]);

  const loadOrders = useCallback(async () => {
    const data = await orderService.listOrders({ filter, search });
    setOrders(data);
  }, [filter, search]);

  useFocusEffect(
    useCallback(() => {
      loadOrders();
    }, [loadOrders])
  );

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <View style={styles.header}>
        <Text
          style={[
            styles.title,
            { color: colors.text, fontSize: fontSizes.display },
          ]}
        >
          Pedidos
        </Text>
        <TouchableOpacity
          onPress={() => router.push('/orders/new')}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Plus color={colors.white} size={20} />
          <Text
            style={[
              styles.addBtnText,
              { color: colors.white, fontSize: fontSizes.caption },
            ]}
          >
            Novo
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View
        style={[
          styles.searchBox,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Search color={colors.textMuted} size={18} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por #OS, cliente ou serviço..."
          placeholderTextColor={colors.textMuted}
          style={[
            styles.searchInput,
            { color: colors.text, fontSize: fontSizes.body },
          ]}
        />
        {search.length > 0 ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <X color={colors.textMuted} size={18} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* Filter chips */}
      <View style={styles.chipsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setFilter(f.key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? colors.white : colors.textSecondary,
                    fontSize: fontSizes.caption,
                    fontWeight: '600',
                  }}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            onPress={() => router.push(`/orders/${item.id}`)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text
              style={{
                color: colors.textMuted,
                fontSize: fontSizes.body,
                textAlign: 'center',
              }}
            >
              Nenhum pedido encontrado para este filtro.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
  title: {
    fontWeight: '700',
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    minHeight: 40,
    borderRadius: RADIUS.full,
  },
  addBtnText: {
    fontWeight: '700',
    marginLeft: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.lg,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    minHeight: 48,
    marginBottom: SPACING.md,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  chipsWrapper: {
    marginBottom: SPACING.md,
  },
  chipsRow: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  empty: {
    paddingVertical: SPACING.xxl,
    alignItems: 'center',
  },
});
