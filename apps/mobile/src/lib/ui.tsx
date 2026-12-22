import { memo } from 'react';
import { View, Text, StyleSheet, type ViewStyle } from 'react-native';
import { colors } from './theme';

const badgeVariants = {
  success: { bg: colors.successBg, fg: '#047857' },
  warning: { bg: colors.warningBg, fg: '#b45309' },
  danger: { bg: colors.dangerBg, fg: '#b91c1c' },
  info: { bg: '#eff6ff', fg: '#1d4ed8' },
  default: { bg: '#f1f5f9', fg: colors.muted },
  brand: { bg: '#e0f2fe', fg: '#0369a1' },
} as const;

export type BadgeVariant = keyof typeof badgeVariants;

export const Badge = memo(function Badge({
  label,
  variant = 'default',
}: {
  label: string;
  variant?: BadgeVariant;
}) {
  const v = badgeVariants[variant];
  return (
    <View style={[styles.badge, { backgroundColor: v.bg }]}>
      <Text style={[styles.badgeText, { color: v.fg }]}>{label}</Text>
    </View>
  );
});

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
});
