# Consistência — Backend MVP (Arquitetura, Banco de Dados, Motor de Cálculo e API)

Pacote técnico inicial do backend do aplicativo **Consistência** (Versão 1 — MVP), projetado para **PostgreSQL / Supabase** + **Node.js / TypeScript**.

## Estrutura dos Arquivos

1. `schema.sql` — Modelagem completa do banco de dados PostgreSQL com:
   - Tipos ENUM e tabelas (`profiles`, `user_settings`, `daily_logs`, `deviations`, `user_metrics_cache`, `goals`, `user_achievements`)
   - Triggers automáticas para manter `daily_logs.status` sincronizado com a maior gravidade dos desvios do dia
   - Políticas de **Row-Level Security (RLS)** para isolamento total dos dados e adequação à LGPD
2. `streakEngine.ts` — Motor determinístico em TypeScript com todas as regras da Seção 4, 6 e 18:
   - Cálculo de sequência atual, maior sequência, menor sequência **concluída**, média e **mediana**
   - Sequências secundárias (sem desvios pesados, sem médios/pesados, check-ins consecutivos, retomada no dia seguinte)
   - Taxa de adesão com regra configurável para *Flexibilidade Planejada*
   - Estatísticas comportamentais (dia da semana, refeição, motivo, horário, útil vs. fim de semana)
   - Estatísticas de recuperação e gerador de frases dinâmicas sem culpa
3. `api-contracts.ts` — Contratos RESTful (schemas Zod + assinaturas de rotas) otimizados para check-in em <30s e sincronização offline (`POST /v1/sync/batch`).
4. `backlog-backend-mvp.md` — Backlog técnico dividido em Sprints com tarefas, prioridades e critérios de aceite.

## Decisões Arquiteturais Principais

- **Data Lógica (`logical_date`):** O app mobile calcula `YYYY-MM-DD` com base no `timezone` e `day_cutoff_hour` do usuário (ex.: até 02h00 pertence ao dia anterior) antes de enviar. Isso impede que viagens entre fusos alterem registros históricos.
- **Recálculo Determinístico:** Nenhum contador de sequência é incrementado cegamente (`streak + 1`). Sempre que um dia é criado, editado ou excluído retroativamente, o `streakEngine` recalcula a série histórica ordenada e atualiza `user_metrics_cache` em uma única transação.
- **Offline-First & Idempotência:** Toda mutação aceita `client_mutation_id` (UUID v4 gerado no dispositivo) e `updated_at` para sincronização segura quando a conexão retornar.
