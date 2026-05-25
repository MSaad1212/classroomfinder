import React, { useEffect, useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { SeatGrid } from '../components/SeatGrid';
import { api } from '../services/api';
import { colors, radii, spacing } from '../theme';
import { ActiveSession, Classroom, RootStackParamList, Seat, SeatStatus, User } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'SeatMap'> & {
  user: User;
  classroom?: Classroom;
  activeSession: ActiveSession | null;
  onBookSeat: (classroomId: string, seatId: string) => Promise<void>;
  onAdminSeatStatusChange: (classroomId: string, seatId: string, status: SeatStatus) => Promise<void>;
  onResetClassroom: (classroomId: string) => Promise<void>;
  onRefreshClassroom: (classroomId: string) => Promise<void>;
};

export const SeatMapScreen = ({
  route,
  navigation,
  user,
  classroom,
  activeSession,
  onBookSeat,
  onAdminSeatStatusChange,
  onResetClassroom,
  onRefreshClassroom
}: Props) => {
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const { classroomId, mode } = route.params;

  useEffect(() => {
    setRefreshing(true);
    void onRefreshClassroom(classroomId).finally(() => setRefreshing(false));
  }, [classroomId]);

  if (!classroom) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <Text style={styles.title}>Classroom not found</Text>
        <AppButton title="Back" onPress={() => navigation.goBack()} />
      </SafeAreaView>
    );
  }

  const onSeatPress = (seat: Seat) => {
    if (mode === 'admin') {
      const nextStatus = seat.status === 'available' ? 'occupied' : 'available';
      if (seat.status === 'out') {
        Alert.alert('Seat unavailable', 'Out-of-service seats cannot be changed from this screen.');
        return;
      }

      Alert.alert(
        `${nextStatus === 'occupied' ? 'Occupy' : 'Release'} ${seat.id}?`,
        `This will mark ${seat.id} as ${nextStatus}.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm', onPress: () => void onAdminSeatStatusChange(classroom.id, seat.id, nextStatus) }
        ]
      );
      return;
    }

    if (seat.status !== 'available') {
      Alert.alert('Seat unavailable', 'This seat is already occupied, reserved, or out of service.');
      return;
    }

    setSelectedSeat((current) => (current?.id === seat.id ? null : seat));
  };

  const confirmBooking = () => {
    if (!selectedSeat) {
      return;
    }

    if (activeSession) {
      Alert.alert('Active seat already selected', 'Release your current seat before booking another one.');
      return;
    }

    Alert.alert('Confirm seat selection?', `Book ${selectedSeat.id} in ${classroom.name} for one hour?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Book Seat',
        onPress: async () => {
          setLoading(true);
          try {
            await onBookSeat(classroom.id, selectedSeat.id);
            navigation.replace('ActiveSession');
          } catch (error) {
            Alert.alert('Seat sync failed', api.helpers.getFriendlyError(error));
            await onRefreshClassroom(classroom.id);
          } finally {
            setLoading(false);
          }
        }
      }
    ]);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>{classroom.name}</Text>
            <Text style={styles.subtitle}>
              {classroom.hall} - {classroom.availableSeats}/{classroom.totalSeats} seats available
            </Text>
          </View>
        </View>

        <View style={styles.legend}>
          <Legend color={colors.success} label="Available" />
          <Legend color={colors.danger} label="Occupied" />
          <Legend color={colors.warningSoft} label="Reserved" />
          <Legend color={colors.disabled} label="Out" />
        </View>

        {classroom.seats.length === 0 ? (
          <View style={styles.selectionCard}>
            <Text style={styles.selectionTitle}>{refreshing ? 'Loading seats...' : 'No seats configured'}</Text>
            <Text style={styles.selectionText}>
              {refreshing
                ? 'Fetching the latest classroom layout from the database.'
                : 'This classroom exists, but no seat layout has been configured yet.'}
            </Text>
          </View>
        ) : (
          <SeatGrid classroom={classroom} mode={mode} selectedSeatId={selectedSeat?.id} onSeatPress={onSeatPress} />
        )}

        {mode === 'student' ? (
          <View style={styles.selectionCard}>
            <Text style={styles.selectionTitle}>{selectedSeat ? `Seat ${selectedSeat.id}` : 'Select an available seat'}</Text>
            <Text style={styles.selectionText}>
              {selectedSeat
                ? `${selectedSeat.hasPower ? 'Power outlet. ' : ''}${selectedSeat.hasTable ? 'Study table. ' : ''}${
                    selectedSeat.isWindow ? 'Window side.' : ''
                  }`
                : 'Occupied, reserved, and out-of-service seats are blocked.'}
            </Text>
            <AppButton title="Confirm Booking" loading={loading} disabled={!selectedSeat} onPress={confirmBooking} />
          </View>
        ) : (
          <View style={styles.selectionCard}>
            <Text style={styles.selectionTitle}>Admin Seat Controls</Text>
            <Text style={styles.selectionText}>
              Tap an available seat to mark it occupied, or tap an occupied/reserved seat to release it.
            </Text>
            <AppButton
              title="Reset This Classroom"
              variant="danger"
              onPress={() => {
                Alert.alert('Reset classroom?', `Release all seats in ${classroom.name}?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Reset', style: 'destructive', onPress: () => void onResetClassroom(classroomId) }
                ]);
              }}
            />
          </View>
        )}

        <AppButton
          title="Refresh Live Seats"
          variant="ghost"
          onPress={() => void onRefreshClassroom(classroom.id)}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

interface LegendProps {
  color: string;
  label: string;
}

const Legend = ({ color, label }: LegendProps) => (
  <View style={styles.legendItem}>
    <View style={[styles.legendDot, { backgroundColor: color }]} />
    <Text style={styles.legendText}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  centerScreen: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md
  },
  header: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'center'
  },
  backButton: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border
  },
  backText: {
    color: colors.primary,
    fontWeight: '900'
  },
  headerCopy: {
    flex: 1
  },
  title: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 3
  },
  legendText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900'
  },
  selectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border
  },
  selectionTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '900'
  },
  selectionText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700'
  }
});
