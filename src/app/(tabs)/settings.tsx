import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Database,
  Download,
  Moon,
  Sun,
  Type,
  Upload,
} from 'lucide-react-native';
import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppInput } from '../../components/ui/AppInput';
import { backupService } from '../../services/backupService';
import {
  DEFAULT_WHATSAPP_TEMPLATE,
  orderService,
} from '../../services/orderService';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';

export default function SettingsScreen() {
  const { isDark, toggleTheme, colors, fontSizes, fontScale, setFontScale } =
    useTheme();

  const [dbSize, setDbSize] = useState('0 KB');
  const [template, setTemplate] = useState(DEFAULT_WHATSAPP_TEMPLATE);
  const [busy, setBusy] = useState(false);

  const loadInfo = useCallback(async () => {
    const [size, tpl] = await Promise.all([
      backupService.getDatabaseSizeLabel(),
      orderService.getWhatsAppTemplate(),
    ]);
    setDbSize(size);
    setTemplate(tpl);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadInfo();
    }, [loadInfo])
  );

  const handleExport = async () => {
    setBusy(true);
    try {
      await backupService.exportBackup();
    } catch (err) {
      Alert.alert(
        'Erro ao exportar',
        err instanceof Error ? err.message : 'Não foi possível exportar.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = () => {
    Alert.alert(
      'Restaurar Backup',
      'Isso substituirá todos os dados atuais pelo arquivo selecionado. Deseja continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Selecionar Arquivo',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              const restored = await backupService.restoreBackup();
              if (restored) {
                await loadInfo();
                Alert.alert(
                  'Sucesso',
                  'Backup restaurado e validado com sucesso!'
                );
              }
            } catch (err) {
              Alert.alert(
                'Erro ao restaurar',
                err instanceof Error
                  ? err.message
                  : 'Arquivo inválido ou corrompido.'
              );
            } finally {
              setBusy(false);
            }
          },
        },
      ]
    );
  };

  const handleSaveTemplate = async () => {
    await orderService.setWhatsAppTemplate(template);
    Alert.alert('Salvo', 'Mensagem padrão de retirada atualizada.');
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={['top']}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text
          style={[
            styles.title,
            { color: colors.text, fontSize: fontSizes.display },
          ]}
        >
          Ajustes
        </Text>

        {/* Aparência */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.textSecondary, fontSize: fontSizes.caption },
          ]}
        >
          APARÊNCIA & ACESSIBILIDADE
        </Text>
        <AppCard style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowLeft}>
              {isDark ? (
                <Moon color={colors.primary} size={20} />
              ) : (
                <Sun color={colors.warning} size={20} />
              )}
              <View style={styles.rowText}>
                <Text
                  style={{
                    color: colors.text,
                    fontSize: fontSizes.subtitle,
                    fontWeight: '600',
                  }}
                >
                  Tema Escuro (Dark Mode)
                </Text>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: fontSizes.caption,
                  }}
                >
                  {isDark ? 'Ativado' : 'Desativado'}
                </Text>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
            />
          </View>

          <View
            style={[styles.divider, { backgroundColor: colors.border }]}
          />

          <View style={styles.rowLeft}>
            <Type color={colors.primary} size={20} />
            <Text
              style={{
                color: colors.text,
                fontSize: fontSizes.subtitle,
                fontWeight: '600',
                marginLeft: SPACING.md,
              }}
            >
              Tamanho da Fonte
            </Text>
          </View>
          <View style={styles.fontOptions}>
            {(
              [
                { key: 'normal', label: 'Médio (Padrão)' },
                { key: 'large', label: 'Grande' },
              ] as const
            ).map((opt) => {
              const active = fontScale === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => setFontScale(opt.key)}
                  style={[
                    styles.fontChip,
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
                      color: active ? colors.white : colors.text,
                      fontSize: fontSizes.body,
                      fontWeight: '600',
                    }}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </AppCard>

        {/* Dados e Segurança */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.textSecondary, fontSize: fontSizes.caption },
          ]}
        >
          DADOS E SEGURANÇA (100% OFFLINE)
        </Text>
        <AppCard style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowLeft}>
              <Database color={colors.primary} size={20} />
              <View style={styles.rowText}>
                <Text
                  style={{
                    color: colors.text,
                    fontSize: fontSizes.subtitle,
                    fontWeight: '600',
                  }}
                >
                  Armazenamento Local
                </Text>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: fontSizes.caption,
                  }}
                >
                  Banco SQLite: {dbSize}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.backupActions}>
            <AppButton
              title="Exportar Backup (.db)"
              onPress={handleExport}
              icon={<Upload color={colors.white} size={18} />}
              loading={busy}
              fullWidth
            />
            <AppButton
              title="Restaurar Backup (.db)"
              onPress={handleRestore}
              variant="outline"
              icon={<Download color={colors.primary} size={18} />}
              disabled={busy}
              fullWidth
              style={{ marginTop: SPACING.sm }}
            />
          </View>
        </AppCard>

        {/* Preferências WhatsApp */}
        <Text
          style={[
            styles.sectionTitle,
            { color: colors.textSecondary, fontSize: fontSizes.caption },
          ]}
        >
          MENSAGEM DE RETIRADA (WHATSAPP)
        </Text>
        <AppCard style={styles.card}>
          <AppInput
            label="Variáveis: {cliente}, {numero}, {total}, {saldo}"
            value={template}
            onChangeText={setTemplate}
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />
          <AppButton
            title="Salvar Mensagem"
            onPress={handleSaveTemplate}
            variant="secondary"
            fullWidth
          />
        </AppCard>

        {/* Sobre */}
        <Text
          style={[
            styles.about,
            { color: colors.textMuted, fontSize: fontSizes.caption },
          ]}
        >
          PocketTrim v1.0.0 (MVP) • 100% Offline
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: SPACING.lg, paddingBottom: SPACING.xxl },
  title: { fontWeight: '700', marginBottom: SPACING.lg },
  sectionTitle: {
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: SPACING.sm,
    marginTop: SPACING.sm,
  },
  card: { marginBottom: SPACING.lg },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rowText: { marginLeft: SPACING.md, flex: 1 },
  divider: { height: 1, marginVertical: SPACING.md },
  fontOptions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  fontChip: {
    flex: 1,
    minHeight: 48,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backupActions: {
    marginTop: SPACING.lg,
  },
  about: {
    textAlign: 'center',
    marginTop: SPACING.md,
  },
});
