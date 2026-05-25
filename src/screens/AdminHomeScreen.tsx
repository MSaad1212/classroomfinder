import React from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { colors, radii, spacing } from '../theme';
import { Classroom, RootStackParamList, User } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'AdminHome'> & {
  user: User;
  classrooms: Classroom[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
  onReleaseAllSeats: () => Promise<void>;
  onResetClassroom: (classroomId: string) => Promise<void>;
};

export const AdminHomeScreen = ({
  navigation,
  user,
  classrooms,
  loading,
  onRefresh,
  onLogout,
  onReleaseAllSeats,
  onResetClassroom
}: Props) => {
  const totals = classrooms.reduce(
    (acc, classroom) => {
      acc.seats += classroom.totalSeats;
      acc.available += classroom.availableSeats;
      return acc;
    },
    { seats: 0, available: 0 }
  );
  const occupied = totals.seats - totals.available;

  const confirmReleaseAll = () => {
    Alert.alert('Release all seats?', 'This will mark every active or reserved seat as available.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Release All', style: 'destructive', onPress: () => void onReleaseAllSeats() }
    ]);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Admin Home</Text>
            <Text style={styles.subtitle}>{user.fullName} - Classroom seat operations</Text>
          </View>
          <TouchableOpacity onPress={onLogout} style={styles.logout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <AdminStat label="Available" value={`${totals.available}`} />
          <AdminStat label="Occupied" value={`${occupied}`} />
          <AdminStat label="Rooms" value={`${classrooms.length}`} />
        </View>

        <View style={styles.actionCard}>
          <Text style={styles.actionTitle}>Seat Release Control</Text>
          <Text style={styles.actionText}>Use this after a class ends or when seat sync needs a full-room correction.</Text>
          <AppButton title="Release All Seats" variant="danger" onPress={confirmReleaseAll} />
        </View>

        <Text style={styles.sectionTitle}>Managed Classrooms</Text>
        {classrooms.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{loading ? 'Loading classrooms...' : 'No classrooms found'}</Text>
            <Text style={styles.emptyText}>
              {loading
                ? 'Fetching classroom data from the database.'
                : 'Seed or create classrooms in the backend database before managing seats.'}
            </Text>
          </View>
        ) : (
          classrooms.map((classroom) => (
            <View key={classroom.id} style={styles.roomCard}>
              <TouchableOpacity
                activeOpacity={0.84}
                onPress={() => navigation.navigate('SeatMap', { classroomId: classroom.id, mode: 'admin' })}
              >
                <View style={styles.roomTop}>
                  <View>
                    <Text style={styles.roomTitle}>{classroom.name}</Text>
                    <Text style={styles.roomMeta}>
                      {classroom.hall} - {classroom.availableSeats}/{classroom.totalSeats} available
                    </Text>
                  </View>
                  <Text style={styles.manageText}>Manage</Text>
                </View>
              </TouchableOpacity>

              <View style={styles.roomActions}>
                <AppButton
                  title="Reset Room"
                  variant="secondary"
                  style={styles.roomActionButton}
                  onPress={() => {
                    Alert.alert('Reset classroom?', `Release all seats in ${classroom.name}?`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Reset', onPress: () => void onResetClassroom(classroom.id) }
                    ]);
                  }}
                />
                <AppButton
                  title="Open Seats"
                  variant="ghost"
                  style={styles.roomActionButton}
                  onPress={() => navigation.navigate('SeatMap', { classroomId: classroom.id, mode: 'admin' })}
                />
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

interface AdminStatProps {
  label: string;
  value: string;
}

const AdminStat = ({ label, value }: AdminStatProps) => (
  <View style={styles.statCard}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    alignItems: 'flex-start'
  },
  greeting: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '700',
    maxWidth: 250
  },
  logout: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border
  },
  logoutText: {
    color: colors.danger,
    fontWeight: '900'
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border
  },
  statValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900'
  },
  statLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '900',
    textTransform: 'uppercase'
  },
  actionCard: {
    backgroundColor: colors.warningSoft,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: '#ead28d'
  },
  actionTitle: {
    color: colors.warning,
    fontSize: 18,
    fontWeight: '900'
  },
  actionText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700'
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
    marginTop: spacing.sm
  },
  roomCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md
  },
  roomTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md
  },
  roomTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900'
  },
  roomMeta: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2
  },
  manageText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '900'
  },
  roomActions: {
    flexDirection: 'row',
    gap: spacing.sm
  },
  roomActionButton: {
    flex: 1,
    minHeight: 44
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900'
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700'
  }
});
