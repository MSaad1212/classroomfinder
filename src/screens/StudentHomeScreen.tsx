import React from 'react';
import {
  Alert,
  ImageBackground,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';

import { roomImages } from '../assets';
import { AppHeader } from '../components/AppShell';
import { Icon } from '../components/Icon';
import { colors } from '../theme';
import { ActiveSession, Classroom, User } from '../types';

interface Props {
  user: User;
  classrooms: Classroom[];
  activeSession: ActiveSession | null;
  loading: boolean;
  onRefresh: () => Promise<void>;
  onOpenDrawer: () => void;
  onOpenScanner: () => void;
  onOpenSeatMap: (classroomId: string) => void;
  onManageSession: () => void;
}

export const StudentHomeScreen = ({
  user,
  classrooms,
  activeSession,
  loading,
  onRefresh,
  onOpenDrawer,
  onOpenScanner,
  onOpenSeatMap,
  onManageSession
}: Props) => {
  const browseRooms = ['302', 'lib', 'math', 'pods']
    .map((id) => classrooms.find((classroom) => classroom.id === id))
    .filter(Boolean) as Classroom[];
  const campusLoad = activeSession ? 84 : 76;
  const waitTime = activeSession ? 12 : 8;

  const firstName = user.fullName.split(' ')[0] || 'Alex';

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Classroom Finder"
        onMenu={onOpenDrawer}
        onBell={() => Alert.alert('Notifications', 'Room 302 is reaching high peak load limits.')}
        onSearch={onOpenScanner}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.greetingBlock}>
          <Text style={styles.greeting}>Hello, {firstName}!</Text>
          <Text style={styles.greetingSub}>Ready for your next study session? Check available spaces below.</Text>
        </View>

        {activeSession ? (
          <View style={styles.activeCard}>
            <View style={styles.activeOrb} />
            <View style={styles.activeTop}>
              <View>
                <Text style={styles.kicker}>CURRENT ACTIVE SESSION</Text>
                <Text style={styles.activeTitle}>
                  {activeSession.roomName}, {activeSession.hall}
                </Text>
              </View>
              <View style={styles.activeIcon}>
                <Icon name="seat" size={22} color={colors.primary} />
              </View>
            </View>

            <View style={styles.pillRow}>
              <View style={styles.greenPill}>
                <View style={styles.greenDot} />
                <Text style={styles.greenPillText}>Active Seat: {activeSession.seatCode}</Text>
              </View>
              <View style={styles.timePill}>
                <Text style={styles.timePillText}>{Math.max(1, Math.ceil(activeSession.remainingSeconds / 60))}m left</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.manageButton} onPress={onManageSession} activeOpacity={0.86}>
              <Text style={styles.manageText}>Manage Study Session</Text>
              <Icon name="back" size={18} color={colors.surface} style={styles.forwardIcon} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.noBookingCard}>
            <View style={styles.noBookingIcon}>
              <Icon name="scan" size={25} color={colors.primary} />
            </View>
            <View style={styles.noBookingCopy}>
              <Text style={styles.noBookingTitle}>No Active Booking</Text>
              <Text style={styles.noBookingText}>
                Scan a QR code at any study classroom entrance to find, configure and hold your seat in real-time.
              </Text>
              <TouchableOpacity onPress={onOpenScanner}>
                <Text style={styles.scanLink}>Open Room QR Scanner ›</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Icon name="manager" size={20} color="#765b00" />
            <Text style={styles.statValue}>{campusLoad}%</Text>
            <Text style={styles.statLabel}>CAMPUS LOAD</Text>
          </View>
          <View style={styles.statCard}>
            <Icon name="history" size={20} color={colors.primary} />
            <Text style={styles.statValue}>{waitTime} min</Text>
            <Text style={styles.statLabel}>AVG. SEAT WAIT</Text>
          </View>
        </View>

        <View style={styles.browseHeader}>
          <Text style={styles.sectionTitle}>Browse Classrooms</Text>
          <Text style={styles.sectionAction}>{browseRooms.length} ACTIVE</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.classroomScroller}>
          {browseRooms.map((classroom) => (
            <TouchableOpacity
              key={classroom.id}
              style={styles.roomCard}
              activeOpacity={0.86}
              onPress={() => onOpenSeatMap(classroom.id)}
            >
              <ImageBackground
                source={roomImages[classroom.image] || roomImages.room302}
                style={styles.roomImage}
                imageStyle={styles.roomImageRadius}
              >
                <View style={styles.hallBadge}>
                  <Text style={styles.hallBadgeText}>{classroom.hall.toUpperCase()}</Text>
                </View>
              </ImageBackground>
              <View style={styles.roomCopy}>
                <Text style={styles.roomTitle} numberOfLines={1}>
                  {classroom.name}
                </Text>
                <View style={styles.roomMetaRow}>
                  <Text style={styles.roomLocation} numberOfLines={1}>
                    {classroom.location.split(',')[0]}
                  </Text>
                  <Text style={[styles.roomAvailability, classroom.availableSeats === 0 && styles.roomFull]}>
                    {classroom.availableSeats === 0 ? 'Full' : `${classroom.availableSeats} Free`}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 146,
    gap: 22
  },
  greetingBlock: {
    marginTop: 2
  },
  greeting: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900'
  },
  greetingSub: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2
  },
  activeCard: {
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.surface,
    shadowColor: '#000',
    shadowOpacity: 0.13,
    shadowRadius: 12,
    elevation: 5,
    overflow: 'hidden'
  },
  activeOrb: {
    position: 'absolute',
    top: -22,
    right: -22,
    width: 126,
    height: 126,
    borderRadius: 63,
    backgroundColor: 'rgba(79,55,138,0.05)'
  },
  activeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16
  },
  kicker: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8
  },
  activeTitle: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '900',
    marginTop: 2
  },
  activeIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16
  },
  greenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ecfdf5',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981'
  },
  greenPillText: {
    color: '#047857',
    fontSize: 11,
    fontWeight: '800'
  },
  timePill: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6
  },
  timePillText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800'
  },
  manageButton: {
    height: 43,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8
  },
  manageText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '900'
  },
  forwardIcon: {
    transform: [{ rotate: '180deg' }]
  },
  noBookingCard: {
    backgroundColor: 'rgba(225,212,253,0.42)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.4)',
    padding: 20,
    flexDirection: 'row',
    gap: 14
  },
  noBookingIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center'
  },
  noBookingCopy: {
    flex: 1
  },
  noBookingTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900'
  },
  noBookingText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '600',
    marginTop: 4
  },
  scanLink: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '900',
    marginTop: 12
  },
  statsRow: {
    flexDirection: 'row',
    gap: 14
  },
  statCard: {
    flex: 1,
    minHeight: 112,
    borderRadius: 18,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.28)',
    padding: 16,
    justifyContent: 'center',
    alignItems: 'flex-start'
  },
  statValue: {
    color: colors.text,
    fontSize: 19,
    fontWeight: '900',
    marginTop: 8
  },
  statLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900',
    marginTop: 2
  },
  browseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: -4
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900'
  },
  sectionAction: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.8
  },
  classroomScroller: {
    gap: 14,
    paddingBottom: 8
  },
  roomCard: {
    width: 190,
    borderRadius: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.28)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 7,
    elevation: 3
  },
  roomImage: {
    height: 96
  },
  roomImageRadius: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18
  },
  hallBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.62)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3
  },
  hallBadgeText: {
    color: colors.surface,
    fontSize: 9,
    fontWeight: '900'
  },
  roomCopy: {
    padding: 12,
    gap: 6
  },
  roomTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900'
  },
  roomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8
  },
  roomLocation: {
    flex: 1,
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700'
  },
  roomAvailability: {
    color: '#059669',
    fontSize: 10,
    fontWeight: '900'
  },
  roomFull: {
    color: colors.danger
  }
});
