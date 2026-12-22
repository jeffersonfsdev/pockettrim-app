import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import {
  CheckCircle2,
  MessageCircle,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { StatusBadge } from '../../components/ui/StatusBadge';
import {
  FINANCIAL_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  orderService,
  PAYMENT_METHOD_LABELS,
} from '../../services/orderService';
import { paymentService } from '../../services/paymentService';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';
import { OrderDetails, OrderStatus, PaymentMethod } from '../../types/models';
import {
  centsToInputString,
  formatCurrency,
  parseCurrencyToCents,
} from '../../utils/currency';
import { formatDateBR, formatDateTimeBR } from '../../utils/dates';
import { getFinancialTone, getOrderStatusTone } from '../../components/OrderCard';

const TIMELINE_STEPS: OrderStatus[] = [
  'RECEIVED',
  'IN_PROGRESS',
  'READY',
  'DELIVERED',
];

export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const { colors, fontSizes } = useTheme();
  const navigation = useNavigation();

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [payModalVisible, setPayModalVisible] = useState(false);
  const [payAmountText, setPayAmountText] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('PIX');
  const [payNotes, setPayNotes] = useState('');
  const [savingPay, setSavingPay] = useState(false);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    const data = await orderService.getOrderDetails(orderId);
    setOrder(data);
    if (data) {
      navigation.setOptions({
        title: `Pedido ${orderService.formatOrderNumber(data.id)}`,
      });
    }
  }, [orderId, navigation]);

  useFocusEffect(
    useCallback(() => {
      loadOrder();
    }, [loadOrder])
  );

  if (!order) {
    return (
      <View
        style={[
          styles.center,
          { backgroundColor: colors.background },
        ]}
      >
        <Text style={{ color: colors.textMuted, fontSize: fontSizes.body }}>
          Carregando pedido...
        </Text>
      </View>
    );
  }

  const remainingCents = Math.max(0, order.total_amount - order.paid_amount);
  const finStatus = orderService.getFinancialStatus(order);
  const nextStatus = orderService.getNextStatus(order.status);
  const prevStatus = orderService.getPreviousStatus(order.status);
  const customerName = orderService.getCustomerDisplayName(order);

  const handleAdvanceStatus = async () => {
    if (!nextStatus) return;

    // Regra de negócio: alerta ao entregar com saldo devedor
    if (nextStatus === 'DELIVERED' && remainingCents > 0) {
      Alert.alert(
        'Saldo Devedor Pendente',
        `Este pedido ainda possui ${formatCurrency(
          remainingCents
        )} em aberto. Deseja marcar como Entregue mesmo assim?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Entregar Mesmo Assim',
            onPress: async () => {
              await orderService.updateStatus(order.id, 'DELIVERED');
              await loadOrder();
            },
          },
        ]
      );
      return;
    }

    await orderService.updateStatus(order.id, nextStatus);
    await loadOrder();
  };

  const handleRevertStatus = async () => {
    if (!prevStatus) return;
    await orderService.updateStatus(order.id, prevStatus);
    await loadOrder();
  };

  const handleCancelOrder = () => {
    Alert.alert(
      'Cancelar Pedido',
      'Tem certeza que deseja cancelar esta Ordem de Serviço?',
      [
        { text: 'Não', style: 'cancel' },
        {
          text: 'Sim, Cancelar',
          style: 'destructive',
          onPress: async () => {
            await orderService.updateStatus(order.id, 'CANCELLED');
            await loadOrder();
          },
        },
      ]
    );
  };

  const openPaymentModal = () => {
    setPayAmountText(centsToInputString(remainingCents));
    setPayMethod('PIX');
    setPayNotes('');
    setPayModalVisible(true);
  };

  const handleAddPayment = async () => {
    const amount = parseCurrencyToCents(payAmountText);
    setSavingPay(true);
    try {
      await paymentService.addPayment({
        order_id: order.id,
        amount,
        method: payMethod,
        notes: payNotes,
      });
      setPayModalVisible(false);
      await loadOrder();
    } catch (err) {
      Alert.alert(
        'Atenção',
        err instanceof Error ? err.message : 'Erro ao registrar pagamento.'
      );
    } finally {
      setSavingPay(false);
    }
  };

  const handleRemovePayment = (paymentId: number) => {
    Alert.alert('Remover Pagamento', 'Deseja estornar este pagamento?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          await paymentService.removePayment(paymentId, order.id);
          await loadOrder();
        },
      },
    ]);
  };

  const currentStepIndex = TIMELINE_STEPS.indexOf(order.status);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header Status */}
        <View style={styles.topRow}>
          <StatusBadge
            label={ORDER_STATUS_LABELS[order.status]}
            tone={getOrderStatusTone(order.status)}
          />
          {order.status !== 'CANCELLED' ? (
            <StatusBadge
              label={FINANCIAL_STATUS_LABELS[finStatus]}
              tone={getFinancialTone(finStatus)}
            />
          ) : null}
        </View>

        {/* Cliente Card */}
        <AppCard style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: fontSizes.caption,
                  fontWeight: '600',
                }}
              >
                CLIENTE
              </Text>
              <Text
                style={{
                  color: colors.text,
                  fontSize: fontSizes.title,
                  fontWeight: '700',
                  marginTop: 2,
                }}
              >
                {customerName}
              </Text>
              <Text
                style={{
                  color: colors.textSecondary,
                  fontSize: fontSizes.body,
                  marginTop: 2,
                }}
              >
                {order.customer_phone || 'Sem telefone'} • Prazo:{' '}
                {formatDateBR(order.due_date)}
              </Text>
            </View>
            {order.customer_phone ? (
              <TouchableOpacity
                onPress={() => orderService.openWhatsAppChat(order.customer_phone!)}
                style={[styles.waBtn, { backgroundColor: colors.successBg }]}
              >
                <MessageCircle color={colors.success} size={22} />
              </TouchableOpacity>
            ) : null}
          </View>
        </AppCard>

        {/* Stepper / Linha do Tempo */}
        {order.status !== 'CANCELLED' ? (
          <AppCard style={styles.card}>
            <Text
              style={[
                styles.cardTitle,
                { color: colors.text, fontSize: fontSizes.subtitle },
              ]}
            >
              Andamento do Serviço
            </Text>
            <View style={styles.stepperRow}>
              {TIMELINE_STEPS.map((step, index) => {
                const done = index <= currentStepIndex;
                return (
                  <View key={step} style={styles.stepItem}>
                    <View
                      style={[
                        styles.stepDot,
                        {
                          backgroundColor: done
                            ? colors.primary
                            : colors.border,
                        },
                      ]}
                    >
                      {done ? (
                        <CheckCircle2 color={colors.white} size={14} />
                      ) : null}
                    </View>
                    <Text
                      style={{
                        color: done ? colors.text : colors.textMuted,
                        fontSize: fontSizes.badge,
                        fontWeight: done ? '700' : '500',
                        textAlign: 'center',
                        marginTop: 4,
                      }}
                    >
                      {ORDER_STATUS_LABELS[step].split(' ')[0]}
                    </Text>
                  </View>
                );
              })}
            </View>

            {nextStatus ? (
              <AppButton
                title={`Avançar para: ${ORDER_STATUS_LABELS[nextStatus]}`}
                onPress={handleAdvanceStatus}
                fullWidth
                style={{ marginTop: SPACING.md }}
              />
            ) : null}

            <View style={styles.secondaryActionsRow}>
              {prevStatus ? (
                <TouchableOpacity
                  onPress={handleRevertStatus}
                  style={styles.textActionBtn}
                >
                  <RotateCcw color={colors.textSecondary} size={15} />
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: fontSizes.caption,
                      fontWeight: '600',
                      marginLeft: 4,
                    }}
                  >
                    Voltar etapa
                  </Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity
                onPress={handleCancelOrder}
                style={styles.textActionBtn}
              >
                <Text
                  style={{
                    color: colors.danger,
                    fontSize: fontSizes.caption,
                    fontWeight: '600',
                  }}
                >
                  Cancelar OS
                </Text>
              </TouchableOpacity>
            </View>
          </AppCard>
        ) : (
          <AppCard style={styles.card}>
            <AppButton
              title="Reabrir Pedido"
              onPress={handleRevertStatus}
              variant="outline"
              fullWidth
            />
          </AppCard>
        )}

        {/* Itens da OS */}
        <AppCard style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontSize: fontSizes.subtitle },
            ]}
          >
            Itens da OS ({order.items.length})
          </Text>
          {order.items.map((item) => (
            <View
              key={item.id}
              style={[styles.itemRow, { borderBottomColor: colors.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: fontSizes.badge,
                    fontWeight: '700',
                  }}
                >
                  {item.service_type.toUpperCase()}
                </Text>
                <Text
                  style={{
                    color: colors.text,
                    fontSize: fontSizes.body,
                    fontWeight: '600',
                  }}
                >
                  {item.quantity}x {item.description}
                </Text>
              </View>
              <Text
                style={{
                  color: colors.text,
                  fontSize: fontSizes.body,
                  fontWeight: '700',
                }}
              >
                {formatCurrency(item.quantity * item.unit_price)}
              </Text>
            </View>
          ))}
          {order.notes ? (
            <Text
              style={{
                color: colors.textSecondary,
                fontSize: fontSizes.caption,
                marginTop: SPACING.sm,
              }}
            >
              Obs: {order.notes}
            </Text>
          ) : null}
        </AppCard>

        {/* Financeiro da OS */}
        <AppCard style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: colors.text, fontSize: fontSizes.subtitle },
            ]}
          >
            Financeiro da OS
          </Text>

          <View style={styles.finSummaryRow}>
            <View>
              <Text style={{ color: colors.textMuted, fontSize: fontSizes.caption }}>
                Total
              </Text>
              <Text
                style={{
                  color: colors.text,
                  fontSize: fontSizes.subtitle,
                  fontWeight: '700',
                }}
              >
                {formatCurrency(order.total_amount)}
              </Text>
            </View>
            <View>
              <Text style={{ color: colors.textMuted, fontSize: fontSizes.caption }}>
                Pago
              </Text>
              <Text
                style={{
                  color: colors.success,
                  fontSize: fontSizes.subtitle,
                  fontWeight: '700',
                }}
              >
                {formatCurrency(order.paid_amount)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: colors.textMuted, fontSize: fontSizes.caption }}>
                Pendente
              </Text>
              <Text
                style={{
                  color: remainingCents > 0 ? colors.danger : colors.success,
                  fontSize: fontSizes.subtitle,
                  fontWeight: '700',
                }}
              >
                {formatCurrency(remainingCents)}
              </Text>
            </View>
          </View>

          {remainingCents > 0 && order.status !== 'CANCELLED' ? (
            <AppButton
              title="+ Registrar Pagamento Restante"
              onPress={openPaymentModal}
              variant="secondary"
              fullWidth
              style={{ marginTop: SPACING.md }}
            />
          ) : null}

          {order.payments.length > 0 ? (
            <View style={{ marginTop: SPACING.md }}>
              <Text
                style={{
                  color: colors.textSecondary,
                  fontSize: fontSizes.caption,
                  fontWeight: '700',
                  marginBottom: SPACING.xs,
                }}
              >
                Histórico de Pagamentos
              </Text>
              {order.payments.map((p) => (
                <View
                  key={p.id}
                  style={[styles.payRow, { borderBottomColor: colors.border }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: colors.success,
                        fontSize: fontSizes.body,
                        fontWeight: '700',
                      }}
                    >
                      + {formatCurrency(p.amount)} ({PAYMENT_METHOD_LABELS[p.method]})
                    </Text>
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: fontSizes.badge,
                      }}
                    >
                      {formatDateTimeBR(p.paid_at)}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => handleRemovePayment(p.id)}>
                    <Trash2 color={colors.danger} size={16} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : null}
        </AppCard>

        {/* Avisar cliente */}
        <View style={{ opacity: order.status === 'READY' ? 1 : 0.45 }}>
          <AppButton
            title="Avisar cliente que está pronto"
            onPress={() => {
              if (order.status !== 'READY') {
                Alert.alert(
                  'Atenção',
                  "Atualize o status para 'Pronto para Retirada' antes de avisar o cliente."
                );
                return;
              }
              orderService.notifyCustomerReady(order);
            }}
            variant="success"
            icon={<MessageCircle color={colors.white} size={18} />}
            fullWidth
          />
        </View>
      </ScrollView>

      {/* Modal Registrar Pagamento */}
      <Modal visible={payModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, { backgroundColor: colors.surface }]}
          >
            <View style={styles.modalHeader}>
              <Text
                style={{
                  color: colors.text,
                  fontSize: fontSizes.title,
                  fontWeight: '700',
                }}
              >
                Registrar Pagamento
              </Text>
              <TouchableOpacity onPress={() => setPayModalVisible(false)}>
                <X color={colors.textMuted} size={22} />
              </TouchableOpacity>
            </View>

            <AppInput
              label="Valor (R$)"
              value={payAmountText}
              onChangeText={setPayAmountText}
              keyboardType="decimal-pad"
            />

            <Text
              style={{
                color: colors.textSecondary,
                fontSize: fontSizes.caption,
                fontWeight: '600',
                marginBottom: SPACING.xs + 2,
              }}
            >
              Método
            </Text>
            <View style={styles.methodsRow}>
              {(
                [
                  { key: 'PIX', label: 'Pix' },
                  { key: 'CASH', label: 'Dinheiro' },
                  { key: 'CARD', label: 'Cartão' },
                ] as const
              ).map((m) => {
                const active = payMethod === m.key;
                return (
                  <TouchableOpacity
                    key={m.key}
                    onPress={() => setPayMethod(m.key)}
                    style={[
                      styles.methodChip,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.inputBg,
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
                      {m.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <AppInput
              label="Observação (opcional)"
              value={payNotes}
              onChangeText={setPayNotes}
              placeholder="Ex.: Pagamento na retirada"
            />

            <AppButton
              title="Confirmar Pagamento"
              onPress={handleAddPayment}
              loading={savingPay}
              fullWidth
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  topRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  card: { marginBottom: SPACING.md },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  waBtn: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { fontWeight: '700', marginBottom: SPACING.md },
  stepperRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  stepItem: { flex: 1, alignItems: 'center' },
  stepDot: {
    width: 26,
    height: 26,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
  },
  textActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
  },
  finSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  payRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  methodsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  methodChip: {
    flex: 1,
    minHeight: 42,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
