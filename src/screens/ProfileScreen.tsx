import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { colors } from '../theme';
import { Preferences, Role, User } from '../types';

interface Props {
  user: User;
  preferences: Preferences | null;
  onOpenDrawer: () => void;
  onLogout: () => void;
  onRoleChange: (role: Role) => Promise<void>;
  onToggleTheme: (enabled: boolean) => Promise<void>;
  onManageRooms: () => void;
}

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

export const ProfileScreen = ({
  user,
  preferences,
  onOpenDrawer,
  onLogout,
  onRoleChange,
  onToggleTheme,
  onManageRooms
}: Props) => {
  const [saving, setSaving] = useState(false);
  const selectedRole = preferences?.selectedRole || user.role;
  const isManager = selectedRole === 'manager' || selectedRole === 'admin';

  const switchRole = async (role: Role) => {
    if (saving || selectedRole === role) {
      return;
    }

    setSaving(true);
    try {
      await onRoleChange(role);
    } catch (error) {
      Alert.alert('Role update failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleTheme = async (enabled: boolean) => {
    setSaving(true);
    try {
      await onToggleTheme(enabled);
    } catch (error) {
      Alert.alert('Preference update failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={onOpenDrawer}>
          <Icon name="menu" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Academic Profile</Text>
        <TouchableOpacity style={styles.signOutButton} onPress={onLogout}>
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(user.fullName)}</Text>
          </View>
          <Text style={styles.name}>{user.fullName}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{isManager ? 'SYSTEM STAFF ACCESS' : 'STUDENT ENROLLED'}</Text>
          </View>
        </View>

        <View style={styles.infoCard}>
          <InfoRow label="Student ID / Code" value={user.studentCode || user.universityId} />
          <InfoRow label="Department Wing" value={user.department} />
          <InfoRow label="Level Semester" value={user.semester} />
        </View>

        <View style={styles.configCard}>
          <Text style={styles.configTitle}>Configuration Preferences</Text>
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceCopy}>
              <Text style={styles.preferenceLabel}>Eye-safe Cozy Dark Theme</Text>
              <Text style={styles.preferenceHint}>Saved locally for this profile.</Text>
            </View>
            <Switch
              value={Boolean(preferences?.darkTheme)}
              onValueChange={toggleTheme}
              disabled={saving}
              trackColor={{ false: colors.border, true: colors.primarySoft }}
              thumbColor={preferences?.darkTheme ? colors.primary : colors.surface}
            />
          </View>

          <View style={styles.roleSwitchBlock}>
            <Text style={styles.preferenceLabel}>Simulate Access Role Switch</Text>
            <View style={styles.roleSwitch}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.roleButton, selectedRole === 'student' && styles.roleButtonActive]}
                disabled={saving}
                onPress={() => void switchRole('student')}
              >
                <Icon name="student" size={16} color={selectedRole === 'student' ? colors.surface : colors.primary} />
                <Text style={[styles.roleButtonText, selectedRole === 'student' && styles.roleButtonTextActive]}>
                  Student
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.roleButton, isManager && styles.roleButtonActive]}
                disabled={saving}
                onPress={() => void switchRole('manager')}
              >
                <Icon name="manager" size={16} color={isManager ? colors.surface : colors.primary} />
                <Text style={[styles.roleButtonText, isManager && styles.roleButtonTextActive]}>Manager</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {isManager ? (
          <View style={styles.managerCard}>
            <Text style={styles.managerTitle}>Manager Tools Enabled</Text>
            <Text style={styles.managerText}>
              Manage classrooms, add seats, reset active bookings, and view classroom QR values from the local device database.
            </Text>
            <TouchableOpacity style={styles.managerButton} activeOpacity={0.85} onPress={onManageRooms}>
              <Text style={styles.managerButtonText}>Open Manage Rooms</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  header: {
    height: 62,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 21,
    fontWeight: '900'
  },
  signOutButton: {
    minHeight: 40,
    justifyContent: 'center'
  },
  signOutText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '900'
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 146,
    gap: 16
  },
  profileCard: {
    alignItems: 'center',
    borderRadius: 28,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    padding: 24,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.primarySoft,
    borderWidth: 3,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14
  },
  avatarText: {
    color: colors.primary,
    fontSize: 26,
    fontWeight: '900'
  },
  name: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900'
  },
  email: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2
  },
  roleBadge: {
    marginTop: 14,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  roleBadgeText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8
  },
  infoCard: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    overflow: 'hidden'
  },
  infoRow: {
    minHeight: 62,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(203,196,210,0.25)'
  },
  infoLabel: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '900'
  },
  infoValue: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right'
  },
  configCard: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    padding: 18,
    gap: 18
  },
  configTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900'
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16
  },
  preferenceCopy: {
    flex: 1
  },
  preferenceLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '900'
  },
  preferenceHint: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    marginTop: 2
  },
  roleSwitchBlock: {
    gap: 10
  },
  roleSwitch: {
    height: 48,
    borderRadius: 999,
    padding: 4,
    backgroundColor: colors.surfaceAlt,
    flexDirection: 'row',
    gap: 4
  },
  roleButton: {
    flex: 1,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8
  },
  roleButtonActive: {
    backgroundColor: colors.primary
  },
  roleButtonText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '900'
  },
  roleButtonTextActive: {
    color: colors.surface
  },
  managerCard: {
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    padding: 18,
    gap: 10
  },
  managerTitle: {
    color: colors.primary,
    fontSize: 17,
    fontWeight: '900'
  },
  managerText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700'
  },
  managerButton: {
    height: 46,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4
  },
  managerButtonText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '900'
  }
});
