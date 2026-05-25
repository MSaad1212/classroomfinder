import React, { useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { colors, radii, spacing } from '../theme';
import { Role, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'RoleSelection'>;

export const RoleSelectionScreen = ({ navigation }: Props) => {
  const [selectedRole, setSelectedRole] = useState<Role>('student');

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.brand}>Classroom Seat Finder</Text>
        <Text style={styles.caption}>Choose your access level</Text>
      </View>

      <View style={styles.cards}>
        <RoleCard
          active={selectedRole === 'student'}
          title="Student"
          description="Scan classroom QR codes, view live seats, book one available seat, and release it when done."
          onPress={() => setSelectedRole('student')}
        />
        <RoleCard
          active={selectedRole === 'admin'}
          title="Administrator"
          description="Monitor classroom capacity, release seats, and reset classroom layouts when a session ends."
          onPress={() => setSelectedRole('admin')}
        />
      </View>

      <AppButton title="Continue" onPress={() => navigation.navigate('Login', { role: selectedRole })} />
    </SafeAreaView>
  );
};

interface RoleCardProps {
  title: string;
  description: string;
  active: boolean;
  onPress: () => void;
}

const RoleCard = ({ title, description, active, onPress }: RoleCardProps) => (
  <TouchableOpacity
    activeOpacity={0.86}
    onPress={onPress}
    style={[styles.card, active && styles.activeCard]}
  >
    <View style={[styles.badge, active && styles.activeBadge]}>
      <Text style={[styles.badgeText, active && styles.activeBadgeText]}>{title.slice(0, 2).toUpperCase()}</Text>
    </View>
    <Text style={styles.cardTitle}>{title}</Text>
    <Text style={styles.cardText}>{description}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    justifyContent: 'space-between'
  },
  header: {
    paddingTop: spacing.xl,
    gap: spacing.xs
  },
  brand: {
    color: colors.primary,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '900'
  },
  caption: {
    color: colors.muted,
    fontSize: 15,
    fontWeight: '700'
  },
  cards: {
    gap: spacing.md
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.sm
  },
  activeCard: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft
  },
  badge: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center'
  },
  activeBadge: {
    backgroundColor: colors.primary
  },
  badgeText: {
    color: colors.primary,
    fontWeight: '900'
  },
  activeBadgeText: {
    color: colors.surface
  },
  cardTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900'
  },
  cardText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600'
  }
});
