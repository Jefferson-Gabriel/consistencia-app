# Consistência — Frontend Mobile (Android & iOS — MVP)

Aplicativo mobile em **React Native + Expo (TypeScript)** para rastreamento de consistência alimentar, alinhado 100% ao backend (`schema.sql`, `streakEngine.ts` e `api-contracts.ts`).

## Arquitetura do Frontend

- **`src/theme/tokens.ts`**: Identidade visual minimalista com **tema escuro como padrão** (`#0D0F12`), suporte a modo claro e paleta semântica (Verde, Azul, Amarelo, Laranja, Vermelho e Cinza).
- **`src/utils/logicalDate.ts`**: Cálculo de `logicalDate` (`YYYY-MM-DD`) respeitando o fuso horário e o horário de encerramento do dia (`dayCutoffHour`), garantindo integridade nas sequências.
- **`src/engine/localStreakEngine.ts`**: Motor determinístico local espelhado do backend (`streakEngine.ts`), recalculando sequências, mediana, taxa de adesão, métricas de recuperação e frases dinâmicas sem culpa instantaneamente offline.
- **`src/store/useConsistencyStore.ts`**: Estado global com persistência local (`AsyncStorage`), fila de mutações offline (`clientMutationId`) e sincronização em lote (`POST /v1/sync/batch`).
- **`src/screens/`**:
  1. `DashboardScreen.tsx` (Início): Contador hero de sequência, progresso para o recorde, frases dinâmicas, calendário rápido de 14 dias, gráfico semanal e indicadores-chave.
  2. `CheckInScreen.tsx` (Registrar): Check-in em <30s para dias dentro do planejamento ou flexibilidade planejada, e formulário estruturado de múltiplos desvios por dia com edição retroativa.
  3. `CalendarScreen.tsx` (Calendário): Mapa visual mensal colorido com filtros por intensidade e motivo, indicador de registro atrasado e detalhes completos do dia selecionado.
  4. `StatsScreen.tsx` (Estatísticas): Gráficos mobile nativos para sequências históricas, distribuição de intensidade, recuperação pós-desvio e padrões comportamentais (dia da semana, refeição, motivo, útil vs. fim de semana).
  5. `ProfileScreen.tsx` (Perfil): Meta de sequência, regras personalizadas de cálculo, horário de corte do dia, tema escuro/claro, status de sincronização offline e controles LGPD.

## Como Executar

```bash
npm install
npx expo start
```
