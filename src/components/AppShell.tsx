import React from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../theme';
import { Role, User } from '../types';
import { Icon, IconName } from './Icon';

export type MainScreen =
  | 'dashboard'
  | 'scanner'
  | 'seatMap'
  | 'activeSession'
  | 'history'
  | 'profile'
  | 'manageRooms'
  | 'settings';

interface AppShellProps {
  activeTab: MainScreen;
  drawerOpen: boolean;
  user: User;
  onNavigate: (screen: MainScreen) => void;
  onOpenDrawer: () => void;
  onCloseDrawer: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const tabItems: Array<{ key: MainScreen; label: string; icon: IconName }> = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { key: 'scanner', label: 'Scan Room', icon: 'scan' },
  { key: 'history', label: 'History', icon: 'history' },
  { key: 'profile', label: 'Profile', icon: 'profile' }
];

const drawerItems: Array<{ key: MainScreen | 'logout'; label: string; icon: IconName; managerOnly?: boolean }> = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { key: 'scanner', label: 'Scan Room', icon: 'scan' },
  { key: 'seatMap', label: 'Seat Map', icon: 'seat' },
  { key: 'history', label: 'History', icon: 'history' },
  { key: 'profile', label: 'Profile', icon: 'profile' },
  { key: 'manageRooms', label: 'Manage Rooms', icon: 'room', managerOnly: true },
  { key: 'settings', label: 'Settings', icon: 'settings' },
  { key: 'logout', label: 'Logout', icon: 'logout' }
];

export const AppShell = ({
  activeTab,
  drawerOpen,
  user,
  onNavigate,
  onOpenDrawer,
  onCloseDrawer,
  onLogout,
  children
}: AppShellProps) => {
  const isManager = user.role === 'manager' || user.role === 'admin';

  return (
    <View style={styles.root}>
      {children}

      <TouchableOpacity style={styles.fab} activeOpacity={0.9} onPress={() => onNavigate('scanner')}>
        <Icon name="scan" size={27} color={colors.surface} />
      </TouchableOpacity>

      <View style={styles.bottomNav}>
        {tabItems.map((item) => {
          const active = activeTab === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.82}
              style={[styles.tab, active && styles.activeTab]}
              onPress={() => onNavigate(item.key)}
            >
              <Icon name={item.icon} size={18} color={active ? colors.primary : colors.muted} />
              <Text style={[styles.tabText, active && styles.activeTabText]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Modal transparent visible={drawerOpen} animationType="fade" onRequestClose={onCloseDrawer}>
        <Pressable style={styles.scrim} onPress={onCloseDrawer} />
        <SafeAreaView style={styles.drawer}>
          <View>
            <View style={styles.drawerHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.fullName
                    .split(' ')
                    .map((name) => name[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </Text>
              </View>
              <View style={styles.drawerTitleWrap}>
                <Text style={styles.drawerTitle}>{user.fullName}</Text>
                <Text style={styles.drawerSubtitle}>{isManager ? 'Manager Access' : 'Student Enrolled'}</Text>
              </View>
              <TouchableOpacity onPress={onCloseDrawer} style={styles.closeButton}>
                <Icon name="clear" size={22} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <View style={styles.drawerList}>
              {drawerItems
                .filter((item) => !item.managerOnly || isManager)
                .map((item) => {
                  const active = item.key === activeTab;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[styles.drawerItem, active && styles.drawerItemActive]}
                      onPress={() => {
                        onCloseDrawer();
                        if (item.key === 'logout') {
                          onLogout();
                        } else {
                          onNavigate(item.key);
                        }
                      }}
                    >
                      <Icon name={item.icon} size={19} color={active ? colors.primary : colors.muted} />
                      <Text style={[styles.drawerItemText, active && styles.drawerItemTextActive]}>{item.label}</Text>
                    </TouchableOpacity>
                  );
                })}
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    </View>
  );
};

export const HeaderIconButton = ({
  icon,
  onPress
}: {
  icon: IconName;
  onPress: () => void;
}) => (
  <TouchableOpacity style={styles.headerIconButton} onPress={onPress} activeOpacity={0.8}>
    <Icon name={icon} size={21} color={colors.primary} />
  </TouchableOpacity>
);

export const AppHeader = ({
  title,
  onMenu,
  onBell,
  onSearch
}: {
  title: string;
  onMenu: () => void;
  onBell?: () => void;
  onSearch?: () => void;
}) => (
  <SafeAreaView edges={['top']} style={styles.headerSafe}>
    <View style={styles.header}>
      <View style={styles.headerLeft}>
        <HeaderIconButton icon="menu" onPress={onMenu} />
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
      <View style={styles.headerActions}>
        <HeaderIconButton icon="bell" onPress={onBell || (() => undefined)} />
        <HeaderIconButton icon="search" onPress={onSearch || (() => undefined)} />
      </View>
    </View>
  </SafeAreaView>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background
  },
  bottomNav: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 82,
    backgroundColor: 'rgba(253,247,255,0.96)',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(203,196,210,0.35)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 7,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 18
  },
  tab: {
    minWidth: 74,
    minHeight: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3
  },
  activeTab: {
    backgroundColor: colors.primarySoft
  },
  tabText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800'
  },
  activeTabText: {
    color: colors.primary
  },
  fab: {
    position: 'absolute',
    bottom: 74,
    alignSelf: 'center',
    zIndex: 20,
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 14
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.4)'
  },
  drawer: {
    width: 304,
    maxWidth: '86%',
    height: '100%',
    backgroundColor: colors.surface,
    paddingHorizontal: 18,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 24
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(203,196,210,0.35)'
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarText: {
    color: colors.primary,
    fontWeight: '900'
  },
  drawerTitleWrap: {
    flex: 1
  },
  drawerTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900'
  },
  drawerSubtitle: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center'
  },
  drawerList: {
    paddingVertical: 16,
    gap: 6
  },
  drawerItem: {
    minHeight: 48,
    borderRadius: 15,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  drawerItemActive: {
    backgroundColor: colors.primarySoft
  },
  drawerItemText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '800'
  },
  drawerItemTextActive: {
    color: colors.primary
  },
  headerSafe: {
    backgroundColor: 'rgba(253,247,255,0.96)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(203,196,210,0.28)'
  },
  header: {
    height: 58,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  headerTitle: {
    color: colors.primary,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0
  },
  headerActions: {
    flexDirection: 'row',
    gap: 4
  },
  headerIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
