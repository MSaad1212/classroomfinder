import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing } from '../theme';

interface MessageBoxProps {
  message?: string;
  type?: 'error' | 'success' | 'info';
}

export const MessageBox = ({ message, type = 'info' }: MessageBoxProps) => {
  if (!message) {
    return null;
  }

  return (
    <View style={[styles.box, styles[type]]}>
      <Text style={[styles.text, styles[`${type}Text` as const]]}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1
  },
  info: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primarySoft
  },
  success: {
    backgroundColor: colors.successSoft,
    borderColor: colors.successSoft
  },
  error: {
    backgroundColor: colors.dangerSoft,
    borderColor: colors.dangerSoft
  },
  text: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700'
  },
  infoText: {
    color: colors.primary
  },
  successText: {
    color: colors.success
  },
  errorText: {
    color: colors.danger
  }
});
