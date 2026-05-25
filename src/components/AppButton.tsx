import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle
} from 'react-native';

import { colors, radii, spacing } from '../theme';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface AppButtonProps extends TouchableOpacityProps {
  title: string;
  loading?: boolean;
  variant?: Variant;
  style?: ViewStyle;
}

export const AppButton = ({
  title,
  loading = false,
  variant = 'primary',
  disabled,
  style,
  ...touchableProps
}: AppButtonProps) => {
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      disabled={isDisabled}
      style={[styles.base, styles[variant], isDisabled && styles.disabled, style]}
      {...touchableProps}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' || variant === 'ghost' ? colors.primary : colors.surface} />
      ) : (
        <Text style={[styles.text, styles[`${variant}Text` as const], isDisabled && styles.disabledText]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    borderRadius: radii.xl,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg
  },
  primary: {
    backgroundColor: colors.primary
  },
  secondary: {
    backgroundColor: colors.primarySoft
  },
  danger: {
    backgroundColor: colors.danger
  },
  ghost: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border
  },
  disabled: {
    opacity: 0.55
  },
  text: {
    fontSize: 15,
    fontWeight: '800'
  },
  primaryText: {
    color: colors.surface
  },
  secondaryText: {
    color: colors.primary
  },
  dangerText: {
    color: colors.surface
  },
  ghostText: {
    color: colors.primary
  },
  disabledText: {
    color: colors.surface
  }
});
