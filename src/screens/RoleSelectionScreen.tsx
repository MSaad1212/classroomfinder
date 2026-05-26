import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { colors } from '../theme';
import { Role } from '../types';

interface Props {
  selectedRole: Role;
  onSelectRole: (role: Role) => void;
  onContinue: () => void;
}

export const RoleSelectionScreen = ({ selectedRole, onSelectRole, onContinue }: Props) => (
  <SafeAreaView style={styles.screen}>
    <View style={styles.header}>
      <View style={styles.logo}>
        <Icon name="scan" size={32} color={colors.surface} />
      </View>
      <Text style={styles.brand}>Classroom Finder</Text>
      <Text style={styles.caption}>Smart Study Spaces</Text>
    </View>

    <View style={styles.cards}>
      <RoleCard
        active={selectedRole === 'student'}
        icon="student"
        title="Student"
        description="Scan QR codes, view live seats, select one available seat, and release it when done."
        onPress={() => onSelectRole('student')}
      />
      <RoleCard
        active={selectedRole === 'manager'}
        icon="manager"
        title="Manager"
        description="Manage classrooms, update seat layouts, reset rooms, and monitor occupied seats."
        onPress={() => onSelectRole('manager')}
      />
    </View>

    <TouchableOpacity style={styles.continueButton} activeOpacity={0.86} onPress={onContinue}>
      <Text style={styles.continueText}>Continue</Text>
    </TouchableOpacity>
  </SafeAreaView>
);

interface RoleCardProps {
  title: string;
  description: string;
  active: boolean;
  icon: 'student' | 'manager';
  onPress: () => void;
}

const RoleCard = ({ title, description, active, icon, onPress }: RoleCardProps) => (
  <TouchableOpacity activeOpacity={0.86} onPress={onPress} style={[styles.card, active && styles.activeCard]}>
    <View style={[styles.badge, active && styles.activeBadge]}>
      <Icon name={icon} size={22} color={active ? colors.surface : colors.primary} />
    </View>
    <View style={styles.cardCopy}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={styles.cardText}>{description}</Text>
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 24,
    justifyContent: 'space-between'
  },
  header: {
    paddingTop: 36,
    alignItems: 'center'
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18
  },
  brand: {
    color: colors.primary,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
    textAlign: 'center'
  },
  caption: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4
  },
  cards: {
    gap: 14
  },
  card: {
    minHeight: 128,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.45)',
    padding: 18,
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center'
  },
  activeCard: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft
  },
  badge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center'
  },
  activeBadge: {
    backgroundColor: colors.primary
  },
  cardCopy: {
    flex: 1
  },
  cardTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900'
  },
  cardText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    marginTop: 5
  },
  continueButton: {
    height: 54,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  continueText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: '900'
  }
});
