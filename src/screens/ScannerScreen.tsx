import React, { useRef, useState } from 'react';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { api } from '../services/api';
import { colors, radii, spacing } from '../theme';
import { Classroom, RootStackParamList } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'Scanner'> & {
  onClassroomSynced: (classroom: Classroom) => void;
};

export const ScannerScreen = ({ navigation, onClassroomSynced }: Props) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [lastError, setLastError] = useState('');
  const lockRef = useRef(false);

  const resolveQr = async (payload: string) => {
    if (lockRef.current) {
      return;
    }

    lockRef.current = true;
    setScanning(true);
    setLastError('');

    try {
      const classroom = await api.qr.resolve(payload);
      onClassroomSynced(classroom);
      navigation.replace('SeatMap', { classroomId: classroom.id, mode: 'student' });
    } catch (error) {
      const message = api.helpers.getFriendlyError(error);
      setLastError(message);
      Alert.alert('Invalid QR', message);
      lockRef.current = false;
    } finally {
      setScanning(false);
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <Text style={styles.title}>Checking Camera Permission</Text>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <Text style={styles.title}>Camera Permission Required</Text>
        <Text style={styles.subtitle}>Allow camera access to scan classroom QR codes.</Text>
        <AppButton title="Allow Camera" onPress={requestPermission} style={styles.permissionButton} />
        <AppButton title="Back" variant="ghost" onPress={() => navigation.goBack()} style={styles.permissionButton} />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.screen}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanning ? undefined : ({ data }) => void resolveQr(data)}
      />

      <SafeAreaView style={styles.overlay}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeButton}>
            <Text style={styles.closeText}>Close</Text>
          </TouchableOpacity>
          <Text style={styles.scannerTitle}>Room QR Scanner</Text>
          <View style={styles.closeButton} />
        </View>

        <View style={styles.frameWrap}>
          <View style={styles.frame} />
          <Text style={styles.frameText}>{scanning ? 'Opening room...' : 'Align the room QR inside the frame'}</Text>
          {lastError ? <Text style={styles.errorText}>{lastError}</Text> : null}
        </View>

        <View style={styles.testPanel}>
          <Text style={styles.testText}>Scanning database classroom QR</Text>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000'
  },
  centerScreen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md
  },
  title: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center'
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    textAlign: 'center'
  },
  permissionButton: {
    alignSelf: 'stretch'
  },
  overlay: {
    flex: 1,
    padding: spacing.lg,
    justifyContent: 'space-between'
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  closeButton: {
    minWidth: 70,
    minHeight: 38,
    borderRadius: radii.md,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  closeText: {
    color: colors.surface,
    fontWeight: '900'
  },
  scannerTitle: {
    color: colors.surface,
    fontWeight: '900',
    fontSize: 15,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999
  },
  frameWrap: {
    alignItems: 'center',
    gap: spacing.md
  },
  frame: {
    width: 250,
    height: 250,
    borderWidth: 3,
    borderColor: colors.primarySoft,
    borderRadius: radii.xl,
    backgroundColor: 'rgba(0,0,0,0.08)'
  },
  frameText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: '900',
    textAlign: 'center'
  },
  errorText: {
    color: colors.dangerSoft,
    fontSize: 12,
    fontWeight: '900',
    textAlign: 'center'
  },
  testPanel: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm
  },
  testText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    textAlign: 'center'
  },
  demoButtons: {},
  demoButton: {},
  demoText: {}
});
