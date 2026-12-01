import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useConsistencyStore } from './src/store/useConsistencyStore';
import { darkTheme, lightTheme } from './src/theme/tokens';

export default function App() {
  const themeMode = useConsistencyStore((s) => s.settings.theme);
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const navTheme =
    themeMode === 'dark'
      ? {
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            background: theme.bg,
            card: theme.surface,
            text: theme.textPrimary,
            border: theme.border,
            primary: theme.semantic.onPlan,
          },
        }
      : {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            background: theme.bg,
            card: theme.surface,
            text: theme.textPrimary,
            border: theme.border,
            primary: theme.semantic.onPlan,
          },
        };

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={navTheme}>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <RootNavigator />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
