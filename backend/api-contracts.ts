// ============================================================================
// CONSISTÊNCIA — CONTRATOS DA API REST & SINCRONIZAÇÃO OFFLINE (V1 MVP)
// ============================================================================

/**
 * ROTAS PRINCIPAIS DO BACKEND (PREFIXO /v1)
 *
 * 1. DASHBOARD & WIDGETS
 *    GET  /v1/dashboard?date=YYYY-MM-DD
 *    -> Retorna: user_metrics_cache + últimos 14 dias + meta atual + frases dinâmicas
 *
 * 2. CHECK-IN RÁPIDO (<30s) & REGISTRO DO DIA
 *    POST /v1/check-ins
 *    -> Upsert idempotente por (user_id, logical_date).
 *    -> Se status = 'on_plan' ou 'planned_flex', salva em 1 operação e dispara recálculo.
 *    -> Se houver desvios no payload, insere os desvios na mesma transação.
 *
 * 3. CRUD DE DESVIOS (1..N POR DIA)
 *    POST   /v1/deviations
 *    PATCH  /v1/deviations/:id
 *    DELETE /v1/deviations/:id
 *    -> Trigger atualiza daily_logs.status + backend recalcula user_metrics_cache.
 *
 * 4. CALENDÁRIO MENSAL E ANUAL
 *    GET  /v1/calendar?year=2026&month=12&intensity=heavy&reason=Ansiedade
 *    GET  /v1/calendar/annual?year=2026
 *    -> Retorna mapa { [logicalDate]: { status, deviationCount, isLateEntry, hasNote } }
 *
 * 5. ESTATÍSTICAS E RELATÓRIOS
 *    GET  /v1/stats?from=YYYY-MM-DD&to=YYYY-MM-DD
 *    -> Retorna séries para gráficos (linha de consistência, barras mensais, dia da semana, motivos, recuperação)
 *
 * 6. HISTÓRICO E DIÁRIO
 *    GET  /v1/history?cursor=YYYY-MM-DD&limit=30&q=texto
 *
 * 7. SINCRONIZAÇÃO OFFLINE-FIRST (ANDROID / IOS)
 *    POST /v1/sync/batch
 *    -> Recebe fila de mutações pendentes ordenadas por clientTimestamp e aplica com idempotência.
 *
 * 8. CONFIGURAÇÕES & LGPD
 *    GET    /v1/settings
 *    PATCH  /v1/settings
 *    GET    /v1/account/export?format=json|csv
 *    DELETE /v1/account
 */

export interface CheckInPayload {
  logicalDate: string; // 'YYYY-MM-DD' calculada no fuso + dayCutoffHour
  status:
    | 'on_plan'
    | 'planned_flex'
    | 'light_deviation'
    | 'moderate_deviation'
    | 'heavy_deviation';
  isLateEntry?: boolean;
  diaryNote?: string | null;
  clientMutationId: string; // UUID v4 gerado no app
  deviations?: Array<{
    occurredAt: string;
    mealType: string;
    foodDescription: string;
    approxQuantity?: string;
    intensity: 'light' | 'moderate' | 'heavy';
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
    photoUrl?: string;
    clientMutationId: string;
  }>;
}

export interface BatchSyncPayload {
  deviceId: string;
  referenceDate: string; // 'YYYY-MM-DD'
  mutations: Array<{
    mutationId: string;
    clientTimestamp: string;
    entity: 'daily_log' | 'deviation' | 'settings';
    operation: 'upsert' | 'delete';
    payload: Record<string, unknown>;
  }>;
}
