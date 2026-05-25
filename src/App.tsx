import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, Alert, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppButton } from './components/AppButton';
import { api } from './services/api';
import { ActiveSessionScreen } from './screens/ActiveSessionScreen';
import { AdminHomeScreen } from './screens/AdminHomeScreen';
import { LoginScreen } from './screens/LoginScreen';
import { RoleSelectionScreen } from './screens/RoleSelectionScreen';
import { ScannerScreen } from './screens/ScannerScreen';
import { SeatMapScreen } from './screens/SeatMapScreen';
import { StudentHomeScreen } from './screens/StudentHomeScreen';
import { SignupScreen } from './screens/SignupScreen';
import { colors, spacing } from './theme';
import { ActiveSession, AuthResponse, Classroom, RootStackParamList, SeatStatus, User } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [loadingClassrooms, setLoadingClassrooms] = useState(false);
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState('');

  const upsertClassroom = useCallback((classroom: Classroom) => {
    setClassrooms((current) => {
      const exists = current.some((item) => item.id === classroom.id);
      if (!exists) {
        return [...current, classroom];
      }
      return current.map((item) => (item.id === classroom.id ? classroom : item));
    });
  }, []);

  const refreshClassrooms = useCallback(async () => {
    if (!user) {
      return;
    }

    setLoadingClassrooms(true);
    setBootError('');
    try {
      const data = await api.classrooms.list();
      setClassrooms(data);
    } catch (error) {
      const message = api.helpers.getFriendlyError(error);
      setBootError(message);
      Alert.alert('Sync failure', message);
    } finally {
      setLoadingClassrooms(false);
    }
  }, [user]);

  const refreshClassroom = useCallback(
    async (classroomId: string) => {
      try {
        const classroom = await api.classrooms.getSeats(classroomId);
        upsertClassroom(classroom);
      } catch (error) {
        Alert.alert('Sync failure', api.helpers.getFriendlyError(error));
        throw error;
      }
    },
    [upsertClassroom]
  );

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const session = await api.auth.restoreSession();
        if (session) {
          setUser(session.user);
          setActiveSession(session.activeSession);
        }
      } catch (error) {
        setBootError(api.helpers.getFriendlyError(error));
      } finally {
        setBooting(false);
      }
    };

    void restoreSession();
  }, []);

  useEffect(() => {
    if (user) {
      void refreshClassrooms();
    }
  }, [user, refreshClassrooms]);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    let disconnect: (() => void) | undefined;

    void api.realtime.connect(
      (classroom) => {
        upsertClassroom(classroom);
        setActiveSession((current) => {
          if (!current || current.classroomId !== classroom.id) {
            return current;
          }

          const activeSeat = classroom.seats.find((seat) => seat.id === current.seatId);
          return activeSeat?.status === 'occupied' ? current : null;
        });
      },
      (updatedClassrooms) => {
        setClassrooms(updatedClassrooms);
        setActiveSession(null);
      }
    ).then((cleanup) => {
      disconnect = cleanup;
      classrooms.forEach((classroom) => api.realtime.joinClassroom(classroom.id));
    });

    return () => {
      disconnect?.();
    };
  }, [user, upsertClassroom]);

  useEffect(() => {
    classrooms.forEach((classroom) => api.realtime.joinClassroom(classroom.id));
  }, [classrooms]);

  const applyAuth = (auth: AuthResponse) => {
    setUser(auth.user);
    setActiveSession(auth.activeSession);
  };

  const logout = async () => {
    await api.auth.logout();
    setUser(null);
    setActiveSession(null);
    setClassrooms([]);
  };

  const handleBookSeat = async (classroomId: string, seatId: string) => {
    if (!user || user.role !== 'student') {
      throw new Error('Only students can book seats.');
    }

    if (activeSession) {
      throw new Error('Release your active seat before booking another one.');
    }

    const { session, classroom } = await api.seats.select(classroomId, seatId);
    setActiveSession(session);
    upsertClassroom(classroom);
    Alert.alert('Seat booked', `Seat ${seatId} is now occupied for your study session.`);
  };

  const handleReleaseActiveSeat = async () => {
    if (!activeSession) {
      return;
    }

    const releasedClassroom = await api.seats.release(activeSession.classroomId, activeSession.seatId);
    upsertClassroom(releasedClassroom);
    setActiveSession(null);
  };

  const handleAdminSeatStatusChange = async (classroomId: string, seatId: string, status: SeatStatus) => {
    const classroom = await api.admin.updateSeatStatus(classroomId, seatId, status);
    upsertClassroom(classroom);

    if (
      activeSession &&
      activeSession.classroomId === classroomId &&
      activeSession.seatId === seatId &&
      status === 'available'
    ) {
      setActiveSession(null);
    }

    Alert.alert('Seat updated', `Seat ${seatId} is now ${status}.`);
  };

  const handleResetClassroom = async (classroomId: string) => {
    try {
      const classroom = await api.admin.resetClassroom(classroomId);
      upsertClassroom(classroom);

      if (activeSession?.classroomId === classroomId) {
        setActiveSession(null);
      }

      Alert.alert('Classroom reset', `${classroom.name} seats are now available.`);
    } catch (error) {
      Alert.alert('Sync failure', api.helpers.getFriendlyError(error));
    }
  };

  const handleReleaseAllSeats = async () => {
    try {
      const data = await api.admin.releaseAllSeats();
      setClassrooms(data);
      setActiveSession(null);
      Alert.alert('Seats released', 'All classroom seats are now available.');
    } catch (error) {
      Alert.alert('Sync failure', api.helpers.getFriendlyError(error));
    }
  };

  const classroomById = useMemo(() => new Map(classrooms.map((item) => [item.id, item])), [classrooms]);

  if (booting) {
    return (
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.bootScreen}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.bootText}>Loading your classroom session...</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!user ? (
            <>
              <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
              <Stack.Screen name="Login">
                {(props) => <LoginScreen {...props} onLoginSuccess={applyAuth} />}
              </Stack.Screen>
              <Stack.Screen name="Signup">
                {(props) => <SignupScreen {...props} onSignupSuccess={applyAuth} />}
              </Stack.Screen>
            </>
          ) : user.role === 'admin' ? (
            <>
              <Stack.Screen name="AdminHome">
                {(props) => (
                  <AdminHomeScreen
                    {...props}
                    user={user}
                    classrooms={classrooms}
                    loading={loadingClassrooms}
                    onRefresh={refreshClassrooms}
                    onLogout={() => void logout()}
                    onReleaseAllSeats={handleReleaseAllSeats}
                    onResetClassroom={handleResetClassroom}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="SeatMap">
                {(props) => (
                  <SeatMapScreen
                    {...props}
                    user={user}
                    classroom={classroomById.get(props.route.params.classroomId)}
                    activeSession={activeSession}
                    onBookSeat={handleBookSeat}
                    onAdminSeatStatusChange={handleAdminSeatStatusChange}
                    onResetClassroom={handleResetClassroom}
                    onRefreshClassroom={refreshClassroom}
                  />
                )}
              </Stack.Screen>
            </>
          ) : (
            <>
              <Stack.Screen name="StudentHome">
                {(props) => (
                  <StudentHomeScreen
                    {...props}
                    user={user}
                    classrooms={classrooms}
                    activeSession={activeSession}
                    loading={loadingClassrooms}
                    onRefresh={refreshClassrooms}
                    onLogout={() => void logout()}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="Scanner">
                {(props) => <ScannerScreen {...props} onClassroomSynced={upsertClassroom} />}
              </Stack.Screen>
              <Stack.Screen name="SeatMap">
                {(props) => (
                  <SeatMapScreen
                    {...props}
                    user={user}
                    classroom={classroomById.get(props.route.params.classroomId)}
                    activeSession={activeSession}
                    onBookSeat={handleBookSeat}
                    onAdminSeatStatusChange={handleAdminSeatStatusChange}
                    onResetClassroom={handleResetClassroom}
                    onRefreshClassroom={refreshClassroom}
                  />
                )}
              </Stack.Screen>
              <Stack.Screen name="ActiveSession">
                {(props) => (
                  <ActiveSessionScreen
                    {...props}
                    session={activeSession}
                    onRelease={handleReleaseActiveSeat}
                    onTick={(seconds) =>
                      setActiveSession((current) =>
                        current
                          ? {
                              ...current,
                              remainingSeconds: seconds
                            }
                          : null
                      )
                    }
                  />
                )}
              </Stack.Screen>
            </>
          )}
        </Stack.Navigator>
        {bootError && !loadingClassrooms && classrooms.length === 0 ? (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineText}>{bootError}</Text>
            <AppButton title="Retry Sync" variant="secondary" onPress={() => void refreshClassrooms()} />
          </View>
        ) : null}
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  offlineBanner: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm
  },
  offlineText: {
    color: colors.danger,
    fontWeight: '800',
    textAlign: 'center'
  },
  bootScreen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg
  },
  bootText: {
    color: colors.muted,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center'
  }
});
