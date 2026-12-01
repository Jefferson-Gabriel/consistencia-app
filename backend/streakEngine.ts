// ============================================================================
// CONSISTÊNCIA — MOTOR DETERMINÍSTICO DE SEQUÊNCIAS, ESTATÍSTICAS E INSIGHTS
// ============================================================================

export type DayStatus =
  | 'on_plan'
  | 'planned_flex'
  | 'light_deviation'
  | 'moderate_deviation'
  | 'heavy_deviation';

export type DeviationIntensity = 'light' | 'moderate' | 'heavy';

export interface DailyLogRecord {
  logicalDate: string; // 'YYYY-MM-DD'
  status: DayStatus;
  isLateEntry: boolean;
}

export interface DeviationRecord {
  id: string;
  logicalDate: string; // 'YYYY-MM-DD'
  occurredAt: string;  // ISO timestamp
  mealType: string;
  foodDescription: string;
  intensity: DeviationIntensity;
  isPlanned: boolean;
  reasons: string[];
  emotions: string[];
}

export interface EngineSettings {
  countFlexAsAdherent: boolean;
  unloggedDayBreaksStreak: boolean;
}

export interface CalculatedMetrics {
  // Sequências principais
  currentStreak: number;
  bestStreak: number;
  shortestCompletedStreak: number;
  avgStreak: number;
  medianStreak: number;
  completedStreaksCount: number;
  completedStreaksHistory: number[];

  // Sequências secundárias (Seção 4)
  bestStreakNoModerateOrHeavy: number;
  bestStreakNoHeavy: number;
  currentCheckinStreak: number;
  currentNextDayRecoveryStreak: number;

  // Gerais e adesão (Seção 6 e 18)
  totalLoggedDays: number;
  totalOnPlanDays: number;
  totalPlannedFlexDays: number;
  adherencePercentage: number;
  daysSinceLastDeviation: number | null;
  avgDaysBetweenDeviations: number | null;

  // Intensidade
  totalDeviationsCount: number;
  lightDeviationsCount: number;
  moderateDeviationsCount: number;
  heavyDeviationsCount: number;

  // Recuperação (Seção 6)
  avgRecoveryDays: number | null;
  nextDayRecoveryRate: number | null;

  // Comportamentais (Seção 6)
  behavioral: {
    byWeekday: Record<number, number>; // 0=Dom ... 6=Sáb
    byMeal: Record<string, number>;
    byReason: Record<string, number>;
    byHourBucket: Record<string, number>;
    weekendVsWeekday: { weekendDeviations: number; weekdayDeviations: number };
  };

  // Frases dinâmicas acolhedoras (Seção 2)
  dynamicPhrases: string[];
}

function parseISODateUTC(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function diffDays(dateA: string, dateB: string): number {
  const msPerDay = 86_400_000;
  return Math.round(
    (parseISODateUTC(dateB).getTime() - parseISODateUTC(dateA).getTime()) / msPerDay
  );
}

function addDays(dateStr: string, days: number): string {
  const dt = parseISODateUTC(dateStr);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2));
  }
  return sorted[mid];
}

function isStreakConsistentDay(status: DayStatus): boolean {
  return status === 'on_plan' || status === 'planned_flex';
}

