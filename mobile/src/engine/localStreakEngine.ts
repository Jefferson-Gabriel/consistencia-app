import {
  CalculatedMetrics,
  DailyLogItem,
  DayStatus,
  DeviationItem,
  UserSettings,
} from '../types/domain';
import { addDaysToLogicalDate } from '../utils/logicalDate';

function parseUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function diffDays(dateA: string, dateB: string): number {
  return Math.round(
    (parseUTC(dateB).getTime() - parseUTC(dateA).getTime()) / 86_400_000
  );
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(1));
  }
  return sorted[mid];
}

export function isConsistentStatus(status: DayStatus): boolean {
  return status === 'on_plan' || status === 'planned_flex';
}

export function deriveDayStatusFromDeviations(
  currentStatus: DayStatus,
  dayDeviations: DeviationItem[]
): DayStatus {
  if (dayDeviations.length === 0) {
    if (
      currentStatus === 'light_deviation' ||
      currentStatus === 'moderate_deviation' ||
      currentStatus === 'heavy_deviation'
    ) {
      return 'on_plan';
    }
    return currentStatus;
  }

  const unplanned = dayDeviations.filter((d) => !d.isPlanned);
  if (unplanned.some((d) => d.intensity === 'heavy')) return 'heavy_deviation';
  if (unplanned.some((d) => d.intensity === 'moderate')) return 'moderate_deviation';
  if (unplanned.some((d) => d.intensity === 'light')) return 'light_deviation';
  return 'planned_flex';
}

