import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';

export type BadgeTone = 'info' | 'warning' | 'success' | 'danger' | 'primary' | 'neutral';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  style?: ViewStyle;
}

export function StatusBadge({ label, tone = 'neutral', style }: StatusBadgeProps) {
  const { colors, fontSizes } = useTheme();

  const getColors = () => {
    switch (tone) {
      case 'info':
        return { bg: colors.infoBg, text: colors.info };
      case 'warning':
        return { bg: colors.warningBg, text: colors.warning };
      case 'success':
        return { bg: colors.successBg, text: colors.success };
      case 'danger':
        return { bg: colors.dangerBg, text: colors.danger };
      case 'primary':
        return { bg: colors.secondaryTint, text: colors.primary };
      default:
        return { bg: colors.inputBg, text: colors.textSecondary };
    }
  };

  const { bg, text } = getColors();

  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.text, { color: text, fontSize: fontSizes.badge }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '600',
  },
});
