import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useRouter } from 'expo-router';
import { Calendar, Minus, Plus, Trash2, UserPlus, X } from 'lucide-react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { customerRepository } from '../../repositories/customerRepository';
import { orderService } from '../../services/orderService';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';
import {
  CustomerWithStats,
  PaymentMethod,
  ServiceType,
} from '../../types/models';
import {
  formatCurrency,
  parseCurrencyToCents,
} from '../../utils/currency';
import {
  addDaysFromTodayISO,
  formatDateBR,
  getTodayISO,
  toLocalDateISO,
} from '../../utils/dates';

const SERVICE_TYPES: ServiceType[] = ['Barra', 'Zíper', 'Ajuste', 'Reparo', 'Outro'];

interface DraftItem {
  id: string;
  service_type: ServiceType;
  description: string;
  quantity: number;
  priceText: string;
}

export default function NewOrderScreen() {
  const { colors, fontSizes } = useTheme();
  const router = useRouter();

  const [nextNum, setNextNum] = useState(1);
  const [customers, setCustomers] = useState<CustomerWithStats[]>([]);
  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerWithStats | null>(null);
  const [customerAlias, setCustomerAlias] = useState('');
  const [customerModal, setCustomerModal] = useState(false);
  const [quickCustomerModal, setQuickCustomerModal] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');

  const [items, setItems] = useState<DraftItem[]>([
    {
      id: '1',
      service_type: 'Barra',
      description: '',
      quantity: 1,
      priceText: '',
    },
  ]);

  const [dueDate, setDueDate] = useState(addDaysFromTodayISO(3));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [depositText, setDepositText] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    orderService.getNextOrderNumber().then(setNextNum);
    customerRepository.findAll().then(setCustomers);
  }, []);

  const totalCents = useMemo(() => {
    return items.reduce((sum, item) => {
      const unit = parseCurrencyToCents(item.priceText);
      return sum + item.quantity * unit;
    }, 0);
  }, [items]);

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        service_type: 'Ajuste',
        description: '',
        quantity: 1,
        priceText: '',
      },
    ]);
  };

  const removeItem = (id: string) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const updateItem = (id: string, patch: Partial<DraftItem>) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...patch } : i))
    );
  };

  const handleQuickCreateCustomer = async () => {
    if (!newCustName.trim()) {
      Alert.alert('Atenção', 'Informe o nome do cliente.');
      return;
    }
    const created = await customerRepository.create({
      name: newCustName,
      phone: newCustPhone,
    });
    const list = await customerRepository.findAll();
    setCustomers(list);
    const found = list.find((c) => c.id === created.id) || null;
    setSelectedCustomer(found);
    setCustomerAlias('');
    setNewCustName('');
    setNewCustPhone('');
    setQuickCustomerModal(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const depositCents = parseCurrencyToCents(depositText);
      const orderId = await orderService.createOrder({
        customer_id: selectedCustomer?.id ?? null,
        customer_alias: selectedCustomer ? null : customerAlias,
        due_date: dueDate,
        notes,
        items: items.map((i) => ({
          service_type: i.service_type,
          description: i.description,
          quantity: i.quantity,
          unit_price: parseCurrencyToCents(i.priceText),
        })),
        initial_payment:
          depositCents > 0
            ? { amount: depositCents, method: paymentMethod }
            : null,
      });

      router.replace(`/orders/${orderId}`);
    } catch (err) {
      Alert.alert(
        'Verifique os dados',
        err instanceof Error ? err.message : 'Erro ao salvar pedido.'
      );
    } finally {
      setSaving(false);
    }
  };

  const dateShortcuts = [
    { label: 'Hoje', date: getTodayISO() },
    { label: 'Amanhã', date: addDaysFromTodayISO(1) },
    { label: '+3 dias', date: addDaysFromTodayISO(3) },
    { label: '+7 dias', date: addDaysFromTodayISO(7) },
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.topBadgeRow}>
          <Text
            style={{
              color: colors.primary,
              fontSize: fontSizes.subtitle,
              fontWeight: '700',
            }}
          >
            OS {orderService.formatOrderNumber(nextNum)}
          </Text>
        </View>

        {/* Cliente */}
        <AppCard style={styles.card}>
          <View style={styles.rowBetween}>
            <Text
              style={[
                styles.sectionLabel,
                { color: colors.text, fontSize: fontSizes.subtitle },
              ]}
            >
              Cliente
            </Text>
            <TouchableOpacity
              onPress={() => setQuickCustomerModal(true)}
              style={styles.inlineBtn}
            >
              <UserPlus color={colors.primary} size={16} />
              <Text
                style={{
                  color: colors.primary,
                  fontSize: fontSizes.caption,
                  fontWeight: '700',
                  marginLeft: 4,
                }}
              >
                + Novo
              </Text>
            </TouchableOpacity>
          </View>

          {selectedCustomer ? (
            <View
              style={[
                styles.selectedBox,
                {
                  backgroundColor: colors.secondaryTint,
                  borderColor: colors.primary,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: colors.text,
                    fontSize: fontSizes.body,
                    fontWeight: '700',
                  }}
                >
                  {selectedCustomer.name}
                </Text>
                <Text
                  style={{
                    color: colors.textSecondary,
                    fontSize: fontSizes.caption,
                  }}
                >
                  {selectedCustomer.phone || 'Sem telefone'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedCustomer(null)}>
                <X color={colors.primary} size={20} />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <AppButton
                title="Selecionar Cliente Cadastrado"
                onPress={() => setCustomerModal(true)}
                variant="secondary"
                fullWidth
                style={{ marginBottom: SPACING.md }}
              />
              <AppInput
                label="Ou nome avulso (sem cadastro)"
                value={customerAlias}
                onChangeText={setCustomerAlias}
                placeholder="Ex.: Dona Rosa"
                containerStyle={{ marginBottom: 0 }}
              />
            </>
          )}
        </AppCard>

        {/* Peças e Serviços */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.text, fontSize: fontSizes.title },
          ]}
        >
          Peças e Serviços
        </Text>

        {items.map((item, idx) => (
          <AppCard key={item.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text
                style={{
                  color: colors.primary,
                  fontSize: fontSizes.subtitle,
                  fontWeight: '700',
                }}
              >
                Peça {idx + 1}
              </Text>
              {items.length > 1 ? (
                <TouchableOpacity onPress={() => removeItem(item.id)}>
                  <Trash2 color={colors.danger} size={18} />
                </TouchableOpacity>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.typeRow}
            >
              {SERVICE_TYPES.map((t) => {
                const active = item.service_type === t;
                return (
                  <TouchableOpacity
                    key={t}
                    onPress={() => updateItem(item.id, { service_type: t })}
                    style={[
                      styles.typeChip,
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
                      {t}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <AppInput
              label="Descrição do serviço *"
              value={item.description}
              onChangeText={(txt) => updateItem(item.id, { description: txt })}
              placeholder="Ex.: Barra simples calça jeans"
            />

            <View style={styles.qtyPriceRow}>
              <View style={{ flex: 1, marginRight: SPACING.md }}>
                <Text
                  style={{
                    color: colors.textSecondary,
                    fontSize: fontSizes.caption,
                    fontWeight: '600',
                    marginBottom: SPACING.xs + 2,
                  }}
                >
                  Quantidade
                </Text>
                <View style={styles.qtyBox}>
                  <TouchableOpacity
                    onPress={() =>
                      updateItem(item.id, {
                        quantity: Math.max(1, item.quantity - 1),
                      })
                    }
                    style={[
                      styles.qtyBtn,
                      {
                        backgroundColor: colors.inputBg,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Minus color={colors.text} size={18} />
                  </TouchableOpacity>
                  <Text
                    style={{
                      color: colors.text,
                      fontSize: fontSizes.subtitle,
                      fontWeight: '700',
                      marginHorizontal: SPACING.md,
                    }}
                  >
                    {item.quantity}
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      updateItem(item.id, { quantity: item.quantity + 1 })
                    }
                    style={[
                      styles.qtyBtn,
                      {
                        backgroundColor: colors.inputBg,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Plus color={colors.text} size={18} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={{ flex: 1 }}>
                <AppInput
                  label="Valor Unitário (R$)"
                  value={item.priceText}
                  onChangeText={(txt) =>
                    updateItem(item.id, { priceText: txt })
                  }
                  placeholder="25,00"
                  keyboardType="decimal-pad"
                  containerStyle={{ marginBottom: 0 }}
                />
              </View>
            </View>
          </AppCard>
        ))}

        <AppButton
          title="+ Adicionar mais uma peça"
          onPress={addItem}
          variant="outline"
          fullWidth
          style={{ marginBottom: SPACING.lg }}
        />

        {/* Prazo e Pagamento */}
        <AppCard style={styles.card}>
          <Text
            style={[
              styles.sectionLabel,
              { color: colors.text, fontSize: fontSizes.subtitle, marginBottom: SPACING.sm },
            ]}
          >
            Prazo de Entrega
          </Text>

          <TouchableOpacity
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.75}
            style={[
              styles.datePickerBtn,
              { backgroundColor: colors.inputBg, borderColor: colors.border },
            ]}
          >
            <Calendar color={colors.primary} size={20} />
            <View style={{ marginLeft: SPACING.md, flex: 1 }}>
              <Text
                style={{
                  color: colors.text,
                  fontSize: fontSizes.subtitle,
                  fontWeight: '700',
                }}
              >
                {formatDateBR(dueDate)}
              </Text>
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: fontSizes.badge,
                }}
              >
                Toque para escolher no calendário
              </Text>
            </View>
          </TouchableOpacity>

          {showDatePicker ? (
            <DateTimePicker
              value={new Date(`${dueDate}T12:00:00`)}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              minimumDate={new Date()}
              onChange={(_event, selectedDate) => {
                if (Platform.OS !== 'ios') {
                  setShowDatePicker(false);
                }
                if (selectedDate) {
                  setDueDate(toLocalDateISO(selectedDate));
                }
              }}
            />
          ) : null}
          <View style={styles.shortcutsRow}>
            {dateShortcuts.map((s) => {
              const active = dueDate === s.date;
              return (
                <TouchableOpacity
                  key={s.label}
                  onPress={() => setDueDate(s.date)}
                  style={[
                    styles.shortcutChip,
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
                    {s.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <AppInput
            label="Sinal / Entrada (opcional - R$)"
            value={depositText}
            onChangeText={setDepositText}
            placeholder="0,00"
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
            Método do Sinal
          </Text>
          <View style={styles.shortcutsRow}>
            {(
              [
                { key: 'PIX', label: 'Pix' },
                { key: 'CASH', label: 'Dinheiro' },
                { key: 'CARD', label: 'Cartão' },
              ] as const
            ).map((m) => {
              const active = paymentMethod === m.key;
              return (
                <TouchableOpacity
                  key={m.key}
                  onPress={() => setPaymentMethod(m.key)}
                  style={[
                    styles.shortcutChip,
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
            label="Observações"
            value={notes}
            onChangeText={setNotes}
            placeholder="Detalhes adicionais..."
            multiline
            containerStyle={{ marginBottom: 0 }}
          />
        </AppCard>
      </ScrollView>

      {/* Fixed Bottom CTA */}
      <View
        style={[
          styles.bottomBar,
          { backgroundColor: colors.surface, borderTopColor: colors.border },
        ]}
      >
        <AppButton
          title={`Salvar Pedido • ${formatCurrency(totalCents)}`}
          onPress={handleSave}
          loading={saving}
          fullWidth
        />
      </View>

      {/* Modal Selecionar Cliente */}
      <Modal visible={customerModal} animationType="slide" transparent>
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
                Selecionar Cliente
              </Text>
              <TouchableOpacity onPress={() => setCustomerModal(false)}>
                <X color={colors.textMuted} size={22} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 350 }}>
              {customers.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => {
                    setSelectedCustomer(c);
                    setCustomerModal(false);
                  }}
                  style={[
                    styles.customerOption,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Text
                    style={{
                      color: colors.text,
                      fontSize: fontSizes.body,
                      fontWeight: '600',
                    }}
                  >
                    {c.name}
                  </Text>
                  <Text
                    style={{
                      color: colors.textMuted,
                      fontSize: fontSizes.caption,
                    }}
                  >
                    {c.phone || 'Sem telefone'}
                  </Text>
                </TouchableOpacity>
              ))}
              {customers.length === 0 ? (
                <Text
                  style={{
                    color: colors.textMuted,
                    textAlign: 'center',
                    padding: SPACING.lg,
                  }}
                >
                  Nenhum cliente cadastrado.
                </Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Modal Cadastro Rápido de Cliente */}
      <Modal visible={quickCustomerModal} animationType="slide" transparent>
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
                Novo Cliente Rápido
              </Text>
              <TouchableOpacity onPress={() => setQuickCustomerModal(false)}>
                <X color={colors.textMuted} size={22} />
              </TouchableOpacity>
            </View>
            <AppInput
              label="Nome *"
              value={newCustName}
              onChangeText={setNewCustName}
              placeholder="Ex.: Ana Paula"
            />
            <AppInput
              label="WhatsApp"
              value={newCustPhone}
              onChangeText={setNewCustPhone}
              placeholder="11999998888"
              keyboardType="phone-pad"
            />
            <AppButton
              title="Salvar e Selecionar"
              onPress={handleQuickCreateCustomer}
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
  scroll: { padding: SPACING.lg, paddingBottom: 100 },
  topBadgeRow: { marginBottom: SPACING.sm },
  card: { marginBottom: SPACING.md },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionLabel: { fontWeight: '700' },
  sectionTitle: { fontWeight: '700', marginBottom: SPACING.sm },
  inlineBtn: { flexDirection: 'row', alignItems: 'center', padding: 4 },
  selectedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  typeRow: { gap: SPACING.sm, marginBottom: SPACING.md },
  typeChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  qtyPriceRow: { flexDirection: 'row', alignItems: 'flex-start' },
  qtyBox: { flexDirection: 'row', alignItems: 'center', minHeight: 48 },
  qtyBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcutsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  datePickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  shortcutChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
  },
  bottomBar: {
    padding: SPACING.lg,
    borderTopWidth: 1,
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
  customerOption: {
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
});