export function calculateUserMetrics(
  logs: DailyLogRecord[],
  deviations: DeviationRecord[],
  settings: EngineSettings,
  referenceDate: string // 'YYYY-MM-DD' (hoje no fuso do usuário)
): CalculatedMetrics {
  const sortedLogs = [...logs].sort((a, b) => a.logicalDate.localeCompare(b.logicalDate));
  const logMap = new Map<string, DailyLogRecord>();
  for (const log of sortedLogs) {
    logMap.set(log.logicalDate, log);
  }

  // --------------------------------------------------------------------------
  // 1. CONTAGENS GERAIS & ADESÃO
  // --------------------------------------------------------------------------
  let totalOnPlanDays = 0;
  let totalPlannedFlexDays = 0;

  for (const log of sortedLogs) {
    if (log.status === 'on_plan') totalOnPlanDays++;
    if (log.status === 'planned_flex') totalPlannedFlexDays++;
  }

  const totalLoggedDays = sortedLogs.length;
  const adherentDenominator = settings.countFlexAsAdherent
    ? totalLoggedDays
    : totalLoggedDays - totalPlannedFlexDays;

  const adherentNumerator = settings.countFlexAsAdherent
    ? totalOnPlanDays + totalPlannedFlexDays
    : totalOnPlanDays;

  const adherencePercentage =
    adherentDenominator > 0
      ? Number(((adherentNumerator / adherentDenominator) * 100).toFixed(2))
      : 0;

  // --------------------------------------------------------------------------
  // 2. SEQUÊNCIAS CONCLUÍDAS vs SEQUÊNCIA ATUAL (REGRA 9 DA SEÇÃO 18)
  // --------------------------------------------------------------------------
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
        // Dia sem registro (cinza): nunca conta como dia perfeito
        if (settings.unloggedDayBreaksStreak && runningStreak > 0) {
          // Só fecha como sequência concluída se não for o próprio dia de hoje ainda aberto
          if (cursor < referenceDate) {
            completedStreaks.push(runningStreak);
            runningStreak = 0;
          }
        }
        if (settings.unloggedDayBreaksStreak && cursor < referenceDate) {
          runNoModOrHeavy = 0;
          runNoHeavy = 0;
        }
      } else {
        if (isStreakConsistentDay(entry.status)) {
          runningStreak++;
          if (runningStreak > bestStreak) bestStreak = runningStreak;
        } else {
          // Desvio não planejado interrompe e conclui a sequência anterior
          if (runningStreak > 0) {
            completedStreaks.push(runningStreak);
          }
          runningStreak = 0;
        }

        // Sequência sem desvios médios ou pesados
        if (entry.status !== 'moderate_deviation' && entry.status !== 'heavy_deviation') {
          runNoModOrHeavy++;
          if (runNoModOrHeavy > bestNoModOrHeavy) bestNoModOrHeavy = runNoModOrHeavy;
        } else {
          runNoModOrHeavy = 0;
        }

        // Sequência sem desvios pesados
        if (entry.status !== 'heavy_deviation') {
          runNoHeavy++;
          if (runNoHeavy > bestNoHeavy) bestNoHeavy = runNoHeavy;
        } else {
          runNoHeavy = 0;
        }
      }

      cursor = addDays(cursor, 1);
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
          ).toFixed(2)
        )
      : 0;
  const medianStreak = computeMedian(completedStreaks);

  // --------------------------------------------------------------------------
  // 3. SEQUÊNCIA ATUAL DE CHECK-INS (SEPARADA DA CONSISTÊNCIA ALIMENTAR)
  // --------------------------------------------------------------------------
  let currentCheckinStreak = 0;
  let checkCursor = logMap.has(referenceDate)
    ? referenceDate
    : addDays(referenceDate, -1);

  while (logMap.has(checkCursor)) {
    currentCheckinStreak++;
    checkCursor = addDays(checkCursor, -1);
  }

  // --------------------------------------------------------------------------
  // 4. INTERVALO ENTRE DESVIOS & ESTATÍSTICAS DE RECUPERAÇÃO
  // --------------------------------------------------------------------------
  const unplannedDeviationDays = sortedLogs
    .filter(
      (l) =>
        l.status === 'light_deviation' ||
        l.status === 'moderate_deviation' ||
        l.status === 'heavy_deviation'
    )
    .map((l) => l.logicalDate);

  const daysSinceLastDeviation =
    unplannedDeviationDays.length > 0
      ? Math.max(
          0,
          diffDays(
            unplannedDeviationDays[unplannedDeviationDays.length - 1],
            referenceDate
          )
        )
      : null;

  let avgDaysBetweenDeviations: number | null = null;
  if (unplannedDeviationDays.length >= 2) {
    const gaps: number[] = [];
    for (let i = 1; i < unplannedDeviationDays.length; i++) {
      gaps.push(diffDays(unplannedDeviationDays[i - 1], unplannedDeviationDays[i]));
    }
    avgDaysBetweenDeviations = Number(
      (gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(2)
    );
  }

  // Recuperação: quantos dias até o próximo dia consistente após cada dia de desvio
  const recoveryDurations: number[] = [];
  let nextDayRecoveries = 0;
  let currentNextDayRecoveryStreak = 0;

  for (const devDate of unplannedDeviationDays) {
    const nextConsistent = sortedLogs.find(
      (l) => l.logicalDate > devDate && isStreakConsistentDay(l.status)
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
          ).toFixed(2)
        )
      : null;

  const nextDayRecoveryRate =
    recoveryDurations.length > 0
      ? Number(((nextDayRecoveries / recoveryDurations.length) * 100).toFixed(2))
      : null;

  // --------------------------------------------------------------------------
  // 5. ESTATÍSTICAS POR INTENSIDADE E COMPORTAMENTAIS
  // --------------------------------------------------------------------------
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

    const wd = parseISODateUTC(dev.logicalDate).getUTCDay();
    byWeekday[wd] = (byWeekday[wd] ?? 0) + 1;
    if (wd === 0 || wd === 6) weekendDeviations++;
    else weekdayDeviations++;

    byMeal[dev.mealType] = (byMeal[dev.mealType] ?? 0) + 1;

    for (const reason of dev.reasons) {
      byReason[reason] = (byReason[reason] ?? 0) + 1;
    }

    const hour = new Date(dev.occurredAt).getUTCHours();
    if (hour >= 6 && hour <= 11) byHourBucket['06h-11h']++;
    else if (hour >= 12 && hour <= 17) byHourBucket['12h-17h']++;
    else if (hour >= 18 && hour <= 23) byHourBucket['18h-23h']++;
    else byHourBucket['00h-05h']++;
  }

  // --------------------------------------------------------------------------
  // 6. FRASES DINÂMICAS ACOLHEDORAS (BASEADAS EM DADOS REAIS)
  // --------------------------------------------------------------------------
  const dynamicPhrases: string[] = [];
  if (currentStreak > 0) {
    dynamicPhrases.push(
      currentStreak === 1
        ? 'Você retomou hoje: 1 dia dentro do planejamento!'
        : `Você está há ${currentStreak} dias sem desvios não planejados!`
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
  if (nextDayRecoveryRate !== null && nextDayRecoveryRate >= 60) {
    dynamicPhrases.push(
      `Em ${nextDayRecoveryRate}% das vezes você retomou o planejamento já no dia seguinte.`
    );
  }
  if (totalLoggedDays >= 7) {
    dynamicPhrases.push(
      `Sua adesão acumulada está em ${adherencePercentage}% ao longo de ${totalLoggedDays} dias registrados.`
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
