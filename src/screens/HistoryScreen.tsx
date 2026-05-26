import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { colors } from '../theme';
import { HistoryEntry } from '../types';

interface Props {
  history: HistoryEntry[];
  onClear: () => Promise<void>;
  onOpenDrawer: () => void;
}

export const HistoryScreen = ({ history, onClear, onOpenDrawer }: Props) => (
  <SafeAreaView style={styles.screen} edges={['top']}>
    <View style={styles.header}>
      <TouchableOpacity style={styles.headerIcon} activeOpacity={0.85} onPress={onOpenDrawer}>
        <Icon name="history" size={24} color={colors.primary} />
      </TouchableOpacity>
      <View style={styles.headerCopy}>
        <Text style={styles.title}>Seating Log & History</Text>
      </View>
      {history.length > 0 ? (
        <TouchableOpacity
          style={styles.clearButton}
          activeOpacity={0.85}
          onPress={() => {
            Alert.alert('Clear history?', 'This removes the local booking log from this device.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Clear', style: 'destructive', onPress: () => void onClear() }
            ]);
          }}
        >
          <Text style={styles.clearText}>Clear</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.clearButton} />
      )}
    </View>

    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionLabel}>BOOKED SESSION LOG</Text>

      {history.length === 0 ? (
        <View style={styles.emptyCard}>
          <View style={styles.emptyIcon}>
            <Icon name="history" size={30} color={colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>No seating history</Text>
          <Text style={styles.emptyText}>Completed sessions will appear here after you release a seat.</Text>
        </View>
      ) : (
        history.map((entry) => <HistoryCard key={entry.id} entry={entry} />)
      )}
    </ScrollView>
  </SafeAreaView>
);

const HistoryCard = ({ entry }: { entry: HistoryEntry }) => (
  <View style={styles.card}>
    <View style={styles.cardTop}>
      <View style={styles.roomIcon}>
        <Icon name="seat" size={20} color={colors.primary} />
      </View>
      <View style={styles.roomCopy}>
        <Text style={styles.roomName}>{entry.classroomName}</Text>
        <Text style={styles.hallName}>{entry.hall}</Text>
      </View>
      <View style={styles.statusBadge}>
        <Text style={styles.statusText}>{entry.status.toUpperCase()}</Text>
      </View>
    </View>

    <View style={styles.metaGrid}>
      <View style={styles.metaBlock}>
        <Text style={styles.metaLabel}>Seat ID</Text>
        <Text style={styles.metaValue}>{entry.seatCode}</Text>
      </View>
      <View style={styles.metaBlock}>
        <Text style={styles.metaLabel}>Date</Text>
        <Text style={styles.metaValue}>{entry.dateLabel}</Text>
      </View>
      <View style={styles.metaBlock}>
        <Text style={styles.metaLabel}>Duration</Text>
        <Text style={styles.metaValue}>{entry.duration}</Text>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  header: {
    height: 66,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.background
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  headerCopy: {
    flex: 1
  },
  title: {
    color: colors.text,
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '900'
  },
  clearButton: {
    width: 58,
    minHeight: 40,
    alignItems: 'flex-end',
    justifyContent: 'center'
  },
  clearText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '900'
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 146,
    gap: 14
  },
  sectionLabel: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1
  },
  card: {
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    padding: 16,
    gap: 16,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  roomIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  roomCopy: {
    flex: 1
  },
  roomName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900'
  },
  hallName: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2
  },
  statusBadge: {
    borderRadius: 999,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  statusText: {
    color: colors.success,
    fontSize: 9,
    fontWeight: '900'
  },
  metaGrid: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(203,196,210,0.35)',
    paddingTop: 14,
    gap: 12
  },
  metaBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16
  },
  metaLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase'
  },
  metaValue: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: '900',
    textAlign: 'right'
  },
  emptyCard: {
    minHeight: 260,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 26,
    gap: 12
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900'
  },
  emptyText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '700',
    textAlign: 'center'
  }
});
