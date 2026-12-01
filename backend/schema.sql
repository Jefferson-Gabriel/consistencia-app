-- ============================================================================
-- CONSISTÊNCIA — SCHEMA POSTGRESQL / SUPABASE (MVP + BASE PARA V2/V3)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
CREATE TYPE day_status AS ENUM (
  'on_plan',            -- Verde: Dentro do planejamento
  'planned_flex',       -- Azul: Flexibilidade planejada (não quebra sequência)
  'light_deviation',    -- Amarelo: Desvio leve
  'moderate_deviation', -- Laranja: Desvio médio
  'heavy_deviation'     -- Vermelho: Desvio pesado
);

CREATE TYPE deviation_intensity AS ENUM (
  'light',
  'moderate',
  'heavy'
);

-- ----------------------------------------------------------------------------
-- 2. PERFIL E CONFIGURAÇÕES DO USUÁRIO
-- ----------------------------------------------------------------------------
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  tracking_start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  main_goal TEXT,
  current_target_streak INTEGER NOT NULL DEFAULT 7 CHECK (current_target_streak > 0),
  lgpd_consent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_settings (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  day_cutoff_hour SMALLINT NOT NULL DEFAULT 0 CHECK (day_cutoff_hour BETWEEN 0 AND 6),
  count_flex_as_adherent BOOLEAN NOT NULL DEFAULT TRUE,
  unlogged_day_breaks_streak BOOLEAN NOT NULL DEFAULT TRUE,
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  language TEXT NOT NULL DEFAULT 'pt-BR',
  unit_system TEXT NOT NULL DEFAULT 'metric' CHECK (unit_system IN ('metric', 'imperial')),
  custom_meals JSONB NOT NULL DEFAULT '[
    {"id": "breakfast", "label": "Café da manhã", "active": true},
    {"id": "morning_snack", "label": "Lanche da manhã", "active": true},
    {"id": "lunch", "label": "Almoço", "active": true},
    {"id": "afternoon_snack", "label": "Lanche da tarde", "active": true},
    {"id": "dinner", "label": "Jantar", "active": true},
    {"id": "supper", "label": "Ceia", "active": true},
    {"id": "other", "label": "Outras refeições", "active": true}
  ]'::jsonb,
  custom_reasons JSONB NOT NULL DEFAULT '[
    "Vontade de comer algo específico",
    "Fome excessiva",
    "Ansiedade",
    "Estresse",
    "Tédio",
    "Evento social",
    "Final de semana",
    "Festa ou comemoração",
    "Falta de planejamento",
    "Disponibilidade de alimentos",
    "Alimentação por impulso",
    "Outro motivo"
  ]'::jsonb,
  custom_classifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  notifications_config JSONB NOT NULL DEFAULT '{
    "daily_checkin_enabled": true,
    "daily_checkin_time": "21:00",
    "near_record_alert": true,
    "weekly_summary": true,
    "monthly_summary": true
  }'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. REGISTRO DIÁRIO PRINCIPAL (1 POR DATA LÓGICA)
-- ----------------------------------------------------------------------------
CREATE TABLE daily_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  logical_date DATE NOT NULL,
  status day_status NOT NULL DEFAULT 'on_plan',
  is_late_entry BOOLEAN NOT NULL DEFAULT FALSE,
  diary_note TEXT,
  client_mutation_id UUID,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_logical_date UNIQUE (user_id, logical_date)
);

CREATE INDEX idx_daily_logs_user_date ON daily_logs (user_id, logical_date DESC);
CREATE INDEX idx_daily_logs_user_status ON daily_logs (user_id, status);

-- ----------------------------------------------------------------------------
-- 4. DESVIOS ALIMENTARES (0..N POR DIA)
-- ----------------------------------------------------------------------------
CREATE TABLE deviations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  logical_date DATE NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  meal_type TEXT NOT NULL,
  food_description TEXT NOT NULL,
  approx_quantity TEXT,
  intensity deviation_intensity NOT NULL,
  is_planned BOOLEAN NOT NULL DEFAULT FALSE,
  reasons TEXT[] NOT NULL DEFAULT '{}',
  emotions TEXT[] NOT NULL DEFAULT '{}',
  hunger_before SMALLINT CHECK (hunger_before BETWEEN 1 AND 5),
  satiety_after SMALLINT CHECK (satiety_after BETWEEN 1 AND 5),
  had_physical_hunger BOOLEAN,
  feeling_after TEXT,
  prevention_idea TEXT,
  next_time_plan TEXT,
  notes TEXT,
  photo_url TEXT,
  client_mutation_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_deviations_user_date ON deviations (user_id, logical_date DESC);
