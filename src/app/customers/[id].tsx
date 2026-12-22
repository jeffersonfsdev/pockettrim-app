import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { OrderCard } from '../../components/OrderCard';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { customerRepository } from '../../repositories/customerRepository';
import { orderService } from '../../services/orderService';
import { useTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';
import { OrderListItem } from '../../types/models';

export default function CustomerDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const customerId = Number(id);
  const { colors, fontSizes } = useTheme();
  const router = useRouter();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!customerId) return;
    const [cust, custOrders] = await Promise.all([
      customerRepository.findById(customerId),
      orderService.listOrders({ customerId }),
    ]);
    if (cust) {
      setName(cust.name);
      setPhone(cust.phone || '');
      setNotes(cust.notes || '');
    }
    setOrders(custOrders);
  }, [customerId]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Atenção', 'O nome é obrigatório.');
      return;
    }
    setSaving(true);
    try {
      await customerRepository.update(customerId, { name, phone, notes });
      Alert.alert('Salvo', 'Dados do cliente atualizados.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.scroll}
    >
      <AppCard style={styles.card}>
        <AppInput label="Nome *" value={name} onChangeText={setName} />
        <AppInput
          label="WhatsApp / Telefone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <AppInput
          label="Observações"
          value={notes}
          onChangeText={setNotes}
          multiline
        />
        <AppButton
          title="Salvar Alterações"
          onPress={handleSave}
          loading={saving}
          fullWidth
        />
      </AppCard>

      <Text
        style={[
          styles.sectionTitle,
          { color: colors.text, fontSize: fontSizes.title },
        ]}
      >
        Histórico de Pedidos ({orders.length})
      </Text>

      {orders.length ? (
        orders.map((o) => (
          <OrderCard
            key={o.id}
            order={o}
            onPress={() => router.push(`/orders/${o.id}`)}
          />
        ))
      ) : (
        <AppCard>
          <Text style={{ color: colors.textMuted, fontSize: fontSizes.body }}>
            Nenhum pedido registrado para este cliente.
          </Text>
        </AppCard>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  card: { marginBottom: SPACING.xl },
  sectionTitle: { fontWeight: '700', marginBottom: SPACING.md },
});