export function calculateLocalMetrics(
  logs: DailyLogItem[],
  deviations: DeviationItem[],
  settings: Pick<UserSettings, 'countFlexAsAdherent' | 'unloggedDayBreaksStreak'>,
  referenceDate: string
): CalculatedMetrics {
  const sortedLogs = [...logs].sort((a, b) =>
    a.logicalDate.localeCompare(b.logicalDate)
  );
  const logMap = new Map<string, DailyLogItem>();
  for (const item of sortedLogs) {
    logMap.set(item.logicalDate, item);
  }

  let totalOnPlanDays = 0;
  let totalPlannedFlexDays = 0;

  for (const log of sortedLogs) {
    if (log.status === 'on_plan') totalOnPlanDays++;
    if (log.status === 'planned_flex') totalPlannedFlexDays++;
  }

  const totalLoggedDays = sortedLogs.length;
  const denom = settings.countFlexAsAdherent
    ? totalLoggedDays
    : totalLoggedDays - totalPlannedFlexDays;
  const num = settings.countFlexAsAdherent
    ? totalOnPlanDays + totalPlannedFlexDays
    : totalOnPlanDays;

  const adherencePercentage =
    denom > 0 ? Number(((num / denom) * 100).toFixed(1)) : 0;

  const completedStreaks: number[] = [];
  let runningStreak = 0;
  let bestStreak = 0;
  let bestNoModOrHeavy = 0;
  let runNoModOrHeavy = 0;
  let bestNoHeavy = 0;
  let runNoHeavy = 0;

  if (sortedLogs.length > 0) {
    const firstDate = sortedLogs[0].logicalDate;
    const lastDate =
      sortedLogs[sortedLogs.length - 1].logicalDate > referenceDate
        ? sortedLogs[sortedLogs.length - 1].logicalDate
        : referenceDate;

    let cursor = firstDate;
    while (cursor <= lastDate) {
      const entry = logMap.get(cursor);
      if (!entry) {
        if (settings.unloggedDayBreaksStreak && cursor < referenceDate) {
          if (runningStreak > 0) {
            completedStreaks.push(runningStreak);
            runningStreak = 0;
          }
          runNoModOrHeavy = 0;
          runNoHeavy = 0;
        }
      } else {
        if (isConsistentStatus(entry.status)) {
          runningStreak++;
          if (runningStreak > bestStreak) bestStreak = runningStreak;
        } else {
          if (runningStreak > 0) completedStreaks.push(runningStreak);
          runningStreak = 0;
        }

        if (
          entry.status !== 'moderate_deviation' &&
          entry.status !== 'heavy_deviation'
        ) {
          runNoModOrHeavy++;
          if (runNoModOrHeavy > bestNoModOrHeavy) bestNoModOrHeavy = runNoModOrHeavy;
        } else {
          runNoModOrHeavy = 0;
        }

        if (entry.status !== 'heavy_deviation') {
          runNoHeavy++;
          if (runNoHeavy > bestNoHeavy) bestNoHeavy = runNoHeavy;
        } else {
          runNoHeavy = 0;
        }
      }
      cursor = addDaysToLogicalDate(cursor, 1);
    }
  }

  const currentStreak = runningStreak;
  const completedStreaksCount = completedStreaks.length;
  const shortestCompletedStreak =
    completedStreaksCount > 0 ? Math.min(...completedStreaks) : 0;
  const avgStreak =
    completedStreaksCount > 0
      ? Number(
          (
            completedStreaks.reduce((acc, v) => acc + v, 0) / completedStreaksCount
          ).toFixed(1)
        )
      : 0;
  const medianStreak = computeMedian(completedStreaks);

  // Sequência de check-ins (separada da consistência alimentar)
  let currentCheckinStreak = 0;
  let checkCursor = logMap.has(referenceDate)
    ? referenceDate
    : addDaysToLogicalDate(referenceDate, -1);
  while (logMap.has(checkCursor)) {
    currentCheckinStreak++;
    checkCursor = addDaysToLogicalDate(checkCursor, -1);
  }

  // Desvios e recuperação
  const unplannedDays = sortedLogs
    .filter(
      (l) =>
        l.status === 'light_deviation' ||
        l.status === 'moderate_deviation' ||
        l.status === 'heavy_deviation'
    )
    .map((l) => l.logicalDate);

  const daysSinceLastDeviation =
    unplannedDays.length > 0
      ? Math.max(0, diffDays(unplannedDays[unplannedDays.length - 1], referenceDate))
      : null;

  let avgDaysBetweenDeviations: number | null = null;
  if (unplannedDays.length >= 2) {
    const gaps: number[] = [];
    for (let i = 1; i < unplannedDays.length; i++) {
      gaps.push(diffDays(unplannedDays[i - 1], unplannedDays[i]));
    }
    avgDaysBetweenDeviations = Number(
      (gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1)
    );
  }

  const recoveryDurations: number[] = [];
  let nextDayRecoveries = 0;
  let currentNextDayRecoveryStreak = 0;

  for (const devDate of unplannedDays) {
    const nextConsistent = sortedLogs.find(
      (l) => l.logicalDate > devDate && isConsistentStatus(l.status)
    );
    if (nextConsistent) {
      const daysToRecover = diffDays(devDate, nextConsistent.logicalDate);
      recoveryDurations.push(daysToRecover);
      if (daysToRecover === 1) {
        nextDayRecoveries++;
        currentNextDayRecoveryStreak++;
      } else {
        currentNextDayRecoveryStreak = 0;
      }
    }
  }

  const avgRecoveryDays =
    recoveryDurations.length > 0
      ? Number(
          (
            recoveryDurations.reduce((a, b) => a + b, 0) / recoveryDurations.length
          ).toFixed(1)
        )
      : null;

  const nextDayRecoveryRate =
    recoveryDurations.length > 0
      ? Number(((nextDayRecoveries / recoveryDurations.length) * 100).toFixed(0))
      : null;

  // Intensidade e padrões comportamentais
  const unplannedDeviations = deviations.filter((d) => !d.isPlanned);
  let lightDeviationsCount = 0;
  let moderateDeviationsCount = 0;
  let heavyDeviationsCount = 0;

  const byWeekday: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const byMeal: Record<string, number> = {};
  const byReason: Record<string, number> = {};
  const byHourBucket: Record<string, number> = {
    '06h-11h': 0,
    '12h-17h': 0,
    '18h-23h': 0,
    '00h-05h': 0,
  };
  let weekendDeviations = 0;
  let weekdayDeviations = 0;

  for (const dev of unplannedDeviations) {
    if (dev.intensity === 'light') lightDeviationsCount++;
    if (dev.intensity === 'moderate') moderateDeviationsCount++;
    if (dev.intensity === 'heavy') heavyDeviationsCount++;

    const wd = parseUTC(dev.logicalDate).getUTCDay();
    byWeekday[wd] = (byWeekday[wd] ?? 0) + 1;
    if (wd === 0 || wd === 6) weekendDeviations++;
    else weekdayDeviations++;

    byMeal[dev.mealType] = (byMeal[dev.mealType] ?? 0) + 1;
    for (const r of dev.reasons) {
      byReason[r] = (byReason[r] ?? 0) + 1;
    }

    const hour = new Date(dev.occurredAt).getHours();
    if (hour >= 6 && hour <= 11) byHourBucket['06h-11h']++;
    else if (hour >= 12 && hour <= 17) byHourBucket['12h-17h']++;
    else if (hour >= 18 && hour <= 23) byHourBucket['18h-23h']++;
    else byHourBucket['00h-05h']++;
  }

  // Frases dinâmicas sem culpa
  const dynamicPhrases: string[] = [];
  if (currentStreak > 0) {
    dynamicPhrases.push(
      currentStreak === 1
        ? 'Retomada feita: você está há 1 dia dentro do planejamento!'
        : `Você está há ${currentStreak} dias sem desvios não planejados!`
    );
  } else if (totalLoggedDays > 0) {
    dynamicPhrases.push(
      'Um deslize não apaga sua evolução. Hoje é uma nova oportunidade de retomada.'
    );
  } else {
    dynamicPhrases.push(
      'Faça seu primeiro check-in em menos de 30 segundos para iniciar sua sequência.'
    );
  }

  if (bestStreak > 0 && currentStreak > 0 && currentStreak < bestStreak) {
    const remaining = bestStreak - currentStreak + 1;
    if (remaining <= 5) {
      dynamicPhrases.push(
        `Faltam ${remaining} dia(s) para superar seu recorde de ${bestStreak} dias.`
      );
    }
  }

  if (nextDayRecoveryRate !== null && nextDayRecoveryRate >= 50) {
    dynamicPhrases.push(
      `Em ${nextDayRecoveryRate}% das vezes você retomou o planejamento logo no dia seguinte.`
    );
  }

  return {
    currentStreak,
    bestStreak,
    shortestCompletedStreak,
    avgStreak,
    medianStreak,
    completedStreaksCount,
    completedStreaksHistory: completedStreaks,
    bestStreakNoModerateOrHeavy: bestNoModOrHeavy,
    bestStreakNoHeavy: bestNoHeavy,
    currentCheckinStreak,
    currentNextDayRecoveryStreak,
    totalLoggedDays,
    totalOnPlanDays,
    totalPlannedFlexDays,
    adherencePercentage,
    daysSinceLastDeviation,
    avgDaysBetweenDeviations,
    totalDeviationsCount: unplannedDeviations.length,
    lightDeviationsCount,
    moderateDeviationsCount,
    heavyDeviationsCount,
    avgRecoveryDays,
    nextDayRecoveryRate,
    behavioral: {
      byWeekday,
      byMeal,
      byReason,
      byHourBucket,
      weekendVsWeekday: { weekendDeviations, weekdayDeviations },
    },
    dynamicPhrases,
  };
}
