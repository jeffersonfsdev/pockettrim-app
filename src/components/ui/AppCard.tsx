import React from 'react';
import { StyleSheet, TouchableOpacity, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { RADIUS, SPACING } from '../../theme/tokens';

interface AppCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
  variant?: 'default' | 'primary' | 'secondaryTint';
}

export function AppCard({
  children,
  style,
  onPress,
  variant = 'default',
}: AppCardProps) {
  const { colors, isDark } = useTheme();

  const backgroundColor =
    variant === 'primary'
      ? colors.primary
      : variant === 'secondaryTint'
      ? colors.secondaryTint
      : colors.surface;

  const borderColor =
    variant === 'primary'
      ? colors.primary
      : variant === 'secondaryTint'
      ? isDark
        ? colors.primaryLight
        : colors.secondary
      : colors.border;

  const cardStyle: ViewStyle = {
    backgroundColor,
    borderColor,
    borderWidth: variant === 'primary' ? 0 : 1,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    ...(isDark
      ? {}
      : {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 6,
          elevation: 2,
        }),
  };

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        style={[cardStyle, style]}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
}
