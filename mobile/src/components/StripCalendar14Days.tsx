import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppTheme } from '../theme/tokens';
import { DailyLogItem, DayStatus } from '../types/domain';
import { getLastNDates } from '../utils/logicalDate';

interface Props {
  theme: AppTheme;
  today: string;
  logs: DailyLogItem[];
  onSelectDate: (logicalDate: string) => void;
}

const WEEKDAY_INITIALS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export function getColorForStatus(theme: AppTheme, status?: DayStatus): string {
  if (!status) return theme.semantic.unlogged;
  switch (status) {
    case 'on_plan':
      return theme.semantic.onPlan;
    case 'planned_flex':
      return theme.semantic.plannedFlex;
    case 'light_deviation':
      return theme.semantic.lightDev;
    case 'moderate_deviation':
      return theme.semantic.moderateDev;
    case 'heavy_deviation':
      return theme.semantic.heavyDev;
  }
}

export function StripCalendar14Days({
  theme,
  today,
  logs,
  onSelectDate,
}: Props) {
  const dates = getLastNDates(today, 14);
  const logMap = new Map(logs.map((l) => [l.logicalDate, l]));

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          Últimos 14 dias
        </Text>
        <Text style={[styles.hint, { color: theme.textMuted }]}>
          Toque para editar
        </Text>
      </View>

      <View style={styles.grid}>
        {dates.map((d) => {
          const entry = logMap.get(d);
          const [y, m, day] = d.split('-').map(Number);
          const weekday = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
          const bg = getColorForStatus(theme, entry?.status);
          const isToday = d === today;

          return (
            <TouchableOpacity
              key={d}
              onPress={() => onSelectDate(d)}
              style={[
                styles.dayCell,
                {
                  backgroundColor: bg,
                  borderColor: isToday ? theme.textPrimary : 'transparent',
                  borderWidth: isToday ? 2 : 0,
                },
              ]}
            >
              <Text style={styles.weekday}>{WEEKDAY_INITIALS[weekday]}</Text>
              <Text style={styles.dayNum}>{day}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  hint: {
    fontSize: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'space-between',
  },
  dayCell: {
    width: '12.5%',
    aspectRatio: 0.85,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    opacity: 0.85,
  },
  dayNum: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
