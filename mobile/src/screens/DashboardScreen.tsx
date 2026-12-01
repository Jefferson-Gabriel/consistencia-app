import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { CheckCircle2, Flame, Sparkles, Trophy } from 'lucide-react-native';
import React, { useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MetricCard } from '../components/MetricCard';
import { StripCalendar14Days } from '../components/StripCalendar14Days';
import { RootTabParamList } from '../navigation/RootNavigator';
import { useConsistencyStore } from '../store/useConsistencyStore';
import { darkTheme, lightTheme, STATUS_META } from '../theme/tokens';
import { getLogicalDate } from '../utils/logicalDate';

export function DashboardScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const {
    settings,
    logs,
    deviations,
    setSelectedEditingDate,
  } = useConsistencyStore();

  const theme = settings.theme === 'dark' ? darkTheme : lightTheme;
  const today = getLogicalDate(new Date(), settings.dayCutoffHour);

  const metrics = useMemo(
    () => useConsistencyStore.getState().getMetrics(),
    [logs, deviations, settings, today]
  );

  const todayLog = logs.find((l) => l.logicalDate === today);

  const targetStreak = Math.max(
    settings.currentTargetStreak,
    metrics.bestStreak > 0 ? metrics.bestStreak + 1 : settings.currentTargetStreak
  );
  const progressRatio = Math.min(1, metrics.currentStreak / targetStreak);

  const currentMonthPrefix = today.slice(0, 7);
  const monthDeviations = deviations.filter(
    (d) => !d.isPlanned && d.logicalDate.startsWith(currentMonthPrefix)
  );

  const handleOpenCheckIn = (dateToEdit?: string) => {
    setSelectedEditingDate(dateToEdit ?? today);
    navigation.navigate('Registrar');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Cabeçalho */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.greeting, { color: theme.textSecondary }]}>
              Olá, {settings.displayName}
            </Text>
            <Text style={[styles.brand, { color: theme.textPrimary }]}>
              Consistência
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Trophy size={15} color={theme.semantic.lightDev} />
            <Text style={[styles.badgeText, { color: theme.textPrimary }]}>
              Recorde: {metrics.bestStreak}d
            </Text>
          </View>
        </View>

        {/* Card Hero da Sequência Atual */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.heroTop}>
            <View style={styles.flameCircle}>
              <Flame size={28} color={theme.semantic.onPlan} />
            </View>
            <View style={styles.heroNumbers}>
              <Text style={[styles.heroCount, { color: theme.textPrimary }]}>
                {metrics.currentStreak}
              </Text>
              <Text style={[styles.heroUnit, { color: theme.textSecondary }]}>
                {metrics.currentStreak === 1
                  ? 'dia consecutivo sem desvios'
                  : 'dias consecutivos sem desvios'}
              </Text>
            </View>
          </View>

          {/* Barra de Progresso para Meta / Recorde */}
          <View style={styles.progressSection}>
            <View style={styles.progressLabels}>
              <Text style={[styles.progressText, { color: theme.textSecondary }]}>
                Meta atual: {targetStreak} dias
              </Text>
              <Text style={[styles.progressPct, { color: theme.semantic.onPlan }]}>
                {Math.round(progressRatio * 100)}%
              </Text>
            </View>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: theme.surfaceElevated },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.round(progressRatio * 100)}%`,
                    backgroundColor: theme.semantic.onPlan,
                  },
                ]}
              />
            </View>
          </View>

          {/* Frase Dinâmica Baseada em Dados Reais */}
          {metrics.dynamicPhrases[0] ? (
            <View
              style={[
                styles.insightBanner,
                { backgroundColor: theme.surfaceElevated },
              ]}
            >
              <Sparkles size={16} color={theme.semantic.plannedFlex} />
              <Text
                style={[styles.insightText, { color: theme.textPrimary }]}
              >
                {metrics.dynamicPhrases[0]}
              </Text>
            </View>
          ) : null}

          {/* CTA de Check-in Diário em Destaque */}
          <TouchableOpacity
            onPress={() => handleOpenCheckIn(today)}
            style={[
              styles.ctaButton,
              {
                backgroundColor: todayLog
                  ? theme.surfaceElevated
                  : theme.semantic.onPlan,
                borderColor: todayLog ? theme.semantic.onPlan : 'transparent',
                borderWidth: todayLog ? 1 : 0,
              },
            ]}
          >
            <CheckCircle2
              size={20}
              color={todayLog ? theme.semantic.onPlan : '#FFFFFF'}
            />
            <Text
              style={[
                styles.ctaText,
                { color: todayLog ? theme.textPrimary : '#FFFFFF' },
              ]}
            >
              {todayLog
                ? `Hoje: ${STATUS_META[todayLog.status].label} (Editar)`
                : 'Fazer Check-in de Hoje (<30s)'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Calendário Resumido de 14 dias */}
        <StripCalendar14Days
          theme={theme}
          today={today}
          logs={logs}
          onSelectDate={(d) => handleOpenCheckIn(d)}
        />

        {/* Grid de Indicadores Principais */}
        <View style={styles.metricsGrid}>
          <MetricCard
            theme={theme}
            label="Adesão Geral"
            value={`${metrics.adherencePercentage}%`}
            subtitle={`${metrics.totalOnPlanDays} no plano / ${metrics.totalLoggedDays} reg.`}
            accentColor={theme.semantic.onPlan}
          />
          <MetricCard
            theme={theme}
            label="Maior Sequência"
            value={`${metrics.bestStreak}d`}
            subtitle={`Média: ${metrics.avgStreak}d | Mediana: ${metrics.medianStreak}d`}
          />
          <MetricCard
            theme={theme}
            label="Menor Seq. Concluída"
            value={`${metrics.shortestCompletedStreak}d`}
            subtitle={`${metrics.completedStreaksCount} ciclos concluídos`}
          />
          <MetricCard
            theme={theme}
            label="Último Desvio"
            value={
              metrics.daysSinceLastDeviation === null
                ? 'Nenhum'
                : `Há ${metrics.daysSinceLastDeviation}d`
            }
            subtitle={
              metrics.nextDayRecoveryRate !== null
                ? `Retomada D+1: ${metrics.nextDayRecoveryRate}%`
                : 'Sem desvios registrados'
            }
          />
        </View>

        {/* Resumo de Desvios do Mês */}
        <View
          style={[
            styles.monthCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.monthTitle, { color: theme.textPrimary }]}>
            Desvios no mês atual ({monthDeviations.length})
          </Text>
          <View style={styles.intensityRow}>
            <View style={styles.intensityItem}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: theme.semantic.lightDev },
                ]}
              />
              <Text style={[styles.intensityLabel, { color: theme.textSecondary }]}>
                Leves:{' '}
                <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>
                  {monthDeviations.filter((d) => d.intensity === 'light').length}
                </Text>
              </Text>
            </View>
            <View style={styles.intensityItem}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: theme.semantic.moderateDev },
                ]}
              />
              <Text style={[styles.intensityLabel, { color: theme.textSecondary }]}>
                Médios:{' '}
                <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>
                  {monthDeviations.filter((d) => d.intensity === 'moderate').length}
                </Text>
              </Text>
            </View>
            <View style={styles.intensityItem}>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: theme.semantic.heavyDev },
                ]}
              />
              <Text style={[styles.intensityLabel, { color: theme.textSecondary }]}>
                Pesados:{' '}
                <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>
                  {monthDeviations.filter((d) => d.intensity === 'heavy').length}
                </Text>
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: { fontSize: 13, fontWeight: '500' },
  brand: { fontSize: 24, fontWeight: '800', letterSpacing: -0.5 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeText: { fontSize: 13, fontWeight: '700' },
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  flameCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(34, 197, 94, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroNumbers: { flex: 1 },
  heroCount: { fontSize: 42, fontWeight: '900', lineHeight: 46 },
  heroUnit: { fontSize: 14, fontWeight: '600' },
  progressSection: { gap: 6 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  progressText: { fontSize: 12, fontWeight: '600' },
  progressPct: { fontSize: 12, fontWeight: '800' },
  progressTrack: { height: 8, borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 4 },
  insightBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  insightText: { flex: 1, fontSize: 13, fontWeight: '500', lineHeight: 18 },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  ctaText: { fontSize: 15, fontWeight: '700' },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  monthCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  monthTitle: { fontSize: 15, fontWeight: '700' },
  intensityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  intensityItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  intensityLabel: { fontSize: 13 },
});
