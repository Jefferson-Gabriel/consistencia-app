# Backlog Técnico — Backend Consistência (Versão 1 — MVP)

## Sprint 1: Fundação, Banco de Dados, Auth e LGPD
- **BE-01 | Provisionamento & Autenticação:** Configurar projeto PostgreSQL/Supabase com Auth (e-mail/senha + Apple/Google Sign-In) e criação automática de `profiles` + `user_settings` no primeiro login.
- **BE-02 | Schema & RLS:** Aplicar `schema.sql`, índices compostas e políticas de Row-Level Security em todas as tabelas.
- **BE-03 | Trigger de Consistência Diária:** Validar trigger `sync_daily_log_status_from_deviations` para garantir que múltiplos desvios no mesmo dia sempre promovam o status visual para a maior gravidade (`heavy > moderate > light`) e rebaixem corretamente em edições/exclusões.
- **BE-04 | Endpoints de Perfil e Configurações:** Implementar `GET/PATCH /v1/settings` (fuso horário, horário de corte do dia, regra de flexibilidade planejada, refeições e motivos customizados).

## Sprint 2: Motor de Cálculo e Check-in Rápido
- **BE-05 | Motor Determinístico (`streakEngine.ts`):** Implementar e cobrir com testes unitários todos os cenários de borda:
  - Sequência atual vs. maior sequência vs. menor sequência **concluída**
  - Cálculo exato de **mediana** (arrays pares e ímpares) e **média**
  - Flexibilidade planejada (`planned_flex`) mantendo sequência ativa
  - Dias sem registro (cinza) não contando como dias perfeitos
  - Edição retroativa recalculando todo o histórico sem dessincronização
- **BE-06 | Endpoint `POST /v1/check-ins`:** Criar rota transacional idempotente (`client_mutation_id`) que salva o check-in + desvios opcionais, atualiza `user_metrics_cache` e devolve o novo estado do Dashboard na mesma resposta.
- **BE-07 | CRUD de Desvios:** Implementar `POST/PATCH/DELETE /v1/deviations` com recálculo automático do dia e das métricas.

## Sprint 3: Dashboard, Calendário, Estatísticas e Sync Offline
- **BE-08 | `GET /v1/dashboard`:** Entregar KPIs cacheados, série dos últimos 14 dias, gráfico semanal e frases dinâmicas acolhedoras.
- **BE-09 | `GET /v1/calendar`:** Entregar visão mensal com filtros por intensidade e motivo, indicador de check-in atrasado (`is_late_entry`) e resumo do dia ao tocar.
- **BE-10 | `GET /v1/stats` & `GET /v1/history`:** Entregar estatísticas gerais, por intensidade, comportamentais (dia da semana, refeição, motivo, horário, útil vs. fim de semana) e métricas de recuperação.
- **BE-11 | `POST /v1/sync/batch` & Portabilidade LGPD:** Implementar fila de sincronização offline-first + `GET /v1/account/export` (JSON/CSV) e `DELETE /v1/account`.
