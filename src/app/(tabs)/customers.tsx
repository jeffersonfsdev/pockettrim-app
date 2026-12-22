import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MessageCircle, Plus, Search, X } from 'lucide-react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { customerRepository } from '../../repositories/customerRepository';
import { orderService } from '../../services/orderService';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';
import { CustomerWithStats } from '../../types/models';
import { formatCurrency } from '../../utils/currency';

type CustomerFilter = 'ALL' | 'MOST_ACTIVE' | 'PENDING';

export default function CustomersScreen() {
  const { colors, fontSizes } = useTheme();
  const router = useRouter();

  const [customers, setCustomers] = useState<CustomerWithStats[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CustomerFilter>('ALL');

  const [modalVisible, setModalVisible] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCustomers = useCallback(async () => {
    const data = await customerRepository.findAll(search);
    setCustomers(data);
  }, [search]);

  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [loadCustomers])
  );

  const filteredCustomers = useMemo(() => {
    if (filter === 'PENDING') {
      return customers.filter((c) => c.pending_amount > 0);
    }
    if (filter === 'MOST_ACTIVE') {
      return [...customers].sort((a, b) => b.order_count - a.order_count);
    }
    return customers;
  }, [customers, filter]);

  const handleCreateCustomer = async () => {
    if (!name.trim()) {
      Alert.alert('Atenção', 'Informe o nome do cliente.');
      return;
    }
    setSaving(true);
    try {
      await customerRepository.create({ name, phone, notes });
      setName('');
      setPhone('');
      setNotes('');
      setModalVisible(false);
      await loadCustomers();
    } catch (err) {
      Alert.alert('Erro', err instanceof Error ? err.message : 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  const getInitials = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  };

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
          Clientes
        </Text>
        <TouchableOpacity
          onPress={() => setModalVisible(true)}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Plus color={colors.white} size={20} />
          <Text
            style={[
              styles.addBtnText,
              { color: colors.white, fontSize: fontSizes.caption },
            ]}
          >
            Novo Cliente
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
          placeholder="Buscar por nome ou telefone..."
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

      {/* Filter Chips */}
      <View style={styles.chipsRow}>
        {(
          [
            { key: 'ALL', label: 'Todos' },
            { key: 'MOST_ACTIVE', label: 'Mais ativos' },
            { key: 'PENDING', label: 'Com pendência' },
          ] as const
        ).map((f) => {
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
      </View>

      <FlatList
        data={filteredCustomers}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <AppCard
            style={styles.card}
            onPress={() => router.push(`/customers/${item.id}`)}
          >
            <View style={styles.cardRow}>
              <View
                style={[
                  styles.avatar,
                  { backgroundColor: colors.secondaryTint },
                ]}
              >
                <Text
                  style={[
                    styles.avatarText,
                    { color: colors.primary, fontSize: fontSizes.subtitle },
                  ]}
                >
                  {getInitials(item.name)}
                </Text>
              </View>

              <View style={styles.infoCol}>
                <Text
                  style={[
                    styles.customerName,
                    { color: colors.text, fontSize: fontSizes.subtitle },
                  ]}
                >
                  {item.name}
                </Text>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: fontSizes.caption,
                  }}
                >
                  {item.phone || 'Sem telefone'} • {item.order_count}{' '}
                  {item.order_count === 1 ? 'pedido' : 'pedidos'}
                </Text>
                {item.notes ? (
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: fontSizes.caption,
                      marginTop: 2,
                    }}
                    numberOfLines={1}
                  >
                    {item.notes}
                  </Text>
                ) : null}
                {item.pending_amount > 0 ? (
                  <StatusBadge
                    label={`Pendente: ${formatCurrency(item.pending_amount)}`}
                    tone="danger"
                    style={{ marginTop: SPACING.xs }}
                  />
                ) : null}
              </View>

              {item.phone ? (
                <TouchableOpacity
                  onPress={() => orderService.openWhatsAppChat(item.phone!)}
                  style={[
                    styles.waBtn,
                    { backgroundColor: colors.successBg },
                  ]}
                >
                  <MessageCircle color={colors.success} size={20} />
                </TouchableOpacity>
              ) : null}
            </View>
          </AppCard>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ color: colors.textMuted, fontSize: fontSizes.body }}>
              Nenhum cliente cadastrado ainda.
            </Text>
          </View>
        }
      />

      {/* Modal Novo Cliente */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View
            style={[styles.modalContent, { backgroundColor: colors.surface }]}
          >
            <View style={styles.modalHeader}>
              <Text
                style={[
                  styles.modalTitle,
                  { color: colors.text, fontSize: fontSizes.title },
                ]}
              >
                Novo Cliente
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X color={colors.textMuted} size={22} />
              </TouchableOpacity>
            </View>

            <AppInput
              label="Nome *"
              value={name}
              onChangeText={setName}
              placeholder="Ex.: Maria Silva"
            />
            <AppInput
              label="WhatsApp / Telefone"
              value={phone}
              onChangeText={setPhone}
              placeholder="Ex.: 11999998888"
              keyboardType="phone-pad"
            />
            <AppInput
              label="Observações (medidas, preferências)"
              value={notes}
              onChangeText={setNotes}
              placeholder="Ex.: Gosta da barra mais curta"
              multiline
            />

            <AppButton
              title="Salvar Cliente"
              onPress={handleCreateCustomer}
              loading={saving}
              fullWidth
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
  title: { fontWeight: '700' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    minHeight: 40,
    borderRadius: RADIUS.full,
  },
  addBtnText: { fontWeight: '700', marginLeft: 4 },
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
  searchInput: { flex: 1, marginLeft: SPACING.sm, paddingVertical: SPACING.sm },
  chipsRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    minHeight: 38,
    justifyContent: 'center',
  },
  list: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.xxl },
  card: { marginBottom: SPACING.md },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  avatarText: { fontWeight: '700' },
  infoCol: { flex: 1 },
  customerName: { fontWeight: '700', marginBottom: 2 },
  waBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
  },
  empty: { paddingVertical: SPACING.xxl, alignItems: 'center' },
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
    marginBottom: SPACING.lg,
  },
  modalTitle: { fontWeight: '700' },
});
