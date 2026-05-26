import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { colors } from '../theme';
import { User } from '../types';

interface Props {
  user: User;
  onOpenDrawer: () => void;
}

export const SettingsScreen = ({ user, onOpenDrawer }: Props) => (
  <SafeAreaView style={styles.screen} edges={['top']}>
    <View style={styles.header}>
      <TouchableOpacity style={styles.headerButton} onPress={onOpenDrawer}>
        <Icon name="menu" size={24} color={colors.primary} />
      </TouchableOpacity>
      <View style={styles.headerCopy}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Offline local database mode</Text>
      </View>
    </View>

    <View style={styles.content}>
      <View style={styles.card}>
        <Icon name="settings" size={30} color={colors.primary} />
        <Text style={styles.cardTitle}>Classroom Finder works offline</Text>
        <Text style={styles.cardText}>
          This build stores users, rooms, seats, sessions, history, and preferences in local SQLite on this Android device.
        </Text>
      </View>
      <View style={styles.metaCard}>
        <Text style={styles.metaLabel}>Signed in as</Text>
        <Text style={styles.metaValue}>{user.fullName}</Text>
        <Text style={styles.metaLabel}>Role</Text>
        <Text style={styles.metaValue}>{user.role === 'manager' ? 'Manager' : 'Student'}</Text>
      </View>
    </View>
  </SafeAreaView>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background
  },
  header: {
    minHeight: 66,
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
  headerCopy: {
    flex: 1
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800'
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 146,
    gap: 14
  },
  card: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    padding: 22,
    gap: 12
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900'
  },
  cardText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700'
  },
  metaCard: {
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    padding: 18,
    gap: 6
  },
  metaLabel: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8
  },
  metaValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    marginBottom: 8
  }
});
