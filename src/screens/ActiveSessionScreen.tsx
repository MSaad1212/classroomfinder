import React, { useEffect, useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { colors, radii, spacing } from '../theme';
import { ActiveSession, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'ActiveSession'> & {
  session: ActiveSession | null;
  onRelease: () => Promise<void>;
  onTick: (seconds: number) => void;
};

export const ActiveSessionScreen = ({ navigation, session, onRelease, onTick }: Props) => {
  const [seconds, setSeconds] = useState(session?.remainingSeconds ?? 0);
  const [releasing, setReleasing] = useState(false);

  useEffect(() => {
    setSeconds(session?.remainingSeconds ?? 0);
  }, [session?.id, session?.remainingSeconds]);

  useEffect(() => {
    if (!session) {
      return;
    }

    const timer = setInterval(() => {
      setSeconds((current) => {
        if (current <= 1) {
          clearInterval(timer);
          void releaseSeat(true);
          return 0;
        }

        const next = current - 1;
        onTick(next);
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session?.id]);

  const releaseSeat = async (expired = false) => {
    setReleasing(true);
    try {
      await onRelease();
      Alert.alert(expired ? 'Seat time expired' : 'Seat released', 'Your seat is now available for other students.');
      navigation.navigate('StudentHome');
    } finally {
      setReleasing(false);
    }
  };

  if (!session) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <Text style={styles.title}>No Active Session</Text>
        <AppButton title="Back Home" onPress={() => navigation.navigate('StudentHome')} />
      </SafeAreaView>
    );
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  const percentLeft = Math.max(0, Math.min(100, (seconds / session.totalSeconds) * 100));
  const startedAt = new Date(session.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const endsAt = new Date(session.endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Study Session Active</Text>
          <Text style={styles.subtitle}>
            {session.roomName} - Seat {session.seatId}
          </Text>
        </View>

        <View style={styles.timerCard}>
          <Text style={styles.kicker}>Time Remaining</Text>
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

        <View style={styles.detailsCard}>
          <Text style={styles.detailLabel}>Classroom</Text>
          <Text style={styles.detailValue}>{session.location}</Text>
          <View style={styles.divider} />
          <Text style={styles.detailLabel}>Seat Status</Text>
          <Text style={styles.detailValue}>Occupied by your active booking</Text>
        </View>

        <AppButton
          title="Release Seat"
          variant="danger"
          loading={releasing}
          onPress={() => {
            Alert.alert('Release seat?', 'Your selected seat will become available immediately.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Release', style: 'destructive', onPress: () => void releaseSeat(false) }
            ]);
          }}
        />
        <AppButton title="Back Home" variant="ghost" onPress={() => navigation.navigate('StudentHome')} />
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
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md
  },
  content: {
    flex: 1,
    padding: spacing.lg,
    gap: spacing.md
  },
  header: {
    gap: spacing.xs
  },
  title: {
    color: colors.primary,
    fontSize: 28,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '800'
  },
  timerCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md
  },
  kicker: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    textAlign: 'center'
  },
  timerText: {
    color: colors.primary,
    fontSize: 58,
    fontWeight: '900',
    textAlign: 'center'
  },
  track: {
    height: 12,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 999,
    overflow: 'hidden'
  },
  fill: {
    height: 12,
    backgroundColor: colors.primary,
    borderRadius: 999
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
  detailsCard: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.xs
  },
  detailLabel: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase'
  },
  detailValue: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800'
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.sm
  }
});
