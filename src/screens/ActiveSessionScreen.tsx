import React, { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { colors } from '../theme';
import { ActiveSession } from '../types';

interface Props {
  session: ActiveSession | null;
  onBack: () => void;
  onRelease: () => Promise<void>;
  onTick: (seconds: number) => void;
}

export const ActiveSessionScreen = ({ session, onBack, onRelease, onTick }: Props) => {
  const [seconds, setSeconds] = useState(session?.remainingSeconds ?? 0);
  const [releasing, setReleasing] = useState(false);
  const expiryHandledRef = useRef(false);

  useEffect(() => {
    setSeconds(session?.remainingSeconds ?? 0);
  }, [session?.id, session?.remainingSeconds]);

  useEffect(() => {
    if (!session) {
      return undefined;
    }

    expiryHandledRef.current = false;

    const timer = setInterval(() => {
      setSeconds((current) => {
        const next = Math.max(0, current - 1);
        onTick(next);
        if (next === 0 && !expiryHandledRef.current) {
          expiryHandledRef.current = true;
          void release(true);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session?.id]);

  const release = async (expired = false) => {
    setReleasing(true);
    try {
      await onRelease();
      Alert.alert(expired ? 'Seat time expired' : 'Seat released', 'Your seat is now available for other students.');
    } finally {
      setReleasing(false);
    }
  };

  if (!session) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <View style={styles.iconBubble}>
          <Icon name="seat" size={28} color={colors.primary} />
        </View>
        <Text style={styles.title}>No Active Session</Text>
        <TouchableOpacity style={styles.primaryButton} onPress={onBack}>
          <Text style={styles.primaryButtonText}>Back to Dashboard</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const percentLeft = Math.max(0, Math.min(100, (seconds / session.totalSeconds) * 100));
  const startedAt = new Date(session.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const endsAt = new Date(session.endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.content}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={onBack}>
            <Icon name="back" size={31} color={colors.primary} />
          </TouchableOpacity>
          <View style={styles.headerCopy}>
            <Text style={styles.title}>Study Session Active</Text>
            <Text style={styles.subtitle}>
              {session.roomName}, {session.hall} • Seat {session.seatCode}
            </Text>
          </View>
        </View>

        <View style={styles.timerCard}>
          <Text style={styles.kicker}>TIME REMAINING</Text>
          <Text style={styles.timerText}>
            {String(minutes).padStart(2, '0')}:{String(remainingSeconds).padStart(2, '0')}
          </Text>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${percentLeft}%` }]} />
          </View>
          <View style={styles.timeRow}>
            <Text style={styles.timeMeta}>Start {startedAt}</Text>
            <Text style={styles.timeMeta}>Ends {endsAt}</Text>
          </View>
        </View>

        <View style={styles.detailCard}>
          <Text style={styles.detailLabel}>CURRENT ACTIVE SESSION</Text>
          <Text style={styles.detailTitle}>
            {session.roomName}, {session.hall}
          </Text>
          <View style={styles.pillRow}>
            <View style={styles.greenPill}>
              <Text style={styles.greenPillText}>Active Seat: {session.seatCode}</Text>
            </View>
            <View style={styles.timePill}>
              <Text style={styles.timePillText}>{Math.max(1, Math.ceil(seconds / 60))}m left</Text>
            </View>
          </View>
          <Text style={styles.detailText}>{session.location}</Text>
        </View>

        <TouchableOpacity
          style={[styles.releaseButton, releasing && styles.disabledButton]}
          disabled={releasing}
          onPress={() => {
            Alert.alert('Release seat?', 'Your selected seat will become available immediately.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Release', style: 'destructive', onPress: () => void release(false) }
            ]);
          }}
        >
          <Text style={styles.releaseButtonText}>{releasing ? 'Releasing...' : 'Release Seat'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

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
  iconBubble: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  content: {
    flex: 1,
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
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '800',
    marginTop: 2
  },
  timerCard: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    padding: 22,
    gap: 15
  },
  kicker: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
    textAlign: 'center'
  },
  timerText: {
    color: colors.primary,
    fontSize: 56,
    lineHeight: 64,
    fontWeight: '900',
    textAlign: 'center'
  },
  track: {
    height: 12,
    borderRadius: 999,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden'
  },
  fill: {
    height: 12,
    borderRadius: 999,
    backgroundColor: colors.primary
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  timeMeta: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900'
  },
  detailCard: {
    borderRadius: 24,
    backgroundColor: 'rgba(225,212,253,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.45)',
    padding: 20,
    gap: 10
  },
  detailLabel: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8
  },
  detailTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900'
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  greenPill: {
    borderRadius: 999,
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 11,
    paddingVertical: 6
  },
  greenPillText: {
    color: '#047857',
    fontSize: 11,
    fontWeight: '900'
  },
  timePill: {
    borderRadius: 999,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 11,
    paddingVertical: 6
  },
  timePillText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900'
  },
  detailText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '800'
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
  releaseButton: {
    height: 52,
    borderRadius: 999,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center'
  },
  releaseButtonText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '900'
  },
  disabledButton: {
    opacity: 0.55
  }
});
