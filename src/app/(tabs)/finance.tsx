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
import { AppCard } from '../../components/ui/AppCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { dashboardRepository } from '../../repositories/dashboardRepository';
import {
  orderService,
  PAYMENT_METHOD_LABELS,
} from '../../services/orderService';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';
import { FinancialSummary } from '../../types/models';
import { formatCurrency } from '../../utils/currency';
import {
  addDaysFromTodayISO,
  formatDateTimeBR,
  getCurrentMonthRange,
  getPreviousMonthRange,
  getTodayISO,
} from '../../utils/dates';

type PeriodKey = 'THIS_MONTH' | 'LAST_MONTH' | 'LAST_90';

export default function FinanceScreen() {
  const { colors, fontSizes } = useTheme();
  const router = useRouter();
  const [period, setPeriod] = useState<PeriodKey>('THIS_MONTH');
  const [summary, setSummary] = useState<FinancialSummary | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const getRange = useCallback((p: PeriodKey) => {
    if (p === 'THIS_MONTH') return getCurrentMonthRange();
    if (p === 'LAST_MONTH') return getPreviousMonthRange();
    return { start: addDaysFromTodayISO(-90), end: getTodayISO() };
  }, []);

  const loadData = useCallback(async () => {
    try {
      const { start, end } = getRange(period);
      const data = await dashboardRepository.getFinancialSummary(start, end);
      setSummary(data);
    } finally {
      setRefreshing(false);
    }
  }, [period, getRange]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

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
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            tintColor={colors.primary}
          />
        }
      >
        <Text
          style={[
            styles.title,
            { color: colors.text, fontSize: fontSizes.display },
          ]}
        >
          Financeiro
        </Text>

        {/* Period Filter */}
        <View style={styles.chipsRow}>
          {(
            [
              { key: 'THIS_MONTH', label: 'Este Mês' },
              { key: 'LAST_MONTH', label: 'Mês Passado' },
              { key: 'LAST_90', label: 'Últimos 90 dias' },
            ] as const
          ).map((p) => {
            const active = period === p.key;
            return (
              <TouchableOpacity
                key={p.key}
                onPress={() => setPeriod(p.key)}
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
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Top Cards */}
        <View style={styles.topCardsRow}>
          <AppCard variant="primary" style={styles.topCard}>
            <Text
              style={{
                color: colors.secondary,
                fontSize: fontSizes.caption,
                fontWeight: '600',
              }}
            >
              Recebido no Período
            </Text>
            <Text
              style={{
                color: colors.white,
                fontSize: fontSizes.display,
                fontWeight: '700',
                marginTop: SPACING.xs,
              }}
            >
              {formatCurrency(summary?.receivedCents ?? 0)}
            </Text>
          </AppCard>

          <AppCard variant="secondaryTint" style={styles.topCard}>
            <Text
              style={{
                color: colors.primary,
                fontSize: fontSizes.caption,
                fontWeight: '600',
              }}
            >
              A Receber (Total)
            </Text>
            <Text
              style={{
                color: colors.primary,
                fontSize: fontSizes.display,
                fontWeight: '700',
                marginTop: SPACING.xs,
              }}
            >
              {formatCurrency(summary?.pendingCents ?? 0)}
            </Text>
          </AppCard>
        </View>

        {/* Resumo por Método */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontSize: fontSizes.title },
          ]}
        >
          Por Método de Pagamento
        </Text>
        <AppCard style={styles.sectionCard}>
          {summary?.byMethod.map((m) => (
            <View key={m.method} style={styles.methodRow}>
              <View style={styles.methodHeader}>
                <Text
                  style={{
                    color: colors.text,
                    fontSize: fontSizes.body,
                    fontWeight: '600',
                  }}
                >
                  {PAYMENT_METHOD_LABELS[m.method]}
                </Text>
                <Text
                  style={{
                    color: colors.textSecondary,
                    fontSize: fontSizes.body,
                    fontWeight: '600',
                  }}
                >
                  {formatCurrency(m.total_cents)} ({m.percentage}%)
                </Text>
              </View>
              <View
                style={[styles.barTrack, { backgroundColor: colors.inputBg }]}
              >
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${m.percentage}%`,
                      backgroundColor: colors.primary,
                    },
                  ]}
                />
              </View>
            </View>
          ))}
        </AppCard>

        {/* Pendentes por Receber */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontSize: fontSizes.title },
          ]}
        >
          Valores Pendentes ({summary?.pendingOrders.length ?? 0})
        </Text>
        {summary?.pendingOrders.length ? (
          summary.pendingOrders.map((order) => {
            const remaining = Math.max(0, order.total_amount - order.paid_amount);
            return (
              <AppCard
                key={order.id}
                style={styles.listCard}
                onPress={() => router.push(`/orders/${order.id}`)}
              >
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: colors.text,
                        fontSize: fontSizes.subtitle,
                        fontWeight: '700',
                      }}
                    >
                      {orderService.formatOrderNumber(order.id)} •{' '}
                      {orderService.getCustomerDisplayName(order)}
                    </Text>
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: fontSizes.caption,
                      }}
                    >
                      Pago: {formatCurrency(order.paid_amount)} de{' '}
                      {formatCurrency(order.total_amount)}
                    </Text>
                  </View>
                  <StatusBadge
                    label={`Falta ${formatCurrency(remaining)}`}
                    tone="danger"
                  />
                </View>
              </AppCard>
            );
          })
        ) : (
          <AppCard style={styles.sectionCard}>
            <Text style={{ color: colors.textMuted, fontSize: fontSizes.body }}>
              Nenhum valor pendente no momento.
            </Text>
          </AppCard>
        )}

        {/* Últimos Recebimentos */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontSize: fontSizes.title },
          ]}
        >
          Últimos Recebimentos
        </Text>
        {summary?.recentPayments.length ? (
          summary.recentPayments.map((p) => (
            <AppCard
              key={p.id}
              style={styles.listCard}
              onPress={() => router.push(`/orders/${p.order_id}`)}
            >
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: colors.text,
                      fontSize: fontSizes.body,
                      fontWeight: '600',
                    }}
                  >
                    {orderService.formatOrderNumber(p.order_id)} •{' '}
                    {p.customer_name || p.customer_alias || 'Cliente Avulso'}
                  </Text>
                  <Text
                    style={{
                      color: colors.textMuted,
                      fontSize: fontSizes.caption,
                    }}
                  >
                    {PAYMENT_METHOD_LABELS[p.method]} •{' '}
                    {formatDateTimeBR(p.paid_at)}
                  </Text>
                </View>
                <Text
                  style={{
                    color: colors.success,
                    fontSize: fontSizes.subtitle,
                    fontWeight: '700',
                  }}
                >
                  + {formatCurrency(p.amount)}
                </Text>
              </View>
            </AppCard>
          ))
        ) : (
          <AppCard style={styles.sectionCard}>
            <Text style={{ color: colors.textMuted, fontSize: fontSizes.body }}>
              Nenhum recebimento registrado neste período.
            </Text>
          </AppCard>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  title: { fontWeight: '700', marginBottom: SPACING.md },
  chipsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
  },
  topCardsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  topCard: {
    flex: 1,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: SPACING.md,
    marginTop: SPACING.sm,
  },
  sectionCard: {
    marginBottom: SPACING.lg,
  },
  methodRow: {
    marginBottom: SPACING.md,
  },
  methodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  barTrack: {
    height: 8,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  listCard: {
    marginBottom: SPACING.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
  },
});
