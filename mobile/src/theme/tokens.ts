export type ThemeMode = 'dark' | 'light';

export interface AppTheme {
  mode: ThemeMode;
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  semantic: {
    onPlan: string;        // Verde
    plannedFlex: string;   // Azul
    lightDev: string;      // Amarelo
    moderateDev: string;   // Laranja
    heavyDev: string;      // Vermelho
    unlogged: string;      // Cinza
  };
}

export const darkTheme: AppTheme = {
  mode: 'dark',
  bg: '#0D0F12',
  surface: '#151921',
  surfaceElevated: '#1D222D',
  border: '#262C3A',
  textPrimary: '#F3F4F6',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  accent: '#22C55E',
  semantic: {
    onPlan: '#22C55E',
    plannedFlex: '#3B82F6',
    lightDev: '#EAB308',
    moderateDev: '#F97316',
    heavyDev: '#EF4444',
    unlogged: '#374151',
  },
};

export const lightTheme: AppTheme = {
  mode: 'light',
  bg: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceElevated: '#EEF2F6',
  border: '#DCE1E9',
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#9CA3AF',
  accent: '#16A34A',
  semantic: {
    onPlan: '#16A34A',
    plannedFlex: '#2563EB',
    lightDev: '#CA8A04',
    moderateDev: '#EA580C',
    heavyDev: '#DC2626',
    unlogged: '#D1D5DB',
  },
};

export const STATUS_META = {
  on_plan: {
    label: 'Dentro do planejamento',
    shortLabel: 'No plano',
    colorKey: 'onPlan' as const,
  },
  planned_flex: {
    label: 'Flexibilidade planejada',
    shortLabel: 'Flexível',
    colorKey: 'plannedFlex' as const,
  },
  light_deviation: {
    label: 'Desvio leve',
    shortLabel: 'Leve',
    colorKey: 'lightDev' as const,
  },
  moderate_deviation: {
    label: 'Desvio médio',
    shortLabel: 'Médio',
    colorKey: 'moderateDev' as const,
  },
  heavy_deviation: {
    label: 'Desvio pesado',
    shortLabel: 'Pesado',
    colorKey: 'heavyDev' as const,
  },
};
