import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  calculateLocalMetrics,
  deriveDayStatusFromDeviations,
} from '../engine/localStreakEngine';
import { pushBatchMutations } from '../services/apiClient';
import {
  CalculatedMetrics,
  DailyLogItem,
  DayStatus,
  DeviationIntensity,
  DeviationItem,
  PendingMutation,
  UserSettings,
} from '../types/domain';
import {
  addDaysToLogicalDate,
  generateUUID,
  getLogicalDate,
} from '../utils/logicalDate';

const DEFAULT_SETTINGS: UserSettings = {
  displayName: 'Atleta da Consistência',
  mainGoal: 'Manter constância alimentar sem extremos',
  currentTargetStreak: 14,
  timezone: 'America/Sao_Paulo',
  dayCutoffHour: 0,
  countFlexAsAdherent: true,
  unloggedDayBreaksStreak: true,
  theme: 'dark',
  meals: [
    'Café da manhã',
    'Lanche da manhã',
    'Almoço',
    'Lanche da tarde',
    'Jantar',
    'Ceia',
    'Outras refeições',
  ],
  reasons: [
    'Vontade de comer algo específico',
    'Fome excessiva',
    'Ansiedade',
    'Estresse',
    'Tédio',
    'Evento social',
    'Final de semana',
    'Festa ou comemoração',
    'Falta de planejamento',
    'Disponibilidade de alimentos',
    'Alimentação por impulso',
    'Outro motivo',
  ],
};

function buildSeedData(today: string): {
  logs: DailyLogItem[];
  deviations: DeviationItem[];
} {
  const logs: DailyLogItem[] = [];
  const deviations: DeviationItem[] = [];

  // 21 dias de histórico realista para demonstrar todas as métricas
  const pattern: Array<{
    offset: number;
    status: DayStatus;
    dev?: {
      meal: string;
      food: string;
      intensity: DeviationIntensity;
      reason: string;
      hour: string;
    };
  }> = [
    { offset: -20, status: 'on_plan' },
    { offset: -19, status: 'on_plan' },
    { offset: -18, status: 'on_plan' },
    {
      offset: -17,
      status: 'moderate_deviation',
      dev: {
        meal: 'Jantar',
        food: 'Pizza e refrigerante com amigos',
        intensity: 'moderate',
        reason: 'Evento social',
        hour: '21:15:00',
      },
    },
    { offset: -16, status: 'on_plan' },
    { offset: -15, status: 'on_plan' },
    { offset: -14, status: 'on_plan' },
    { offset: -13, status: 'on_plan' },
    { offset: -12, status: 'planned_flex' },
    { offset: -11, status: 'on_plan' },
    { offset: -10, status: 'on_plan' },
    {
      offset: -9,
      status: 'light_deviation',
      dev: {
        meal: 'Lanche da tarde',
        food: 'Chocolate após reunião tensa',
        intensity: 'light',
        reason: 'Estresse',
        hour: '16:30:00',
      },
    },
    { offset: -8, status: 'on_plan' },
    { offset: -7, status: 'on_plan' },
    { offset: -6, status: 'on_plan' },
    { offset: -5, status: 'on_plan' },
    { offset: -4, status: 'on_plan' },
    { offset: -3, status: 'planned_flex' },
    { offset: -2, status: 'on_plan' },
    { offset: -1, status: 'on_plan' },
  ];

  for (const item of pattern) {
    const logicalDate = addDaysToLogicalDate(today, item.offset);
    const logId = generateUUID();
    logs.push({
      id: logId,
      logicalDate,
      status: item.status,
      isLateEntry: false,
      loggedAt: `${logicalDate}T20:30:00.000Z`,
      updatedAt: `${logicalDate}T20:30:00.000Z`,
      clientMutationId: generateUUID(),
    });

    if (item.dev) {
      deviations.push({
        id: generateUUID(),
        logicalDate,
        occurredAt: `${logicalDate}T${item.dev.hour}.000Z`,
        mealType: item.dev.meal,
        foodDescription: item.dev.food,
        intensity: item.dev.intensity,
        isPlanned: false,
        reasons: [item.dev.reason],
        emotions: ['Cansado'],
        clientMutationId: generateUUID(),
      });
    }
  }

  return { logs, deviations };
}

interface ConsistencyState {
  deviceId: string;
  authToken: string | null;
  settings: UserSettings;
  logs: DailyLogItem[];
  deviations: DeviationItem[];
  pendingMutations: PendingMutation[];
  lastSyncedAt: string | null;
  isSyncing: boolean;
  selectedEditingDate: string | null;

