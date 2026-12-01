import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft, ChevronRight, Edit3 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getColorForStatus } from '../components/StripCalendar14Days';
import { RootTabParamList } from '../navigation/RootNavigator';
import { useConsistencyStore } from '../store/useConsistencyStore';
import { darkTheme, lightTheme, STATUS_META } from '../theme/tokens';
import { DeviationIntensity } from '../types/domain';
import { formatShortDateBR, getLogicalDate } from '../utils/logicalDate';

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function CalendarScreen() {
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const { settings, logs, deviations, setSelectedEditingDate } =
    useConsistencyStore();

  const theme = settings.theme === 'dark' ? darkTheme : lightTheme;
  const today = getLogicalDate(new Date(), settings.dayCutoffHour);

  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [month, setMonth] = useState(Number(today.slice(5, 7)) - 1); // 0..11
  const [selectedDate, setSelectedDate] = useState<string>(today);
  const [intensityFilter, setIntensityFilter] = useState<
    'all' | DeviationIntensity
  >('all');

  const logMap = useMemo(
    () => new Map(logs.map((l) => [l.logicalDate, l])),
    [logs]
  );

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const cells: Array<{ date: string | null; day: number | null }> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ date: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(
        d
      ).padStart(2, '0')}`;
      cells.push({ date: iso, day: d });
    }
    return cells;
  }, [year, month]);

  const changeMonth = (delta: number) => {
    const dt = new Date(Date.UTC(year, month + delta, 1));
    setYear(dt.getUTCFullYear());
    setMonth(dt.getUTCMonth());
  };

  const selectedLog = logMap.get(selectedDate);
  const selectedDeviations = deviations.filter(
    (d) => d.logicalDate === selectedDate
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Navegação de Mês */}
        <View
          style={[
            styles.monthHeader,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <TouchableOpacity onPress={() => changeMonth(-1)} style={styles.arrow}>
            <ChevronLeft size={22} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.monthTitle, { color: theme.textPrimary }]}>
            {MONTH_NAMES[month]} {year}
          </Text>
          <TouchableOpacity onPress={() => changeMonth(1)} style={styles.arrow}>
            <ChevronRight size={22} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Filtro por Intensidade */}
        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: 'Todos' },
              { key: 'light', label: 'Leve' },
              { key: 'moderate', label: 'Médio' },
              { key: 'heavy', label: 'Pesado' },
            ] as const
          ).map((f) => {
            const active = intensityFilter === f.key;
            return (
              <TouchableOpacity
                key={f.key}
                onPress={() => setIntensityFilter(f.key)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active
                      ? theme.semantic.plannedFlex
                      : theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : theme.textSecondary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Grade Mensal */}
        <View
          style={[
            styles.calendarCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.weekHeader}>
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((w) => (
              <Text
                key={w}
                style={[styles.weekLabel, { color: theme.textMuted }]}
              >
                {w}
              </Text>
            ))}
          </View>

          <View style={styles.daysGrid}>
            {calendarCells.map((cell, idx) => {
              if (!cell.date || !cell.day) {
                return <View key={`empty-${idx}`} style={styles.dayBox} />;
              }

              const entry = logMap.get(cell.date);
              const matchesFilter =
                intensityFilter === 'all' ||
                (intensityFilter === 'light' &&
                  entry?.status === 'light_deviation') ||
                (intensityFilter === 'moderate' &&
                  entry?.status === 'moderate_deviation') ||
                (intensityFilter === 'heavy' &&
                  entry?.status === 'heavy_deviation');

              const cellColor = getColorForStatus(theme, entry?.status);
              const isSelected = cell.date === selectedDate;

              return (
                <TouchableOpacity
                  key={cell.date}
                  onPress={() => setSelectedDate(cell.date!)}
                  style={[
                    styles.dayBox,
                    {
                      backgroundColor: cellColor,
                      opacity: matchesFilter ? 1 : 0.22,
                      borderColor: isSelected ? theme.textPrimary : 'transparent',
                      borderWidth: isSelected ? 2 : 0,
                    },
                  ]}
                >
                  <Text style={styles.dayText}>{cell.day}</Text>
                  {entry?.isLateEntry ? <View style={styles.lateDot} /> : null}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Legenda de Cores (Seção 5) */}
          <View style={styles.legendWrap}>
            {[
              { label: 'No plano', color: theme.semantic.onPlan },
              { label: 'Flexível', color: theme.semantic.plannedFlex },
              { label: 'Leve', color: theme.semantic.lightDev },
              { label: 'Médio', color: theme.semantic.moderateDev },
              { label: 'Pesado', color: theme.semantic.heavyDev },
              { label: 'Sem reg.', color: theme.semantic.unlogged },
            ].map((item) => (
              <View key={item.label} style={styles.legendItem}>
                <View
                  style={[styles.legendDot, { backgroundColor: item.color }]}
                />
                <Text
                  style={[styles.legendText, { color: theme.textSecondary }]}
                >
                  {item.label}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Detalhes do Dia Selecionado */}
        <View
          style={[
            styles.detailCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.detailHeader}>
            <View>
              <Text style={[styles.detailDate, { color: theme.textPrimary }]}>
                {formatShortDateBR(selectedDate)}
              </Text>
              <Text
                style={[styles.detailStatus, { color: theme.textSecondary }]}
              >
                {selectedLog
                  ? STATUS_META[selectedLog.status].label
                  : 'Dia sem registro'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => {
                setSelectedEditingDate(selectedDate);
                navigation.navigate('Registrar');
              }}
              style={[
                styles.editBtn,
                { backgroundColor: theme.surfaceElevated },
              ]}
            >
              <Edit3 size={16} color={theme.textPrimary} />
              <Text style={[styles.editText, { color: theme.textPrimary }]}>
                Editar dia
              </Text>
            </TouchableOpacity>
          </View>

          {selectedDeviations.map((dev) => (
            <View
              key={dev.id}
              style={[
                styles.devRow,
                { backgroundColor: theme.surfaceElevated },
              ]}
            >
              <Text style={[styles.devTitle, { color: theme.textPrimary }]}>
                {dev.mealType}: {dev.foodDescription}
              </Text>
              <Text style={[styles.devSub, { color: theme.textSecondary }]}>
                Motivos: {dev.reasons.join(', ')}
              </Text>
            </View>
          ))}

          {selectedLog?.diaryNote ? (
            <Text style={[styles.diaryText, { color: theme.textSecondary }]}>
              “{selectedLog.diaryNote}”
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 32 },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
  },
  arrow: { padding: 8 },
  monthTitle: { fontSize: 17, fontWeight: '800' },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  calendarCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  weekLabel: {
    width: '13%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  dayBox: {
    width: '12.8%',
    aspectRatio: 1,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  lateDot: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  legendWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 6,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11 },
  detailCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailDate: { fontSize: 16, fontWeight: '800' },
  detailStatus: { fontSize: 13, marginTop: 2 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  editText: { fontSize: 13, fontWeight: '700' },
  devRow: { padding: 10, borderRadius: 10, gap: 2 },
  devTitle: { fontSize: 13, fontWeight: '700' },
  devSub: { fontSize: 12 },
  diaryText: { fontSize: 13, fontStyle: 'italic' },
});
