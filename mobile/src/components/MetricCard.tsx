import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AppTheme } from '../theme/tokens';

interface MetricCardProps {
  theme: AppTheme;
  label: string;
  value: string | number;
  subtitle?: string;
  accentColor?: string;
}

export function MetricCard({
  theme,
  label,
  value,
  subtitle,
  accentColor,
}: MetricCardProps) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}
    >
      <Text style={[styles.label, { color: theme.textSecondary }]} numberOfLines={1}>
        {label}
      </Text>
      <Text
        style={[
          styles.value,
          { color: accentColor ?? theme.textPrimary },
        ]}
      >
        {value}
      </Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: theme.textMuted }]} numberOfLines={1}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '47%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 11,
  },
});
