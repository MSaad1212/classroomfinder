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
import { ActiveSession, Classroom, RootStackParamList, User } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'StudentHome'> & {
  user: User;
  classrooms: Classroom[];
  activeSession: ActiveSession | null;
  loading: boolean;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
};

export const StudentHomeScreen = ({
  navigation,
  user,
  classrooms,
  activeSession,
  loading,
  onRefresh,
  onLogout
}: Props) => {
  const campusLoad =
    classrooms.length === 0
      ? 0
      : Math.round(classrooms.reduce((sum, classroom) => sum + classroom.campusLoadPct, 0) / classrooms.length);

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {user.fullName.split(' ')[0]}</Text>
            <Text style={styles.subtitle}>Scan a classroom QR or choose a room to view live seats.</Text>
          </View>
          <TouchableOpacity onPress={onLogout} style={styles.logout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <StatCard label="Campus Load" value={`${campusLoad}%`} />
          <StatCard label="Classrooms" value={`${classrooms.length}`} />
        </View>

        {activeSession ? (
          <View style={styles.activeCard}>
            <Text style={styles.kicker}>Current Active Seat</Text>
            <Text style={styles.activeTitle}>
              {activeSession.roomName} - Seat {activeSession.seatId}
            </Text>
            <Text style={styles.activeMeta}>{Math.ceil(activeSession.remainingSeconds / 60)} minutes remaining</Text>
            <AppButton title="Manage Session" onPress={() => navigation.navigate('ActiveSession')} />
          </View>
        ) : (
          <View style={styles.scanCard}>
            <Text style={styles.kicker}>No active booking</Text>
            <Text style={styles.scanTitle}>Use the room QR code to avoid selecting the wrong classroom.</Text>
            <AppButton title="Scan Room QR" onPress={() => navigation.navigate('Scanner')} />
          </View>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Live Seat Availability</Text>
          <TouchableOpacity onPress={() => void onRefresh()}>
            <Text style={styles.sectionAction}>Refresh</Text>
          </TouchableOpacity>
        </View>

        {classrooms.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{loading ? 'Loading classrooms...' : 'No classrooms found'}</Text>
            <Text style={styles.emptyText}>
              {loading
                ? 'Fetching live classroom data from the backend.'
                : 'Ask an admin to create classroom records in the database.'}
            </Text>
          </View>
        ) : (
          classrooms.map((classroom) => (
            <ClassroomRow
              key={classroom.id}
              classroom={classroom}
              onPress={() => {
                if (!activeSession) {
                  navigation.navigate('SeatMap', { classroomId: classroom.id, mode: 'student' });
                  return;
                }

                Alert.alert(
                  'Active seat already selected',
                  'Release your current seat before selecting another classroom seat.'
                );
              }}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

interface StatCardProps {
  label: string;
  value: string;
}

const StatCard = ({ label, value }: StatCardProps) => (
  <View style={styles.statCard}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

interface ClassroomRowProps {
  classroom: Classroom;
  onPress: () => void;
}

const ClassroomRow = ({ classroom, onPress }: ClassroomRowProps) => {
  const full = classroom.availableSeats === 0;

  return (
    <TouchableOpacity activeOpacity={0.84} onPress={onPress} style={styles.classroomCard}>
      <View style={styles.classroomTop}>
        <View>
          <Text style={styles.classroomName}>{classroom.name}</Text>
          <Text style={styles.classroomMeta}>
            {classroom.hall} - {classroom.location}
          </Text>
        </View>
        <View style={[styles.availabilityPill, full && styles.fullPill]}>
          <Text style={[styles.availabilityText, full && styles.fullText]}>
            {full ? 'Full' : `${classroom.availableSeats} free`}
          </Text>
        </View>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${classroom.campusLoadPct}%` }]} />
      </View>
      <Text style={styles.syncText}>
        Wait {classroom.waitTimesMin} min - Synced {new Date(classroom.lastSyncedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })}
      </Text>
    </TouchableOpacity>
  );
};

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
    lineHeight: 20,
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
    gap: spacing.md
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
    fontSize: 24,
    fontWeight: '900'
  },
  statLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase'
  },
  activeCard: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.sm
  },
  kicker: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase'
  },
  activeTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900'
  },
  activeMeta: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800'
  },
  scanCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md
  },
  scanTitle: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '900'
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900'
  },
  sectionAction: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '900'
  },
  classroomCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm
  },
  classroomTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md
  },
  classroomName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900'
  },
  classroomMeta: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
    maxWidth: 230
  },
  availabilityPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.successSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 999
  },
  fullPill: {
    backgroundColor: colors.dangerSoft
  },
  availabilityText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '900'
  },
  fullText: {
    color: colors.danger
  },
  progressTrack: {
    height: 8,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 999,
    overflow: 'hidden'
  },
  progressFill: {
    height: 8,
    backgroundColor: colors.primary,
    borderRadius: 999
  },
  syncText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700'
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