  setSelectedEditingDate: (date: string | null) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  quickCheckIn: (
    logicalDate: string,
    status: 'on_plan' | 'planned_flex',
    diaryNote?: string
  ) => void;
  saveDeviationEntry: (input: {
    logicalDate: string;
    mealType: string;
    foodDescription: string;
    approxQuantity?: string;
    intensity: DeviationIntensity;
    isPlanned?: boolean;
    reasons: string[];
    emotions?: string[];
    hungerBefore?: number;
    satietyAfter?: number;
    hadPhysicalHunger?: boolean;
    feelingAfter?: string;
    preventionIdea?: string;
    nextTimePlan?: string;
    notes?: string;
    diaryNote?: string;
  }) => void;
  deleteDeviation: (deviationId: string) => void;
  updateDiaryNote: (logicalDate: string, diaryNote: string) => void;
  syncNow: () => Promise<void>;
  resetAllData: () => void;
  loadDemoHistory: () => void;
  getMetrics: () => CalculatedMetrics;
}

const initialToday = getLogicalDate(new Date(), 0);
const initialSeed = buildSeedData(initialToday);

export const useConsistencyStore = create<ConsistencyState>()(
  persist(
    (set, get) => ({
      deviceId: generateUUID(),
      authToken: null,
      settings: DEFAULT_SETTINGS,
      logs: initialSeed.logs,
      deviations: initialSeed.deviations,
      pendingMutations: [],
      lastSyncedAt: new Date().toISOString(),
      isSyncing: false,
      selectedEditingDate: null,

      setSelectedEditingDate: (date) => set({ selectedEditingDate: date }),

      updateSettings: (patch) =>
        set((state) => {
          const nextSettings = { ...state.settings, ...patch };
          const mutation: PendingMutation = {
            mutationId: generateUUID(),
            clientTimestamp: new Date().toISOString(),
            entity: 'settings',
            operation: 'upsert',
            payload: patch as Record<string, unknown>,
          };
          return {
            settings: nextSettings,
            pendingMutations: [...state.pendingMutations, mutation],
          };
        }),

      quickCheckIn: (logicalDate, status, diaryNote) =>
        set((state) => {
          const today = getLogicalDate(new Date(), state.settings.dayCutoffHour);
          const isLateEntry = logicalDate < today;
          const nowISO = new Date().toISOString();
          const mutationId = generateUUID();

          const remainingDeviations = state.deviations.filter(
            (d) => d.logicalDate !== logicalDate
          );

          const existing = state.logs.find((l) => l.logicalDate === logicalDate);
          const nextLog: DailyLogItem = {
            id: existing?.id ?? generateUUID(),
            logicalDate,
            status,
            isLateEntry: existing ? existing.isLateEntry : isLateEntry,
            diaryNote: diaryNote !== undefined ? diaryNote : existing?.diaryNote,
            loggedAt: existing?.loggedAt ?? nowISO,
            updatedAt: nowISO,
            clientMutationId: mutationId,
          };

          const nextLogs = existing
            ? state.logs.map((l) => (l.logicalDate === logicalDate ? nextLog : l))
            : [...state.logs, nextLog];

          const mutation: PendingMutation = {
            mutationId,
            clientTimestamp: nowISO,
            entity: 'daily_log',
            operation: 'upsert',
            payload: { ...nextLog },
          };

          return {
            logs: nextLogs,
            deviations: remainingDeviations,
            pendingMutations: [...state.pendingMutations, mutation],
          };
        }),

      saveDeviationEntry: (input) =>
        set((state) => {
          const today = getLogicalDate(new Date(), state.settings.dayCutoffHour);
          const isLateEntry = input.logicalDate < today;
          const nowISO = new Date().toISOString();
          const devMutationId = generateUUID();

          const newDeviation: DeviationItem = {
            id: generateUUID(),
            logicalDate: input.logicalDate,
            occurredAt: nowISO,
            mealType: input.mealType,
            foodDescription: input.foodDescription,
            approxQuantity: input.approxQuantity,
            intensity: input.intensity,
            isPlanned: input.isPlanned ?? false,
            reasons: input.reasons,
            emotions: input.emotions ?? [],
            hungerBefore: input.hungerBefore,
            satietyAfter: input.satietyAfter,
            hadPhysicalHunger: input.hadPhysicalHunger,
            feelingAfter: input.feelingAfter,
            preventionIdea: input.preventionIdea,
            nextTimePlan: input.nextTimePlan,
            notes: input.notes,
            clientMutationId: devMutationId,
          };

          const nextDeviations = [...state.deviations, newDeviation];
          const dayDeviations = nextDeviations.filter(
            (d) => d.logicalDate === input.logicalDate
          );

          const existingLog = state.logs.find(
            (l) => l.logicalDate === input.logicalDate
          );
          const baseStatus: DayStatus = existingLog?.status ?? 'on_plan';
          const derivedStatus = deriveDayStatusFromDeviations(
            baseStatus,
            dayDeviations
          );

          const nextLog: DailyLogItem = {
            id: existingLog?.id ?? generateUUID(),
            logicalDate: input.logicalDate,
            status: derivedStatus,
            isLateEntry: existingLog ? existingLog.isLateEntry : isLateEntry,
            diaryNote:
              input.diaryNote !== undefined
                ? input.diaryNote
                : existingLog?.diaryNote,
            loggedAt: existingLog?.loggedAt ?? nowISO,
            updatedAt: nowISO,
            clientMutationId: generateUUID(),
          };

          const nextLogs = existingLog
            ? state.logs.map((l) =>
                l.logicalDate === input.logicalDate ? nextLog : l
              )
            : [...state.logs, nextLog];

          const mutation: PendingMutation = {
            mutationId: devMutationId,
            clientTimestamp: nowISO,
            entity: 'deviation',
            operation: 'upsert',
            payload: { ...newDeviation },
          };

          return {
            logs: nextLogs,
            deviations: nextDeviations,
            pendingMutations: [...state.pendingMutations, mutation],
          };
        }),

      deleteDeviation: (deviationId) =>
        set((state) => {
          const target = state.deviations.find((d) => d.id === deviationId);
          if (!target) return state;

          const nextDeviations = state.deviations.filter(
            (d) => d.id !== deviationId
          );
          const remainingForDay = nextDeviations.filter(
            (d) => d.logicalDate === target.logicalDate
          );

          const nextLogs = state.logs.map((log) => {
            if (log.logicalDate !== target.logicalDate) return log;
            return {
              ...log,
              status: deriveDayStatusFromDeviations(log.status, remainingForDay),
              updatedAt: new Date().toISOString(),
            };
          });

          const mutation: PendingMutation = {
            mutationId: generateUUID(),
            clientTimestamp: new Date().toISOString(),
            entity: 'deviation',
            operation: 'delete',
            payload: { id: deviationId },
          };

          return {
            logs: nextLogs,
            deviations: nextDeviations,
            pendingMutations: [...state.pendingMutations, mutation],
          };
        }),

      updateDiaryNote: (logicalDate, diaryNote) =>
        set((state) => {
          const existing = state.logs.find((l) => l.logicalDate === logicalDate);
          if (!existing) return state;
          const updated: DailyLogItem = {
            ...existing,
            diaryNote,
            updatedAt: new Date().toISOString(),
          };
          return {
            logs: state.logs.map((l) =>
              l.logicalDate === logicalDate ? updated : l
            ),
          };
        }),

      syncNow: async () => {
        const state = get();
        if (state.isSyncing || state.pendingMutations.length === 0) return;
        set({ isSyncing: true });
        try {
          const today = getLogicalDate(new Date(), state.settings.dayCutoffHour);
          const { syncedIds } = await pushBatchMutations(
            state.authToken,
            state.deviceId,
            today,
            state.pendingMutations
          );
          set((s) => ({
            pendingMutations: s.pendingMutations.filter(
              (m) => !syncedIds.includes(m.mutationId)
            ),
            lastSyncedAt: new Date().toISOString(),
            isSyncing: false,
          }));
        } catch {
          set({ isSyncing: false });
        }
      },

      resetAllData: () =>
        set({
          logs: [],
          deviations: [],
          pendingMutations: [],
          lastSyncedAt: new Date().toISOString(),
        }),

      loadDemoHistory: () => {
        const today = getLogicalDate(new Date(), get().settings.dayCutoffHour);
        const seed = buildSeedData(today);
        set({
          logs: seed.logs,
          deviations: seed.deviations,
          pendingMutations: [],
        });
      },

      getMetrics: () => {
        const state = get();
        const today = getLogicalDate(new Date(), state.settings.dayCutoffHour);
        return calculateLocalMetrics(
          state.logs,
          state.deviations,
          state.settings,
          today
        );
      },
    }),
    {
      name: 'consistencia-storage-v1',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
