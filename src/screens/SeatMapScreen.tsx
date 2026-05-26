import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { authService } from '../services/authService';
import { colors } from '../theme';
import { ActiveSession, Classroom, Role, Seat, SeatStatus, User } from '../types';

interface Props {
  user: User;
  classroom?: Classroom | null;
  activeSession: ActiveSession | null;
  mode: Role;
  onClose: () => void;
  onBookSeat: (classroomId: string, seatCode: string) => Promise<void>;
  onReleaseActiveSeat: () => Promise<void>;
  onAdminSeatStatusChange: (classroomId: string, seatCode: string, status: SeatStatus) => Promise<void>;
  onResetClassroom: (classroomId: string) => Promise<void>;
  onRefreshClassroom: (classroomId: string) => Promise<void>;
}

const statusColors: Record<SeatStatus | 'selected', string> = {
  available: '#10b981',
  occupied: colors.danger,
  reserved: '#c9a74d',
  out: colors.disabled,
  selected: colors.primary
};

export const SeatMapScreen = ({
  user,
  classroom,
  activeSession,
  mode,
  onClose,
  onBookSeat,
  onReleaseActiveSeat,
  onAdminSeatStatusChange,
  onResetClassroom,
  onRefreshClassroom
}: Props) => {
  const [selectedSeat, setSelectedSeat] = useState<Seat | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const isManager = mode === 'manager' || mode === 'admin' || user.role === 'manager' || user.role === 'admin';

  useEffect(() => {
    if (!classroom?.id) {
      return;
    }
    setRefreshing(true);
    void onRefreshClassroom(classroom.id).finally(() => setRefreshing(false));
  }, [classroom?.id]);

  const seatRows = useMemo(() => {
    if (!classroom) {
      return [];
    }

    const grouped = classroom.seats.reduce<Record<string, Seat[]>>((acc, seat) => {
      acc[seat.rowLabel] = acc[seat.rowLabel] || [];
      acc[seat.rowLabel].push(seat);
      return acc;
    }, {});

    return Object.entries(grouped)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([label, seats]) => ({
        label,
        seats: seats.sort((left, right) => left.colNumber - right.colNumber)
      }));
  }, [classroom]);

  if (!classroom) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <View style={styles.notFoundIcon}>
          <Icon name="room" size={28} color={colors.primary} />
        </View>
        <Text style={styles.notFoundTitle}>Classroom not found</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={onClose}>
          <Text style={styles.primaryButtonText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const handleSeatPress = (seat: Seat) => {
    if (isManager) {
      const nextStatus: SeatStatus = seat.status === 'available' ? 'occupied' : 'available';
      Alert.alert(
        `${nextStatus === 'occupied' ? 'Mark occupied' : 'Release'} ${seat.seatCode}?`,
        `This updates ${classroom.name} in the local SQLite database.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Confirm',
            onPress: async () => {
              setLoading(true);
              try {
                await onAdminSeatStatusChange(classroom.id, seat.seatCode, nextStatus);
              } catch (error) {
                Alert.alert('Sync failure', authService.getFriendlyError(error));
              } finally {
                setLoading(false);
              }
            }
          }
        ]
      );
      return;
    }

    if (activeSession && activeSession.seatCode !== seat.seatCode) {
      Alert.alert('Active seat already selected', 'Release your current seat before booking another one.');
      return;
    }

    if (seat.status !== 'available') {
      Alert.alert('Seat unavailable', 'Occupied, reserved, and unavailable seats cannot be selected.');
      return;
    }

    setSelectedSeat((current) => (current?.seatCode === seat.seatCode ? null : seat));
  };

  const confirmSelection = () => {
    if (!selectedSeat) {
      return;
    }

    Alert.alert('Confirm seat selection?', `Book ${selectedSeat.seatCode} in ${classroom.name} for one hour?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setLoading(true);
          try {
            await onBookSeat(classroom.id, selectedSeat.seatCode);
            setSelectedSeat(null);
          } catch (error) {
            Alert.alert('Seat sync failed', authService.getFriendlyError(error));
            await onRefreshClassroom(classroom.id);
          } finally {
            setLoading(false);
          }
        }
      }
    ]);
  };

  const releaseCurrentSeat = () => {
    Alert.alert('Release seat?', 'Your active seat will become available immediately.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Release',
        style: 'destructive',
        onPress: async () => {
          setLoading(true);
          try {
            await onReleaseActiveSeat();
          } catch (error) {
            Alert.alert('Release failed', authService.getFriendlyError(error));
          } finally {
            setLoading(false);
          }
        }
      }
    ]);
  };

  const selectedCode = selectedSeat?.seatCode || (activeSession?.classroomId === classroom.id ? activeSession.seatCode : '');

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} activeOpacity={0.85} onPress={onClose}>
            <Icon name="back" size={31} color={colors.primary} />
          </TouchableOpacity>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>{classroom.name} Seating Plan</Text>
            <Text style={styles.subtitle}>
              {classroom.hall} • {classroom.location}
            </Text>
          </View>
          <View style={styles.liveBadge}>
            <Text style={styles.liveBadgeText}>LIVE MAP</Text>
          </View>
        </View>

        <View style={styles.availabilityCard}>
          <View>
            <Text style={styles.cardKicker}>SEAT AVAILABILITY</Text>
            <Text style={styles.bigValue}>
              {classroom.availableSeats}/{classroom.totalSeats}
            </Text>
          </View>
          <View style={styles.loadBadge}>
            <Text style={styles.loadBadgeText}>{classroom.campusLoadPct}% Load</Text>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.legend}>
          <Legend color={statusColors.available} label="Available" />
          <Legend color={statusColors.occupied} label="Occupied" />
          <Legend color={statusColors.selected} label="Selected" />
          <Legend color={statusColors.reserved} label="Reserved" />
          <Legend color={statusColors.out} label="Unavailable" />
        </ScrollView>

        <View style={styles.mapShell}>
          {refreshing ? (
            <View style={styles.loadingMap}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.loadingText}>Syncing local seat map...</Text>
            </View>
          ) : seatRows.length === 0 ? (
            <View style={styles.loadingMap}>
              <Text style={styles.emptyTitle}>No seats configured</Text>
              <Text style={styles.emptyText}>Manager tools can add seats to this classroom.</Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mapScroller}>
              <View style={styles.rows}>
                {seatRows.map((row) => (
                  <View key={row.label} style={styles.seatRow}>
                    <Text style={styles.rowLabel}>{row.label}</Text>
                    {row.seats.map((seat, index) => {
                      const selected = selectedCode === seat.seatCode;
                      const seatColor = selected ? statusColors.selected : statusColors[seat.status];
                      const blocked = !isManager && seat.status !== 'available' && !selected;
                      return (
                        <React.Fragment key={seat.seatCode}>
                          {index === 4 ? <View style={styles.aisle} /> : null}
                          <TouchableOpacity
                            activeOpacity={blocked ? 1 : 0.82}
                            disabled={loading}
                            onPress={() => handleSeatPress(seat)}
                            style={[
                              styles.seat,
                              { backgroundColor: seatColor },
                              blocked && styles.blockedSeat,
                              selected && styles.selectedSeat
                            ]}
                          >
                            <Text style={styles.seatText}>{seat.seatCode}</Text>
                          </TouchableOpacity>
                        </React.Fragment>
                      );
                    })}
                  </View>
                ))}
              </View>
            </ScrollView>
          )}
        </View>

        {isManager ? (
          <View style={styles.actionCard}>
            <Text style={styles.actionTitle}>Manager Seat Controls</Text>
            <Text style={styles.actionText}>Tap a seat to mark it occupied or release it. Reset releases all seats in this room.</Text>
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={[styles.secondaryButton, loading && styles.disabledButton]}
                disabled={loading}
                onPress={() => void onRefreshClassroom(classroom.id)}
              >
                <Text style={styles.secondaryButtonText}>Refresh</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.dangerButton, loading && styles.disabledButton]}
                disabled={loading}
                onPress={() => {
                  Alert.alert('Reset all seats?', `Release all active seats in ${classroom.name}?`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Reset', style: 'destructive', onPress: () => void onResetClassroom(classroom.id) }
                  ]);
                }}
              >
                <Text style={styles.dangerButtonText}>Reset Seats</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.actionCard}>
            <Text style={styles.actionTitle}>
              {activeSession?.classroomId === classroom.id
                ? `Active Seat ${activeSession.seatCode}`
                : selectedSeat
                  ? `Seat ${selectedSeat.seatCode}`
                  : 'Select an available seat'}
            </Text>
            <Text style={styles.actionText}>
              {activeSession?.classroomId === classroom.id
                ? 'This seat is occupied by your current study session.'
                : selectedSeat
                  ? `${selectedSeat.hasPower ? 'Power outlet. ' : ''}${selectedSeat.hasTable ? 'Study table. ' : ''}${
                      selectedSeat.isWindow ? 'Window side.' : ''
                    }`
                  : 'Occupied, reserved, and unavailable seats are disabled.'}
            </Text>
            {activeSession?.classroomId === classroom.id ? (
              <TouchableOpacity style={styles.dangerButton} disabled={loading} onPress={releaseCurrentSeat}>
                <Text style={styles.dangerButtonText}>{loading ? 'Releasing...' : 'Release Seat'}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.primaryButton, (!selectedSeat || loading) && styles.disabledButton]}
                disabled={!selectedSeat || loading}
                onPress={confirmSelection}
              >
                <Text style={styles.primaryButtonText}>{loading ? 'Saving...' : 'Confirm Seat Selection'}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const Legend = ({ color, label }: { color: string; label: string }) => (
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
    gap: 14
  },
  notFoundIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  notFoundTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900'
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 148,
    gap: 18
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerCopy: {
    flex: 1
  },
  title: {
    color: colors.text,
    fontSize: 19,
    lineHeight: 24,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2
  },
  liveBadge: {
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 6
  },
  liveBadgeText: {
    color: colors.primary,
    fontSize: 9,
    fontWeight: '900'
  },
  availabilityCard: {
    minHeight: 96,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  cardKicker: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.7
  },
  bigValue: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '900',
    marginTop: 2
  },
  loadBadge: {
    borderRadius: 999,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  loadBadgeText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900'
  },
  legend: {
    gap: 8,
    paddingRight: 20
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)'
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5
  },
  legendText: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '900'
  },
  mapShell: {
    borderRadius: 24,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    paddingVertical: 18,
    minHeight: 455
  },
  loadingMap: {
    minHeight: 360,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 20
  },
  loadingText: {
    color: colors.muted,
    fontWeight: '800'
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900'
  },
  emptyText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center'
  },
  mapScroller: {
    paddingHorizontal: 12
  },
  rows: {
    gap: 8
  },
  seatRow: {
    minWidth: 334,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  rowLabel: {
    width: 20,
    color: colors.muted,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center'
  },
  aisle: {
    width: 14
  },
  seat: {
    width: 38,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2
  },
  selectedSeat: {
    borderWidth: 3,
    borderColor: colors.surface
  },
  blockedSeat: {
    opacity: 0.82
  },
  seatText: {
    color: colors.surface,
    fontSize: 9,
    fontWeight: '900'
  },
  actionCard: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    padding: 18,
    gap: 12
  },
  actionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900'
  },
  actionText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700'
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10
  },
  primaryButton: {
    height: 48,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '900'
  },
  secondaryButton: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '900'
  },
  dangerButton: {
    flex: 1,
    height: 46,
    borderRadius: 999,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16
  },
  dangerButtonText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '900'
  },
  disabledButton: {
    opacity: 0.5
  }
});
