export type DayStatus =
  | 'on_plan'
  | 'planned_flex'
  | 'light_deviation'
  | 'moderate_deviation'
  | 'heavy_deviation';

export type DeviationIntensity = 'light' | 'moderate' | 'heavy';

export interface DeviationItem {
  id: string;
  logicalDate: string; // 'YYYY-MM-DD'
  occurredAt: string;  // ISO string
  mealType: string;
  foodDescription: string;
  approxQuantity?: string;
  intensity: DeviationIntensity;
  isPlanned: boolean;
  reasons: string[];
  emotions: string[];
  hungerBefore?: number; // 1..5
  satietyAfter?: number; // 1..5
  hadPhysicalHunger?: boolean;
  feelingAfter?: string;
  preventionIdea?: string;
  nextTimePlan?: string;
  notes?: string;
  clientMutationId: string;
}

export interface DailyLogItem {
  id: string;
  logicalDate: string; // 'YYYY-MM-DD'
  status: DayStatus;
  isLateEntry: boolean;
  diaryNote?: string;
  loggedAt: string;
  updatedAt: string;
  clientMutationId: string;
}

export interface UserSettings {
  displayName: string;
  mainGoal: string;
  currentTargetStreak: number;
  timezone: string;
  dayCutoffHour: number; // 0..6
  countFlexAsAdherent: boolean;
  unloggedDayBreaksStreak: boolean;
  theme: 'dark' | 'light';
  meals: string[];
  reasons: string[];
}

export interface PendingMutation {
  mutationId: string;
  clientTimestamp: string;
  entity: 'daily_log' | 'deviation' | 'settings';
  operation: 'upsert' | 'delete';
  payload: Record<string, unknown>;
}

export interface CalculatedMetrics {
  currentStreak: number;
  bestStreak: number;
  shortestCompletedStreak: number;
  avgStreak: number;
  medianStreak: number;
  completedStreaksCount: number;
  completedStreaksHistory: number[];
  bestStreakNoModerateOrHeavy: number;
  bestStreakNoHeavy: number;
  currentCheckinStreak: number;
  currentNextDayRecoveryStreak: number;
  totalLoggedDays: number;
  totalOnPlanDays: number;
  totalPlannedFlexDays: number;
  adherencePercentage: number;
  daysSinceLastDeviation: number | null;
  avgDaysBetweenDeviations: number | null;
  totalDeviationsCount: number;
  lightDeviationsCount: number;
  moderateDeviationsCount: number;
  heavyDeviationsCount: number;
  avgRecoveryDays: number | null;
  nextDayRecoveryRate: number | null;
  behavioral: {
    byWeekday: Record<number, number>;
    byMeal: Record<string, number>;
    byReason: Record<string, number>;
    byHourBucket: Record<string, number>;
    weekendVsWeekday: { weekendDeviations: number; weekdayDeviations: number };
  };
  dynamicPhrases: string[];
}