CREATE INDEX idx_deviations_daily_log ON deviations (daily_log_id);
CREATE INDEX idx_deviations_reasons ON deviations USING GIN (reasons);

-- ----------------------------------------------------------------------------
-- 5. CACHE DE MÉTRICAS RECALCULADAS (LEITURA RÁPIDA NO DASHBOARD E WIDGETS)
-- ----------------------------------------------------------------------------
CREATE TABLE user_metrics_cache (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  shortest_completed_streak INTEGER NOT NULL DEFAULT 0,
  avg_streak NUMERIC(6,2) NOT NULL DEFAULT 0,
  median_streak NUMERIC(6,2) NOT NULL DEFAULT 0,
  completed_streaks_count INTEGER NOT NULL DEFAULT 0,
  best_streak_no_moderate_or_heavy INTEGER NOT NULL DEFAULT 0,
  best_streak_no_heavy INTEGER NOT NULL DEFAULT 0,
  current_checkin_streak INTEGER NOT NULL DEFAULT 0,
  current_next_day_recovery_streak INTEGER NOT NULL DEFAULT 0,
  total_logged_days INTEGER NOT NULL DEFAULT 0,
  total_on_plan_days INTEGER NOT NULL DEFAULT 0,
  total_planned_flex_days INTEGER NOT NULL DEFAULT 0,
  adherence_percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  days_since_last_deviation INTEGER,
  avg_days_between_deviations NUMERIC(6,2),
  avg_recovery_days NUMERIC(6,2),
  next_day_recovery_rate NUMERIC(5,2),
  light_deviations_count INTEGER NOT NULL DEFAULT 0,
  moderate_deviations_count INTEGER NOT NULL DEFAULT 0,
  heavy_deviations_count INTEGER NOT NULL DEFAULT 0,
  dynamic_insights JSONB NOT NULL DEFAULT '[]'::jsonb,
  recalculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. METAS E CONQUISTAS (ESTRUTURA PREPARADA PARA V2)
-- ----------------------------------------------------------------------------
CREATE TABLE goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  goal_type TEXT NOT NULL, -- 'streak', 'adherence_pct', 'no_heavy_days', 'checkin_streak'
  target_value NUMERIC(8,2) NOT NULL,
  current_value NUMERIC(8,2) NOT NULL DEFAULT 0,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_code TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT uq_user_achievement UNIQUE (user_id, achievement_code)
);

-- ----------------------------------------------------------------------------
-- 7. TRIGGER: SINCRONIZAR STATUS DO DIA COM A MAIOR INTENSIDADE DE DESVIO
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION sync_daily_log_status_from_deviations()
RETURNS TRIGGER AS $$
DECLARE
  v_log_id UUID;
  v_max_status day_status;
  v_current_status day_status;
BEGIN
  v_log_id := COALESCE(NEW.daily_log_id, OLD.daily_log_id);

  SELECT status INTO v_current_status FROM daily_logs WHERE id = v_log_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Considera desvios não planejados para definir a cor/gravidade do dia
  SELECT
    CASE
      WHEN BOOL_OR(intensity = 'heavy' AND is_planned = FALSE) THEN 'heavy_deviation'::day_status
      WHEN BOOL_OR(intensity = 'moderate' AND is_planned = FALSE) THEN 'moderate_deviation'::day_status
      WHEN BOOL_OR(intensity = 'light' AND is_planned = FALSE) THEN 'light_deviation'::day_status
      WHEN BOOL_OR(is_planned = TRUE) THEN 'planned_flex'::day_status
      ELSE NULL
    END
  INTO v_max_status
  FROM deviations
  WHERE daily_log_id = v_log_id;

  IF v_max_status IS NOT NULL THEN
    UPDATE daily_logs
       SET status = v_max_status,
           updated_at = NOW()
     WHERE id = v_log_id;
  ELSIF v_current_status IN ('light_deviation', 'moderate_deviation', 'heavy_deviation') THEN
    -- Todos os desvios foram removidos: restaura para dentro do planejamento
    UPDATE daily_logs
       SET status = 'on_plan',
           updated_at = NOW()
     WHERE id = v_log_id;
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_daily_status
AFTER INSERT OR UPDATE OR DELETE ON deviations
FOR EACH ROW
EXECUTE FUNCTION sync_daily_log_status_from_deviations();

-- ----------------------------------------------------------------------------
-- 8. ROW-LEVEL SECURITY (LGPD & PRIVACIDADE POR PADRÃO)
-- ----------------------------------------------------------------------------
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE deviations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_metrics_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_profile" ON profiles FOR ALL USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "own_settings" ON user_settings FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_daily_logs" ON daily_logs FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_deviations" ON deviations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_metrics_cache" ON user_metrics_cache FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_goals" ON goals FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own_achievements" ON user_achievements FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
