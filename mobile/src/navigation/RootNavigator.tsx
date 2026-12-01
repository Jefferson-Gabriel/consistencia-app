import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  BarChart3,
  CalendarDays,
  Home,
  PlusCircle,
  User,
} from 'lucide-react-native';
import React from 'react';
import { CalendarScreen } from '../screens/CalendarScreen';
import { CheckInScreen } from '../screens/CheckInScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { useConsistencyStore } from '../store/useConsistencyStore';
import { darkTheme, lightTheme } from '../theme/tokens';

export type RootTabParamList = {
  Inicio: undefined;
  Calendario: undefined;
  Registrar: undefined;
  Estatisticas: undefined;
  Perfil: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

export function RootNavigator() {
  const themeMode = useConsistencyStore((s) => s.settings.theme);
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: theme.semantic.onPlan,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="Inicio"
        component={DashboardScreen}
        options={{
          tabBarLabel: 'Início',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Calendario"
        component={CalendarScreen}
        options={{
          tabBarLabel: 'Calendário',
          tabBarIcon: ({ color, size }) => (
            <CalendarDays size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Registrar"
        component={CheckInScreen}
        options={{
          tabBarLabel: 'Registrar',
          tabBarIcon: ({ color, size }) => (
            <PlusCircle size={size + 4} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Estatisticas"
        component={StatsScreen}
        options={{
          tabBarLabel: 'Estatísticas',
          tabBarIcon: ({ color, size }) => (
            <BarChart3 size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Perfil"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Perfil',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
