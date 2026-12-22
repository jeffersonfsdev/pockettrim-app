import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Calendar, AlertCircle } from 'lucide-react-native';
import {
  FINANCIAL_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  orderService,
} from '../services/orderService';
import { useTheme } from '../theme/ThemeProvider';
import { SPACING } from '../theme/tokens';
import { OrderListItem } from '../types/models';
import { formatCurrency } from '../utils/currency';
import { formatDueDateLabel } from '../utils/dates';
import { AppCard } from './ui/AppCard';
import { BadgeTone, StatusBadge } from './ui/StatusBadge';

interface OrderCardProps {
  order: OrderListItem;
  onPress: () => void;
}

export function getOrderStatusTone(status: OrderListItem['status']): BadgeTone {
  switch (status) {
    case 'RECEIVED':
      return 'info';
    case 'IN_PROGRESS':
      return 'warning';
    case 'READY':
      return 'primary';
    case 'DELIVERED':
      return 'success';
    case 'CANCELLED':
      return 'danger';
  }
}

export function getFinancialTone(
  finStatus: ReturnType<typeof orderService.getFinancialStatus>
): BadgeTone {
  switch (finStatus) {
    case 'PAID':
      return 'success';
    case 'PARTIAL':
      return 'warning';
    case 'PENDING':
      return 'danger';
  }
}

export function OrderCard({ order, onPress }: OrderCardProps) {
  const { colors, fontSizes } = useTheme();
  const overdue = orderService.isOverdue(order);
  const finStatus = orderService.getFinancialStatus(order);
  const customerName = orderService.getCustomerDisplayName(order);

  return (
    <AppCard onPress={onPress} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Text
            style={[
              styles.orderNumber,
              { color: colors.primary, fontSize: fontSizes.subtitle },
            ]}
          >
            {orderService.formatOrderNumber(order.id)}
          </Text>
          <Text
            style={[
              styles.customerName,
              { color: colors.text, fontSize: fontSizes.subtitle },
            ]}
            numberOfLines={1}
          >
            {customerName}
          </Text>
        </View>
        <Text
          style={[
            styles.total,
            { color: colors.text, fontSize: fontSizes.subtitle },
          ]}
        >
          {formatCurrency(order.total_amount)}
        </Text>
      </View>

      {order.items_summary ? (
        <Text
          style={[
            styles.summary,
            { color: colors.textSecondary, fontSize: fontSizes.body },
          ]}
          numberOfLines={2}
        >
          {order.items_summary}
        </Text>
      ) : null}

      <View style={styles.footerRow}>
        <View style={styles.dateRow}>
          {overdue ? (
            <AlertCircle color={colors.danger} size={15} />
          ) : (
            <Calendar color={colors.textMuted} size={15} />
          )}
          <Text
            style={[
              styles.dateText,
              {
                color: overdue ? colors.danger : colors.textMuted,
                fontSize: fontSizes.caption,
                fontWeight: overdue ? '700' : '500',
              },
            ]}
          >
            {overdue ? `Atrasado • ${formatDueDateLabel(order.due_date)}` : formatDueDateLabel(order.due_date)}
          </Text>
        </View>

        <View style={styles.badgesRow}>
          <StatusBadge
            label={ORDER_STATUS_LABELS[order.status]}
            tone={getOrderStatusTone(order.status)}
          />
          {order.status !== 'CANCELLED' ? (
            <StatusBadge
              label={FINANCIAL_STATUS_LABELS[finStatus]}
              tone={getFinancialTone(finStatus)}
              style={styles.secondBadge}
            />
          ) : null}
        </View>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: SPACING.sm,
  },
  orderNumber: {
    fontWeight: '700',
    marginRight: SPACING.sm,
  },
  customerName: {
    fontWeight: '600',
    flex: 1,
  },
  total: {
    fontWeight: '700',
  },
  summary: {
    marginBottom: SPACING.md,
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.xs,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateText: {
    marginLeft: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondBadge: {
    marginLeft: SPACING.xs,
  },
});
