import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppShell, MainScreen } from './components/AppShell';
import { ActiveSessionScreen } from './screens/ActiveSessionScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { LoginScreen } from './screens/LoginScreen';
import { ManageRoomsScreen } from './screens/ManageRoomsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { RoleSelectionScreen } from './screens/RoleSelectionScreen';
import { ScannerScreen } from './screens/ScannerScreen';
import { SeatMapScreen } from './screens/SeatMapScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SignupScreen } from './screens/SignupScreen';
import { StudentHomeScreen } from './screens/StudentHomeScreen';
import { authService } from './services/authService';
import { classroomService } from './services/classroomService';
import { historyService } from './services/historyService';
import { seatService } from './services/seatService';
import { colors } from './theme';
import { ActiveSession, AuthResponse, Classroom, HistoryEntry, Preferences, Role, SeatStatus, User } from './types';

type AuthStep = 'role' | 'login' | 'signup';

const isManagerRole = (role: Role) => role === 'manager' || role === 'admin';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [selectedClassroomId, setSelectedClassroomId] = useState('');
  const [activeScreen, setActiveScreen] = useState<MainScreen>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [booting, setBooting] = useState(true);
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>('student');
  const [authStep, setAuthStep] = useState<AuthStep>('role');

  const classroomById = useMemo(() => new Map(classrooms.map((item) => [item.id, item])), [classrooms]);
  const selectedClassroom = selectedClassroomId ? classroomById.get(selectedClassroomId) : undefined;

  const upsertClassroom = useCallback((classroom: Classroom) => {
    setClassrooms((current) => {
      const exists = current.some((item) => item.id === classroom.id);
      if (!exists) {
        return [...current, classroom];
      }
      return current.map((item) => (item.id === classroom.id ? classroom : item));
    });
  }, []);

  const loadAppData = useCallback(
    async (targetUser: User) => {
      setLoading(true);
      try {
        const [roomRows, currentSession, historyRows, prefs] = await Promise.all([
          classroomService.list(),
          seatService.getActiveSession(targetUser.id),
          historyService.list(targetUser.id),
          authService.getPreferences(targetUser.id)
        ]);

        setClassrooms(roomRows);
        setActiveSession(currentSession);
        setHistory(historyRows);
        setPreferences(prefs);
        setSelectedClassroomId((current) => current || currentSession?.classroomId || roomRows[0]?.id || '');
      } catch (error) {
        Alert.alert('Local database issue', authService.getFriendlyError(error));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const boot = async () => {
      try {
        const snapshot = await authService.restoreSession();
        if (snapshot) {
          setUser(snapshot.user);
          setSelectedRole(snapshot.user.role);
          setActiveSession(snapshot.activeSession);
          await loadAppData(snapshot.user);
        }
      } catch (error) {
        Alert.alert('Startup failed', authService.getFriendlyError(error));
      } finally {
        setBooting(false);
      }
    };

    void boot();
  }, [loadAppData]);

  const applyAuth = async (auth: AuthResponse) => {
    setUser(auth.user);
    setSelectedRole(auth.user.role);
    setActiveSession(auth.activeSession);
    setActiveScreen('dashboard');
    await loadAppData(auth.user);
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setPreferences(null);
    setClassrooms([]);
    setHistory([]);
    setActiveSession(null);
    setSelectedClassroomId('');
    setActiveScreen('dashboard');
    setAuthStep('role');
  };

  const navigate = (screen: MainScreen) => {
    if (!user) {
      return;
    }

    if (screen === 'manageRooms' && !isManagerRole(user.role)) {
      Alert.alert('Manager access only', 'Switch to Manager in Profile to manage classrooms.');
      return;
    }

    if (screen === 'seatMap' && !selectedClassroomId) {
      const fallbackId = activeSession?.classroomId || classrooms[0]?.id;
      if (!fallbackId) {
        Alert.alert('No classrooms', 'No classrooms are configured in the local database yet.');
        return;
      }
      setSelectedClassroomId(fallbackId);
    }

    setDrawerOpen(false);
    setActiveScreen(screen);
  };

  const openSeatMap = (classroomId: string) => {
    setSelectedClassroomId(classroomId);
    setActiveScreen('seatMap');
  };

  const refreshClassrooms = async () => {
    if (!user) {
      return;
    }
    await loadAppData(user);
  };

  const refreshClassroom = async (classroomId: string) => {
    const classroom = await classroomService.getById(classroomId);
    if (classroom) {
      upsertClassroom(classroom);
    }
  };

  const handleBookSeat = async (classroomId: string, seatCode: string) => {
    if (!user || isManagerRole(user.role)) {
      throw new Error('Only student access can book seats.');
    }

    const { session, classroom } = await seatService.selectSeat(user.id, classroomId, seatCode);
    setActiveSession(session);
    upsertClassroom(classroom);
    Alert.alert('Seat selected', `Seat ${session.seatCode} is now occupied for your study session.`);
    setActiveScreen('activeSession');
  };

  const handleReleaseActiveSeat = async () => {
    if (!user) {
      return;
    }

    const releasedClassroom = await seatService.releaseActiveSeat(user.id);
    if (releasedClassroom) {
      upsertClassroom(releasedClassroom);
    }
    setActiveSession(null);
    setHistory(await historyService.list(user.id));
    setActiveScreen('dashboard');
  };

  const handleAdminSeatStatusChange = async (classroomId: string, seatCode: string, status: SeatStatus) => {
    const classroom = await classroomService.updateSeatStatus(classroomId, seatCode, status);
    upsertClassroom(classroom);
    if (activeSession?.classroomId === classroomId && activeSession.seatCode === seatCode && status === 'available') {
      setActiveSession(null);
    }
    Alert.alert('Seat updated', `Seat ${seatCode} is now ${status}.`);
  };

  const handleResetClassroom = async (classroomId: string) => {
    const classroom = await classroomService.resetSeats(classroomId);
    upsertClassroom(classroom);
    if (activeSession?.classroomId === classroomId) {
      setActiveSession(null);
    }
    Alert.alert('Classroom reset', `${classroom.name} seats are now available.`);
  };

  const handleClearHistory = async () => {
    if (!user) {
      return;
    }
    await historyService.clear(user.id);
    setHistory([]);
  };

  const handleRoleChange = async (role: Role) => {
    if (!user) {
      return;
    }
    const updatedUser = await authService.updateRole(user.id, role);
    const prefs = await authService.getPreferences(user.id);
    setUser(updatedUser);
    setPreferences(prefs);
    setSelectedRole(updatedUser.role);
    if (!isManagerRole(updatedUser.role) && activeScreen === 'manageRooms') {
      setActiveScreen('dashboard');
    }
  };

  const handleToggleTheme = async (enabled: boolean) => {
    if (!user) {
      return;
    }
    const prefs = await authService.setDarkTheme(user.id, enabled);
    setPreferences(prefs);
  };

  const handleAddClassroom = async (payload: {
    name: string;
    hall: string;
    building: string;
    floor: string;
    qrCode: string;
  }) => {
    try {
      const classroom = await classroomService.addClassroom(payload);
      upsertClassroom(classroom);
      setSelectedClassroomId(classroom.id);
      Alert.alert('Classroom added', `${classroom.name} is ready in local SQLite.`);
    } catch (error) {
      Alert.alert('Create failed', authService.getFriendlyError(error));
    }
  };

  const handleUpdateClassroom = async (
    classroomId: string,
    payload: { name: string; hall: string; building: string; floor: string; qrCode: string }
  ) => {
    try {
      const classroom = await classroomService.updateClassroom(classroomId, payload);
      upsertClassroom(classroom);
      Alert.alert('Classroom updated', `${classroom.name} was saved locally.`);
    } catch (error) {
      Alert.alert('Update failed', authService.getFriendlyError(error));
    }
  };

  const handleDeleteClassroom = async (classroomId: string) => {
    try {
      await classroomService.deleteClassroom(classroomId);
      setClassrooms((current) => current.filter((classroom) => classroom.id !== classroomId));
      setSelectedClassroomId((current) => (current === classroomId ? classrooms.find((room) => room.id !== classroomId)?.id || '' : current));
      Alert.alert('Classroom deleted', 'The room and its seats were removed from local SQLite.');
    } catch (error) {
      Alert.alert('Delete failed', authService.getFriendlyError(error));
    }
  };

  const handleAddSeat = async (classroomId: string, seatCode: string) => {
    try {
      await classroomService.addSeat(classroomId, seatCode);
      await refreshClassroom(classroomId);
      Alert.alert('Seat added', `Seat ${seatCode} was added.`);
    } catch (error) {
      Alert.alert('Seat update failed', authService.getFriendlyError(error));
    }
  };

  const handleDeleteSeat = async (classroomId: string, seatCode: string) => {
    try {
      await classroomService.deleteSeat(classroomId, seatCode);
      await refreshClassroom(classroomId);
      Alert.alert('Seat deleted', `Seat ${seatCode} was removed.`);
    } catch (error) {
      Alert.alert('Seat update failed', authService.getFriendlyError(error));
    }
  };

  const activeTab: MainScreen =
    activeScreen === 'history' || activeScreen === 'profile' || activeScreen === 'scanner' ? activeScreen : 'dashboard';

  if (booting) {
    return (
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.bootScreen}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.bootText}>Preparing local classroom database...</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  if (!user) {
    return (
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        {authStep === 'role' ? (
          <RoleSelectionScreen
            selectedRole={selectedRole}
            onSelectRole={setSelectedRole}
            onContinue={() => setAuthStep('login')}
          />
        ) : authStep === 'login' ? (
          <LoginScreen
            role={selectedRole}
            onGoBack={() => setAuthStep('role')}
            onGoToSignup={() => setAuthStep('signup')}
            onLoginSuccess={(auth) => void applyAuth(auth)}
          />
        ) : (
          <SignupScreen
            role={selectedRole}
            onGoBack={() => setAuthStep('login')}
            onSignupSuccess={(auth) => void applyAuth(auth)}
          />
        )}
      </SafeAreaProvider>
    );
  }

  if (activeScreen === 'scanner') {
    return (
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor="#06030c" />
        <ScannerScreen
          classrooms={classrooms}
          onClose={() => setActiveScreen('dashboard')}
          onClassroomConfirmed={(classroom) => {
            upsertClassroom(classroom);
            openSeatMap(classroom.id);
          }}
        />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <AppShell
        activeTab={activeTab}
        drawerOpen={drawerOpen}
        user={user}
        onNavigate={navigate}
        onOpenDrawer={() => setDrawerOpen(true)}
        onCloseDrawer={() => setDrawerOpen(false)}
        onLogout={() => void logout()}
      >
        {activeScreen === 'dashboard' ? (
          <StudentHomeScreen
            user={user}
            classrooms={classrooms}
            activeSession={activeSession}
            loading={loading}
            onRefresh={refreshClassrooms}
            onOpenDrawer={() => setDrawerOpen(true)}
            onOpenScanner={() => navigate('scanner')}
            onOpenSeatMap={openSeatMap}
            onManageSession={() => setActiveScreen(activeSession ? 'activeSession' : 'scanner')}
          />
        ) : activeScreen === 'seatMap' ? (
          <SeatMapScreen
            user={user}
            classroom={selectedClassroom}
            activeSession={activeSession}
            mode={user.role}
            onClose={() => setActiveScreen('dashboard')}
            onBookSeat={handleBookSeat}
            onReleaseActiveSeat={handleReleaseActiveSeat}
            onAdminSeatStatusChange={handleAdminSeatStatusChange}
            onResetClassroom={handleResetClassroom}
            onRefreshClassroom={refreshClassroom}
          />
        ) : activeScreen === 'activeSession' ? (
          <ActiveSessionScreen
            session={activeSession}
            onBack={() => setActiveScreen('dashboard')}
            onRelease={handleReleaseActiveSeat}
            onTick={(seconds) => {
              setActiveSession((current) => (current ? { ...current, remainingSeconds: seconds } : null));
            }}
          />
        ) : activeScreen === 'history' ? (
          <HistoryScreen history={history} onClear={handleClearHistory} onOpenDrawer={() => setDrawerOpen(true)} />
        ) : activeScreen === 'profile' ? (
          <ProfileScreen
            user={user}
            preferences={preferences}
            onOpenDrawer={() => setDrawerOpen(true)}
            onLogout={() => void logout()}
            onRoleChange={handleRoleChange}
            onToggleTheme={handleToggleTheme}
            onManageRooms={() => navigate('manageRooms')}
          />
        ) : activeScreen === 'manageRooms' ? (
          <ManageRoomsScreen
            classrooms={classrooms}
            onOpenDrawer={() => setDrawerOpen(true)}
            onOpenSeatMap={openSeatMap}
            onAddClassroom={handleAddClassroom}
            onUpdateClassroom={handleUpdateClassroom}
            onDeleteClassroom={handleDeleteClassroom}
            onAddSeat={handleAddSeat}
            onDeleteSeat={handleDeleteSeat}
            onResetRoom={handleResetClassroom}
          />
        ) : (
          <SettingsScreen user={user} onOpenDrawer={() => setDrawerOpen(true)} />
        )}
      </AppShell>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  bootScreen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24
  },
  bootText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center'
  }
});
