import { Cloud, Moon, RefreshCw, Shield, Sun, Trash2 } from 'lucide-react-native';
import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useConsistencyStore } from '../store/useConsistencyStore';
import { darkTheme, lightTheme } from '../theme/tokens';

export function ProfileScreen() {
  const {
    settings,
    pendingMutations,
    lastSyncedAt,
    isSyncing,
    updateSettings,
    syncNow,
    resetAllData,
    loadDemoHistory,
  } = useConsistencyStore();

  const theme = settings.theme === 'dark' ? darkTheme : lightTheme;

  const confirmReset = () => {
    Alert.alert(
      'Excluir todos os registros?',
      'Esta ação apaga permanentemente seus check-ins e desvios locais (LGPD).',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir tudo',
          style: 'destructive',
          onPress: () => resetAllData(),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
          Perfil e Configurações
        </Text>

        {/* Identidade e Meta */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            Objetivo Pessoal
          </Text>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Nome ou apelido
          </Text>
          <TextInput
            value={settings.displayName}
            onChangeText={(v) => updateSettings({ displayName: v })}
            style={[
              styles.input,
              {
                backgroundColor: theme.surfaceElevated,
                color: theme.textPrimary,
                borderColor: theme.border,
              },
            ]}
          />

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Meta de sequência (dias)
          </Text>
          <View style={styles.goalRow}>
            {[7, 14, 21, 30, 60, 90].map((days) => {
              const active = settings.currentTargetStreak === days;
              return (
                <TouchableOpacity
                  key={days}
                  onPress={() => updateSettings({ currentTargetStreak: days })}
                  style={[
                    styles.goalPill,
                    {
                      backgroundColor: active
                        ? theme.semantic.onPlan
                        : theme.surfaceElevated,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : theme.textPrimary,
                      fontWeight: '700',
                      fontSize: 13,
                    }}
                  >
                    {days}d
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Regras de Cálculo (Seção 14 e 18) */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            Regras de Consistência
          </Text>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchTitle, { color: theme.textPrimary }]}>
                Contar flexibilidade planejada na adesão
              </Text>
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                Inclui dias azuis no percentual geral de adesão
              </Text>
            </View>
            <Switch
              value={settings.countFlexAsAdherent}
              onValueChange={(v) => updateSettings({ countFlexAsAdherent: v })}
              trackColor={{ true: theme.semantic.onPlan }}
            />
          </View>

          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.switchTitle, { color: theme.textPrimary }]}>
                Dia sem registro quebra sequência
              </Text>
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                Dias cinzas encerram o ciclo ativo se não preenchidos
              </Text>
            </View>
            <Switch
              value={settings.unloggedDayBreaksStreak}
              onValueChange={(v) =>
                updateSettings({ unloggedDayBreaksStreak: v })
              }
              trackColor={{ true: theme.semantic.onPlan }}
            />
          </View>

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Horário de encerramento do dia (madrugada)
          </Text>
          <View style={styles.goalRow}>
            {[0, 1, 2, 3, 4].map((hr) => {
              const active = settings.dayCutoffHour === hr;
              return (
                <TouchableOpacity
                  key={hr}
                  onPress={() => updateSettings({ dayCutoffHour: hr })}
                  style={[
                    styles.goalPill,
                    {
                      backgroundColor: active
                        ? theme.semantic.plannedFlex
                        : theme.surfaceElevated,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? '#FFFFFF' : theme.textPrimary,
                      fontWeight: '700',
                      fontSize: 13,
                    }}
                  >
                    0{hr}:00
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Aparência & Sincronização Offline */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.switchRow}>
            <View style={styles.iconRow}>
              {settings.theme === 'dark' ? (
                <Moon size={18} color={theme.textPrimary} />
              ) : (
                <Sun size={18} color={theme.textPrimary} />
              )}
              <Text style={[styles.switchTitle, { color: theme.textPrimary }]}>
                Modo Escuro (Padrão)
              </Text>
            </View>
            <Switch
              value={settings.theme === 'dark'}
              onValueChange={(v) =>
                updateSettings({ theme: v ? 'dark' : 'light' })
              }
              trackColor={{ true: theme.semantic.onPlan }}
            />
          </View>

          <View style={styles.syncBox}>
            <View style={styles.iconRow}>
              <Cloud size={18} color={theme.semantic.plannedFlex} />
              <Text style={[styles.switchSub, { color: theme.textSecondary }]}>
                Fila offline: {pendingMutations.length} pendente(s)
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => syncNow()}
              style={[
                styles.smallBtn,
                { backgroundColor: theme.surfaceElevated },
              ]}
            >
              <RefreshCw size={14} color={theme.textPrimary} />
              <Text style={[styles.smallBtnText, { color: theme.textPrimary }]}>
                {isSyncing ? 'Sincronizando...' : 'Sincronizar'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Privacidade & LGPD */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.iconRow}>
            <Shield size={18} color={theme.semantic.onPlan} />
            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
              Privacidade e Dados (LGPD)
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => loadDemoHistory()}
            style={[
              styles.actionBtn,
              { backgroundColor: theme.surfaceElevated },
            ]}
          >
            <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>
              Carregar histórico de demonstração (20 dias)
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={confirmReset}
            style={[
              styles.actionBtn,
              { backgroundColor: 'rgba(239, 68, 68, 0.14)' },
            ]}
          >
            <Trash2 size={16} color={theme.semantic.heavyDev} />
            <Text
              style={{ color: theme.semantic.heavyDev, fontWeight: '700' }}
            >
              Excluir permanentemente meus dados
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 36 },
  screenTitle: { fontSize: 22, fontWeight: '800' },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '600' },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  goalRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  goalPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTitle: { fontSize: 14, fontWeight: '700' },
  switchSub: { fontSize: 12, marginTop: 2 },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  syncBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  smallBtnText: { fontSize: 12, fontWeight: '700' },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
});
