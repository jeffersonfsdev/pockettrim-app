import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CheckCircle2,
  Clock,
  PackageCheck,
  Plus,
  Scissors,
  Sparkles,
} from 'lucide-react-native';
import { OrderCard } from '../../components/OrderCard';
import { AppCard } from '../../components/ui/AppCard';
import { dashboardRepository } from '../../repositories/dashboardRepository';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';
import { DashboardSummary } from '../../types/models';
import { formatCurrency } from '../../utils/currency';

export default function DashboardScreen() {
  const { colors, fontSizes } = useTheme();
  const router = useRouter();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const data = await dashboardRepository.getDashboardSummary();
      setSummary(data);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const totalMonth =
    (summary?.monthReceivedCents ?? 0) + (summary?.monthPendingCents ?? 0);
  const progressPct =
    totalMonth > 0
      ? Math.min(100, Math.round(((summary?.monthReceivedCents ?? 0) / totalMonth) * 100))
      : 0;

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View
              style={[styles.logoBadge, { backgroundColor: colors.primary }]}
            >
              <Scissors color={colors.white} size={20} />
            </View>
            <View>
              <Text
                style={[
                  styles.brandTitle,
                  { color: colors.text, fontSize: fontSizes.display },
                ]}
              >
                PocketTrim
              </Text>
              <Text
                style={[
                  styles.brandSubtitle,
                  { color: colors.textMuted, fontSize: fontSizes.caption },
                ]}
              >
                Ateliê & Consertos • 100% Offline
              </Text>
            </View>
          </View>
        </View>

        {/* Caixa do Mês */}
        <AppCard variant="primary" style={styles.cashCard}>
          <Text
            style={[
              styles.cashTitle,
              { color: colors.secondary, fontSize: fontSizes.caption },
            ]}
          >
            CAIXA DO MÊS
          </Text>
          <View style={styles.cashValuesRow}>
            <View>
              <Text
                style={[
                  styles.cashLabel,
                  { color: colors.white, fontSize: fontSizes.caption },
                ]}
              >
                Recebido
              </Text>
              <Text
                style={[
                  styles.cashAmount,
                  { color: colors.white, fontSize: fontSizes.display },
                ]}
              >
                {formatCurrency(summary?.monthReceivedCents ?? 0)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text
                style={[
                  styles.cashLabel,
                  { color: colors.secondary, fontSize: fontSizes.caption },
                ]}
              >
                A Receber
              </Text>
              <Text
                style={[
                  styles.cashPending,
                  { color: colors.white, fontSize: fontSizes.title },
                ]}
              >
                {formatCurrency(summary?.monthPendingCents ?? 0)}
              </Text>
            </View>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${progressPct}%`, backgroundColor: colors.success },
              ]}
            />
          </View>
          <Text
            style={[
              styles.progressHint,
              { color: colors.secondary, fontSize: fontSizes.badge },
            ]}
          >
            {progressPct}% do faturamento previsto já recebido
          </Text>
        </AppCard>

        {/* Resumo do Dia */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontSize: fontSizes.title },
          ]}
        >
          Resumo Operacional
        </Text>
        <View style={styles.grid}>
          <AppCard
            style={styles.gridCard}
            onPress={() =>
              router.push({ pathname: '/(tabs)/orders', params: { filter: 'OVERDUE' } })
            }
          >
            <Clock color={colors.warning} size={22} />
            <Text
              style={[
                styles.gridCount,
                { color: colors.text, fontSize: fontSizes.display },
              ]}
            >
              {summary?.dueTodayOrOverdueCount ?? 0}
            </Text>
            <Text
              style={[
                styles.gridLabel,
                { color: colors.textSecondary, fontSize: fontSizes.caption },
              ]}
            >
              Para Hoje / Urgentes
            </Text>
          </AppCard>

          <AppCard
            style={styles.gridCard}
            onPress={() =>
              router.push({
                pathname: '/(tabs)/orders',
                params: { filter: 'IN_PROGRESS' },
              })
            }
          >
            <Sparkles color={colors.info} size={22} />
            <Text
              style={[
                styles.gridCount,
                { color: colors.text, fontSize: fontSizes.display },
              ]}
            >
              {summary?.inProgressCount ?? 0}
            </Text>
            <Text
              style={[
                styles.gridLabel,
                { color: colors.textSecondary, fontSize: fontSizes.caption },
              ]}
            >
              Em Andamento
            </Text>
          </AppCard>

          <AppCard
            style={styles.gridCard}
            onPress={() =>
              router.push({ pathname: '/(tabs)/orders', params: { filter: 'READY' } })
            }
          >
            <PackageCheck color={colors.primary} size={22} />
            <Text
              style={[
                styles.gridCount,
                { color: colors.text, fontSize: fontSizes.display },
              ]}
            >
              {summary?.readyCount ?? 0}
            </Text>
            <Text
              style={[
                styles.gridLabel,
                { color: colors.textSecondary, fontSize: fontSizes.caption },
              ]}
            >
              Pronto p/ Retirada
            </Text>
          </AppCard>

          <AppCard
            style={styles.gridCard}
            onPress={() =>
              router.push({
                pathname: '/(tabs)/orders',
                params: { filter: 'DELIVERED' },
              })
            }
          >
            <CheckCircle2 color={colors.success} size={22} />
            <Text
              style={[
                styles.gridCount,
                { color: colors.text, fontSize: fontSizes.display },
              ]}
            >
              {summary?.deliveredTodayCount ?? 0}
            </Text>
            <Text
              style={[
                styles.gridLabel,
                { color: colors.textSecondary, fontSize: fontSizes.caption },
              ]}
            >
              Entregues Hoje
            </Text>
          </AppCard>
        </View>

        {/* Próximas Entregas */}
        <View style={styles.sectionHeaderRow}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontSize: fontSizes.title, marginBottom: 0 },
            ]}
          >
            Próximas Entregas
          </Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/orders')}>
            <Text
              style={{
                color: colors.primary,
                fontSize: fontSizes.caption,
                fontWeight: '600',
              }}
            >
              Ver todos
            </Text>
          </TouchableOpacity>
        </View>

        {summary?.urgentOrders.length ? (
          summary.urgentOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onPress={() => router.push(`/orders/${order.id}`)}
            />
          ))
        ) : (
          <AppCard>
            <Text
              style={{
                color: colors.textMuted,
                fontSize: fontSizes.body,
                textAlign: 'center',
              }}
            >
              Nenhuma entrega urgente para hoje ou amanhã.
            </Text>
          </AppCard>
        )}
      </ScrollView>

      {/* FAB + Novo Pedido */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => router.push('/orders/new')}
        style={[styles.fab, { backgroundColor: colors.primary }]}
      >
        <Plus color={colors.white} size={22} />
        <Text style={[styles.fabText, { color: colors.white, fontSize: fontSizes.body }]}>
          Novo Pedido
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    padding: SPACING.lg,
    paddingBottom: 96,
  },
  header: {
    marginBottom: SPACING.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  brandTitle: {
    fontWeight: '700',
  },
  brandSubtitle: {
    fontWeight: '500',
  },
  cashCard: {
    marginBottom: SPACING.xl,
  },
  cashTitle: {
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: SPACING.sm,
  },
  cashValuesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: SPACING.md,
  },
  cashLabel: {
    opacity: 0.9,
    marginBottom: 2,
  },
  cashAmount: {
    fontWeight: '700',
  },
  cashPending: {
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.22)',
    overflow: 'hidden',
    marginBottom: SPACING.xs + 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  progressHint: {
    fontWeight: '500',
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  gridCard: {
    width: '48%',
    minHeight: 110,
    justifyContent: 'space-between',
  },
  gridCount: {
    fontWeight: '700',
    marginTop: SPACING.sm,
  },
  gridLabel: {
    fontWeight: '500',
  },
  fab: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    height: 52,
    borderRadius: RADIUS.full,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  fabText: {
    fontWeight: '700',
    marginLeft: SPACING.xs + 2,
  },
});
