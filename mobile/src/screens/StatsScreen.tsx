import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MetricCard } from '../components/MetricCard';
import { useConsistencyStore } from '../store/useConsistencyStore';
import { darkTheme, lightTheme } from '../theme/tokens';
import { getLogicalDate } from '../utils/logicalDate';

const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export function StatsScreen() {
  const { settings, logs, deviations } = useConsistencyStore();
  const theme = settings.theme === 'dark' ? darkTheme : lightTheme;
  const today = getLogicalDate(new Date(), settings.dayCutoffHour);

  const metrics = useMemo(
    () => useConsistencyStore.getState().getMetrics(),
    [logs, deviations, settings, today]
  );

  const topReasons = Object.entries(metrics.behavioral.byReason)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const topMeals = Object.entries(metrics.behavioral.byMeal)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const maxWeekdayCount = Math.max(
    1,
    ...Object.values(metrics.behavioral.byWeekday)
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
          Estatísticas e Padrões
        </Text>

        {/* Sequências & Recordes (Seção 4 e 6) */}
        <View style={styles.grid}>
          <MetricCard
            theme={theme}
            label="Sequência Atual"
            value={`${metrics.currentStreak}d`}
            subtitle={`Check-ins seguidos: ${metrics.currentCheckinStreak}d`}
            accentColor={theme.semantic.onPlan}
          />
          <MetricCard
            theme={theme}
            label="Recorde Histórico"
            value={`${metrics.bestStreak}d`}
            subtitle={`Sem pesados: ${metrics.bestStreakNoHeavy}d`}
          />
          <MetricCard
            theme={theme}
            label="Média / Mediana"
            value={`${metrics.avgStreak}d / ${metrics.medianStreak}d`}
            subtitle={`Menor concluída: ${metrics.shortestCompletedStreak}d`}
          />
          <MetricCard
            theme={theme}
            label="Retomada Média"
            value={
              metrics.avgRecoveryDays !== null
                ? `${metrics.avgRecoveryDays}d`
                : '-'
            }
            subtitle={
              metrics.nextDayRecoveryRate !== null
                ? `No dia seguinte: ${metrics.nextDayRecoveryRate}%`
                : 'Sem desvios'
            }
            accentColor={theme.semantic.plannedFlex}
          />
        </View>

        {/* Gráfico: Desvios por Dia da Semana */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            Incidência por Dia da Semana
          </Text>
          <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
            Dias úteis: {metrics.behavioral.weekendVsWeekday.weekdayDeviations} •
            Finais de semana:{' '}
            {metrics.behavioral.weekendVsWeekday.weekendDeviations}
          </Text>

          <View style={styles.barChartRow}>
            {[0, 1, 2, 3, 4, 5, 6].map((wd) => {
              const count = metrics.behavioral.byWeekday[wd] ?? 0;
              const heightPct = Math.round((count / maxWeekdayCount) * 100);
              return (
                <View key={wd} style={styles.barCol}>
                  <Text style={[styles.barVal, { color: theme.textSecondary }]}>
                    {count}
                  </Text>
                  <View
                    style={[
                      styles.barTrack,
                      { backgroundColor: theme.surfaceElevated },
                    ]}
                  >
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${Math.max(8, heightPct)}%`,
                          backgroundColor:
                            wd === 0 || wd === 6
                              ? theme.semantic.moderateDev
                              : theme.semantic.plannedFlex,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.barLabel, { color: theme.textMuted }]}>
                    {WEEKDAYS_SHORT[wd]}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Principais Motivos */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            Principais Motivos de Desvio
          </Text>
          {topReasons.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              Nenhum desvio registrado ainda.
            </Text>
          ) : (
            topReasons.map(([reason, count]) => {
              const pct = Math.round(
                (count / Math.max(1, metrics.totalDeviationsCount)) * 100
              );
              return (
                <View key={reason} style={styles.horizontalRow}>
                  <View style={styles.horizontalLabels}>
                    <Text
                      style={[
                        styles.horizontalName,
                        { color: theme.textPrimary },
                      ]}
                    >
                      {reason}
                    </Text>
                    <Text
                      style={[
                        styles.horizontalCount,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {count}x ({pct}%)
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.hTrack,
                      { backgroundColor: theme.surfaceElevated },
                    ]}
                  >
                    <View
                      style={[
                        styles.hFill,
                        {
                          width: `${pct}%`,
                          backgroundColor: theme.semantic.moderateDev,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Refeições com Maior Incidência */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            Refeições com Mais Desvios
          </Text>
          {topMeals.length === 0 ? (
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              Sem registros de desvios por refeição.
            </Text>
          ) : (
            topMeals.map(([meal, count]) => (
              <View key={meal} style={styles.mealRow}>
                <Text style={[styles.mealName, { color: theme.textPrimary }]}>
                  {meal}
                </Text>
                <Text
                  style={[
                    styles.mealBadge,
                    {
                      backgroundColor: theme.surfaceElevated,
                      color: theme.textPrimary,
                    },
                  ]}
                >
                  {count} registro(s)
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  screenTitle: { fontSize: 22, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  cardSub: { fontSize: 12 },
  barChartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 130,
    paddingTop: 10,
  },
  barCol: { alignItems: 'center', flex: 1, gap: 4 },
  barVal: { fontSize: 11, fontWeight: '700' },
  barTrack: {
    width: 18,
    height: 80,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 8 },
  barLabel: { fontSize: 11, fontWeight: '600' },
  horizontalRow: { gap: 4 },
  horizontalLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  horizontalName: { fontSize: 13, fontWeight: '600' },
  horizontalCount: { fontSize: 12 },
  hTrack: { height: 7, borderRadius: 4, overflow: 'hidden' },
  hFill: { height: '100%', borderRadius: 4 },
  mealRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mealName: { fontSize: 14, fontWeight: '600' },
  mealBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: { fontSize: 13 },
});
