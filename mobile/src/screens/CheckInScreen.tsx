import * as Haptics from 'expo-haptics';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useConsistencyStore } from '../store/useConsistencyStore';
import { darkTheme, lightTheme, STATUS_META } from '../theme/tokens';
import { DeviationIntensity } from '../types/domain';
import {
  addDaysToLogicalDate,
  formatShortDateBR,
  getLogicalDate,
} from '../utils/logicalDate';

export function CheckInScreen() {
  const {
    settings,
    logs,
    deviations,
    selectedEditingDate,
    setSelectedEditingDate,
    quickCheckIn,
    saveDeviationEntry,
    deleteDeviation,
    updateDiaryNote,
  } = useConsistencyStore();

  const theme = settings.theme === 'dark' ? darkTheme : lightTheme;
  const today = getLogicalDate(new Date(), settings.dayCutoffHour);
  const activeDate = selectedEditingDate ?? today;

  const existingLog = logs.find((l) => l.logicalDate === activeDate);
  const dayDeviations = deviations.filter((d) => d.logicalDate === activeDate);

  const [showDeviationForm, setShowDeviationForm] = useState(false);
  const [intensity, setIntensity] = useState<DeviationIntensity>('light');
  const [mealType, setMealType] = useState(settings.meals[2] ?? 'Almoço');
  const [foodDescription, setFoodDescription] = useState('');
  const [approxQuantity, setApproxQuantity] = useState('');
  const [selectedReasons, setSelectedReasons] = useState<string[]>([
    settings.reasons[0] ?? 'Vontade de comer algo específico',
  ]);
  const [emotion, setEmotion] = useState('');
  const [hadPhysicalHunger, setHadPhysicalHunger] = useState<boolean>(false);
  const [nextTimePlan, setNextTimePlan] = useState('');
  const [diaryNote, setDiaryNote] = useState(existingLog?.diaryNote ?? '');

  useEffect(() => {
    setDiaryNote(existingLog?.diaryNote ?? '');
    setShowDeviationForm(false);
  }, [activeDate]);

  const toggleReason = (reason: string) => {
    setSelectedReasons((prev) =>
      prev.includes(reason)
        ? prev.length > 1
          ? prev.filter((r) => r !== reason)
          : prev
        : [...prev, reason]
    );
  };

  const handleFastCheckIn = (status: 'on_plan' | 'planned_flex') => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {}
    );
    quickCheckIn(activeDate, status, diaryNote.trim() || undefined);
    Alert.alert(
      'Check-in registrado!',
      `${formatShortDateBR(activeDate)} marcado como "${STATUS_META[status].label}".`
    );
  };

  const handleAddDeviation = () => {
    if (!foodDescription.trim()) {
      Alert.alert(
        'Campo obrigatório',
        'Informe o que foi consumido para registrar o desvio.'
      );
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    saveDeviationEntry({
      logicalDate: activeDate,
      mealType,
      foodDescription: foodDescription.trim(),
      approxQuantity: approxQuantity.trim() || undefined,
      intensity,
      isPlanned: false,
      reasons: selectedReasons,
      emotions: emotion.trim() ? [emotion.trim()] : [],
      hadPhysicalHunger,
      nextTimePlan: nextTimePlan.trim() || undefined,
      diaryNote: diaryNote.trim() || undefined,
    });

    setFoodDescription('');
    setApproxQuantity('');
    setEmotion('');
    setNextTimePlan('');
    setShowDeviationForm(false);
  };

  const isPastDate = activeDate < today;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Seletor de Data Lógica (permite editar dias anteriores) */}
        <View
          style={[
            styles.dateBar,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <TouchableOpacity
            onPress={() =>
              setSelectedEditingDate(addDaysToLogicalDate(activeDate, -1))
            }
            style={styles.navBtn}
          >
            <ChevronLeft size={22} color={theme.textPrimary} />
          </TouchableOpacity>

          <View style={styles.dateCenter}>
            <Text style={[styles.dateTitle, { color: theme.textPrimary }]}>
              {activeDate === today
                ? `Hoje • ${formatShortDateBR(activeDate)}`
                : formatShortDateBR(activeDate)}
            </Text>
            {isPastDate ? (
              <View style={styles.lateTag}>
                <Clock size={12} color={theme.semantic.lightDev} />
                <Text
                  style={[styles.lateText, { color: theme.semantic.lightDev }]}
                >
                  Registro retroativo
                </Text>
              </View>
            ) : null}
          </View>

          <TouchableOpacity
            disabled={activeDate >= today}
            onPress={() =>
              setSelectedEditingDate(addDaysToLogicalDate(activeDate, 1))
            }
            style={[styles.navBtn, { opacity: activeDate >= today ? 0.3 : 1 }]}
          >
            <ChevronRight size={22} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Check-in Rápido (<30 segundos) */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Como foi sua alimentação neste dia?
          </Text>
          <Text style={[styles.sectionSub, { color: theme.textSecondary }]}>
            Toque único para dias consistentes ou registre um ou mais desvios abaixo.
          </Text>

          <TouchableOpacity
            onPress={() => handleFastCheckIn('on_plan')}
            style={[
              styles.classBtn,
              {
                backgroundColor:
                  existingLog?.status === 'on_plan'
                    ? theme.semantic.onPlan
                    : theme.surfaceElevated,
                borderColor: theme.semantic.onPlan,
              },
            ]}
          >
            <Check
              size={20}
              color={
                existingLog?.status === 'on_plan'
                  ? '#FFFFFF'
                  : theme.semantic.onPlan
              }
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.classBtnTitle,
                  {
                    color:
                      existingLog?.status === 'on_plan'
                        ? '#FFFFFF'
                        : theme.textPrimary,
                  },
                ]}
              >
                Dentro do planejamento
              </Text>
              <Text
                style={[
                  styles.classBtnDesc,
                  {
                    color:
                      existingLog?.status === 'on_plan'
                        ? 'rgba(255,255,255,0.85)'
                        : theme.textSecondary,
                  },
                ]}
              >
                Mantém a sequência ativa (Verde)
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleFastCheckIn('planned_flex')}
            style={[
              styles.classBtn,
              {
                backgroundColor:
                  existingLog?.status === 'planned_flex'
                    ? theme.semantic.plannedFlex
                    : theme.surfaceElevated,
                borderColor: theme.semantic.plannedFlex,
              },
            ]}
          >
            <Check
              size={20}
              color={
                existingLog?.status === 'planned_flex'
                  ? '#FFFFFF'
                  : theme.semantic.plannedFlex
              }
            />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.classBtnTitle,
                  {
                    color:
                      existingLog?.status === 'planned_flex'
                        ? '#FFFFFF'
                        : theme.textPrimary,
                  },
                ]}
              >
                Flexibilidade planejada
              </Text>
              <Text
                style={[
                  styles.classBtnDesc,
                  {
                    color:
                      existingLog?.status === 'planned_flex'
                        ? 'rgba(255,255,255,0.85)'
                        : theme.textSecondary,
                  },
                ]}
              >
                Refeição livre prevista — não interrompe a sequência (Azul)
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowDeviationForm((v) => !v)}
            style={[
              styles.addDevToggle,
              {
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.semantic.moderateDev,
              },
            ]}
          >
            <Plus size={18} color={theme.semantic.moderateDev} />
            <Text style={[styles.addDevText, { color: theme.textPrimary }]}>
              {showDeviationForm
                ? 'Fechar formulário de desvio'
                : 'Registrar desvio alimentar (Leve, Médio ou Pesado)'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Formulário de Desvio (Seção 3) */}
        {showDeviationForm ? (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              Detalhes do Desvio
            </Text>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Intensidade do desvio
            </Text>
            <View style={styles.chipRow}>
              {(
                [
                  { key: 'light', label: 'Leve', color: theme.semantic.lightDev },
                  {
                    key: 'moderate',
                    label: 'Médio',
                    color: theme.semantic.moderateDev,
                  },
                  {
                    key: 'heavy',
                    label: 'Pesado',
                    color: theme.semantic.heavyDev,
                  },
                ] as const
              ).map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => setIntensity(opt.key)}
                  style={[
                    styles.intensityChip,
                    {
                      backgroundColor:
                        intensity === opt.key ? opt.color : theme.surfaceElevated,
                      borderColor: opt.color,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: intensity === opt.key ? '#FFFFFF' : theme.textPrimary,
                      fontWeight: '700',
                      fontSize: 13,
                    }}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Refeição
            </Text>
            <View style={styles.chipWrap}>
              {settings.meals.map((m) => {
                const active = mealType === m;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setMealType(m)}
                    style={[
                      styles.tagChip,
                      {
                        backgroundColor: active
                          ? theme.semantic.plannedFlex
                          : theme.surfaceElevated,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: active ? '#FFFFFF' : theme.textSecondary,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              O que comeu? *
            </Text>
            <TextInput
              value={foodDescription}
              onChangeText={setFoodDescription}
              placeholder="Ex.: 2 fatias de bolo de chocolate"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceElevated,
                  color: theme.textPrimary,
                  borderColor: theme.border,
                },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Motivo(s) do desvio
            </Text>
            <View style={styles.chipWrap}>
              {settings.reasons.map((r) => {
                const selected = selectedReasons.includes(r);
                return (
                  <TouchableOpacity
                    key={r}
                    onPress={() => toggleReason(r)}
                    style={[
                      styles.tagChip,
                      {
                        backgroundColor: selected
                          ? theme.semantic.moderateDev
                          : theme.surfaceElevated,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selected ? '#FFFFFF' : theme.textSecondary,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {r}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Fome física ou vontade emocional?
            </Text>
            <View style={styles.chipRow}>
              <TouchableOpacity
                onPress={() => setHadPhysicalHunger(true)}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: hadPhysicalHunger
                      ? theme.semantic.onPlan
                      : theme.surfaceElevated,
                  },
                ]}
              >
                <Text
                  style={{
                    color: hadPhysicalHunger ? '#FFFFFF' : theme.textSecondary,
                    fontWeight: '600',
                    fontSize: 12,
                  }}
                >
                  Estava com fome
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setHadPhysicalHunger(false)}
                style={[
                  styles.tagChip,
                  {
                    backgroundColor: !hadPhysicalHunger
                      ? theme.semantic.plannedFlex
                      : theme.surfaceElevated,
                  },
                ]}
              >
                <Text
                  style={{
                    color: !hadPhysicalHunger ? '#FFFFFF' : theme.textSecondary,
                    fontWeight: '600',
                    fontSize: 12,
                  }}
                >
                  Apenas vontade
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              Como estava se sentindo? (Opcional)
            </Text>
            <TextInput
              value={emotion}
              onChangeText={setEmotion}
              placeholder="Ex.: Cansado após o trabalho"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceElevated,
                  color: theme.textPrimary,
                  borderColor: theme.border,
                },
              ]}
            />

            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
              O que fazer diferente na próxima vez? (Opcional)
            </Text>
            <TextInput
              value={nextTimePlan}
              onChangeText={setNextTimePlan}
              placeholder="Ex.: Deixar lanche proteico pronto à tarde"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceElevated,
                  color: theme.textPrimary,
                  borderColor: theme.border,
                },
              ]}
            />

            <TouchableOpacity
              onPress={handleAddDeviation}
              style={[
                styles.saveDevBtn,
                { backgroundColor: theme.semantic.moderateDev },
              ]}
            >
              <Text style={styles.saveDevBtnText}>Salvar Desvio no Dia</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Lista de Desvios já registrados neste dia */}
        {dayDeviations.length > 0 ? (
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              Desvios registrados neste dia ({dayDeviations.length})
            </Text>
            {dayDeviations.map((dev) => {
              const badgeColor =
                dev.intensity === 'heavy'
                  ? theme.semantic.heavyDev
                  : dev.intensity === 'moderate'
                  ? theme.semantic.moderateDev
                  : theme.semantic.lightDev;
              return (
                <View
                  key={dev.id}
                  style={[
                    styles.devItem,
                    { backgroundColor: theme.surfaceElevated },
                  ]}
                >
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.devHeader}>
                      <View
                        style={[
                          styles.intensityPill,
                          { backgroundColor: badgeColor },
                        ]}
                      >
                        <Text style={styles.intensityPillText}>
                          {dev.intensity === 'heavy'
                            ? 'Pesado'
                            : dev.intensity === 'moderate'
                            ? 'Médio'
                            : 'Leve'}
                        </Text>
                      </View>
                      <Text
                        style={[styles.devMeal, { color: theme.textSecondary }]}
                      >
                        {dev.mealType}
                      </Text>
                    </View>
                    <Text style={[styles.devFood, { color: theme.textPrimary }]}>
                      {dev.foodDescription}
                    </Text>
                    <Text style={[styles.devMeta, { color: theme.textMuted }]}>
                      Motivos: {dev.reasons.join(', ')}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => deleteDeviation(dev.id)}
                    style={styles.deleteBtn}
                  >
                    <Trash2 size={18} color={theme.semantic.heavyDev} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        ) : null}

        {/* Diário Pessoal do Dia (Seção 7) */}
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            Diário e Observações do Dia
          </Text>
          <TextInput
            value={diaryNote}
            onChangeText={setDiaryNote}
            onBlur={() => {
              if (existingLog) updateDiaryNote(activeDate, diaryNote);
            }}
            multiline
            numberOfLines={3}
            placeholder="Estratégias que funcionaram, aprendizados ou metas para amanhã..."
            placeholderTextColor={theme.textMuted}
            style={[
              styles.textArea,
              {
                backgroundColor: theme.surfaceElevated,
                color: theme.textPrimary,
                borderColor: theme.border,
              },
            ]}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: 16, gap: 14, paddingBottom: 36 },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
  },
  navBtn: { padding: 8 },
  dateCenter: { alignItems: 'center', gap: 2 },
  dateTitle: { fontSize: 16, fontWeight: '800' },
  lateTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  lateText: { fontSize: 11, fontWeight: '600' },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  sectionSub: { fontSize: 13, lineHeight: 18 },
  classBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  classBtnTitle: { fontSize: 15, fontWeight: '700' },
  classBtnDesc: { fontSize: 12, marginTop: 2 },
  addDevToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  addDevText: { fontSize: 13, fontWeight: '700' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  chipRow: { flexDirection: 'row', gap: 8 },
  intensityChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  saveDevBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  saveDevBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  devItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    gap: 10,
  },
  devHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  intensityPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  intensityPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  devMeal: { fontSize: 12, fontWeight: '600' },
  devFood: { fontSize: 14, fontWeight: '700' },
  devMeta: { fontSize: 12 },
  deleteBtn: { padding: 8 },
  textArea: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
});
