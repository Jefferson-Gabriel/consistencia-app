import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useConsistencyStore } from './src/store/useConsistencyStore';
import { darkTheme, lightTheme } from './src/theme/tokens';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: `${error.name}: ${error.message}`,
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={errorStyles.container}>
          <Text style={errorStyles.title}>Erro ao iniciar o aplicativo</Text>
          <ScrollView>
            <Text style={errorStyles.detail}>{this.state.errorMessage}</Text>
          </ScrollView>
        </View>
      );
    }
    return this.props.children;
  }
}

const errorStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D0F12',
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    color: '#EF4444',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  detail: {
    color: '#F3F4F6',
    fontSize: 13,
  },
});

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
    <AppErrorBoundary>
      <SafeAreaProvider>
        <NavigationContainer theme={navTheme}>
          <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
          <RootNavigator />
        </NavigationContainer>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}
