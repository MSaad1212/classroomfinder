import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { SafeAreaView } from 'react-native-safe-area-context';

import { roomImages } from '../assets';
import { Icon } from '../components/Icon';
import { classroomService } from '../services/classroomService';
import { authService } from '../services/authService';
import { colors } from '../theme';
import { Classroom } from '../types';

interface Props {
  classrooms: Classroom[];
  onClose: () => void;
  onClassroomConfirmed: (classroom: Classroom) => void;
}

export const ScannerScreen = ({ classrooms, onClose, onClassroomConfirmed }: Props) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [detectedRoom, setDetectedRoom] = useState<Classroom | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lockRef = useRef(false);

  const simulationRooms = useMemo(() => {
    const preferred = ['302', 'math', 'pods', '402'];
    return preferred.map((id) => classrooms.find((room) => room.id === id)).filter(Boolean) as Classroom[];
  }, [classrooms]);

  const resolveRoom = async (payload: string) => {
    if (lockRef.current) {
      return;
    }

    lockRef.current = true;
    setBusy(true);
    setError('');

    try {
      const classroom = await classroomService.findByQr(payload);
      if (!classroom) {
        throw new Error('This QR code does not match a classroom in the local database.');
      }
      setDetectedRoom(classroom);
    } catch (scanError) {
      const message = authService.getFriendlyError(scanError);
      setError(message);
      Alert.alert('Invalid QR', message);
      setTimeout(() => {
        lockRef.current = false;
      }, 900);
    } finally {
      setBusy(false);
    }
  };

  const pickSimulationRoom = (classroom: Classroom) => {
    lockRef.current = true;
    setError('');
    setDetectedRoom(classroom);
  };

  const canUseCamera = permission?.granted;

  return (
    <View style={styles.screen}>
      {canUseCamera ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={detectedRoom || busy ? undefined : ({ data }) => void resolveRoom(data)}
        />
      ) : (
        <ImageBackground source={roomImages.scanner} style={StyleSheet.absoluteFill} />
      )}
      <View style={styles.darkLayer} />

      <SafeAreaView style={styles.overlay}>
        <View style={styles.topRow}>
          <TouchableOpacity style={styles.backButton} activeOpacity={0.85} onPress={onClose}>
            <Icon name="back" size={33} color={colors.surface} />
          </TouchableOpacity>
          <View style={styles.topPill}>
            <Text style={styles.topPillText}>DIGITAL QR SCANNER MAP</Text>
          </View>
          <View style={styles.backButton} />
        </View>

        <View style={styles.instructionPill}>
          <Text style={styles.instructionText}>Align Room QR code inside the targeting lines</Text>
        </View>

        <View style={styles.scanCenter}>
          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.cornerTopLeft]} />
            <View style={[styles.corner, styles.cornerTopRight]} />
            <View style={[styles.corner, styles.cornerBottomLeft]} />
            <View style={[styles.corner, styles.cornerBottomRight]} />
            <View style={styles.scanLine} />
            {busy ? <ActivityIndicator color={colors.primarySoft} size="large" /> : null}
          </View>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <View style={styles.simulationPanel}>
          <Text style={styles.simulationTitle}>SIMULATE SCANNING TARGET CLASSROOM:</Text>
          <View style={styles.chipRow}>
            {simulationRooms.map((classroom) => (
              <TouchableOpacity
                key={classroom.id}
                activeOpacity={0.85}
                style={[styles.chip, detectedRoom?.id === classroom.id && styles.activeChip]}
                onPress={() => pickSimulationRoom(classroom)}
              >
                <Text style={[styles.chipText, detectedRoom?.id === classroom.id && styles.activeChipText]}>
                  {classroom.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {!permission ? (
            <Text style={styles.permissionText}>Checking camera permission...</Text>
          ) : !permission.granted ? (
            <TouchableOpacity style={styles.permissionButton} activeOpacity={0.85} onPress={requestPermission}>
              <Text style={styles.permissionButtonText}>Allow Camera Access</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {detectedRoom ? (
          <View style={styles.successCard}>
            <Text style={styles.successKicker}>ROOM SCANNED SUCCESSFULLY</Text>
            <View style={styles.successTop}>
              <View style={styles.successIcon}>
                <Icon name="room" size={22} color={colors.primary} />
              </View>
              <View style={styles.successCopy}>
                <Text style={styles.successTitle}>{detectedRoom.name}</Text>
                <Text style={styles.successSubtitle}>{detectedRoom.location}</Text>
              </View>
              <View style={[styles.statusBadge, detectedRoom.availableSeats === 0 && styles.fullBadge]}>
                <Text style={[styles.statusText, detectedRoom.availableSeats === 0 && styles.fullBadgeText]}>
                  {detectedRoom.availableSeats === 0 ? 'Full' : 'Available'}
                </Text>
              </View>
            </View>
            <Text style={styles.updatedText}>Updated 2m ago</Text>
            <TouchableOpacity
              style={styles.confirmButton}
              activeOpacity={0.88}
              onPress={() => onClassroomConfirmed(detectedRoom)}
            >
              <Text style={styles.confirmText}>Confirm and Open Seat Map</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </SafeAreaView>
    </View>
  );
};

const cornerSize = 54;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#06030c'
  },
  darkLayer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(7,4,18,0.62)'
  },
  overlay: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 20
  },
  topRow: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  topPill: {
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 9,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)'
  },
  topPillText: {
    color: colors.surface,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1
  },
  instructionPill: {
    alignSelf: 'center',
    marginTop: 22,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 18,
    paddingVertical: 9
  },
  instructionText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center'
  },
  scanCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14
  },
  scanFrame: {
    width: 260,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center'
  },
  corner: {
    position: 'absolute',
    width: cornerSize,
    height: cornerSize,
    borderColor: colors.primarySoft
  },
  cornerTopLeft: {
    left: 0,
    top: 0,
    borderTopWidth: 5,
    borderLeftWidth: 5,
    borderTopLeftRadius: 22
  },
  cornerTopRight: {
    right: 0,
    top: 0,
    borderTopWidth: 5,
    borderRightWidth: 5,
    borderTopRightRadius: 22
  },
  cornerBottomLeft: {
    left: 0,
    bottom: 0,
    borderBottomWidth: 5,
    borderLeftWidth: 5,
    borderBottomLeftRadius: 22
  },
  cornerBottomRight: {
    right: 0,
    bottom: 0,
    borderBottomWidth: 5,
    borderRightWidth: 5,
    borderBottomRightRadius: 22
  },
  scanLine: {
    width: 180,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.primarySoft,
    opacity: 0.8
  },
  errorText: {
    color: '#fecaca',
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center'
  },
  simulationPanel: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 16
  },
  simulationTitle: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8
  },
  chip: {
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 14,
    paddingVertical: 9
  },
  activeChip: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primarySoft
  },
  chipText: {
    color: colors.surface,
    fontSize: 11,
    fontWeight: '900'
  },
  activeChipText: {
    color: colors.primary
  },
  permissionText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '800'
  },
  permissionButton: {
    height: 38,
    borderRadius: 999,
    paddingHorizontal: 18,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  permissionButtonText: {
    color: colors.primary,
    fontWeight: '900',
    fontSize: 12
  },
  successCard: {
    borderRadius: 28,
    backgroundColor: colors.surface,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 12,
    gap: 12
  },
  successKicker: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1
  },
  successTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  successIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center'
  },
  successCopy: {
    flex: 1
  },
  successTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900'
  },
  successSubtitle: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2
  },
  statusBadge: {
    borderRadius: 999,
    backgroundColor: colors.successSoft,
    paddingHorizontal: 10,
    paddingVertical: 5
  },
  fullBadge: {
    backgroundColor: colors.dangerSoft
  },
  statusText: {
    color: colors.success,
    fontSize: 10,
    fontWeight: '900'
  },
  fullBadgeText: {
    color: colors.danger
  },
  updatedText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800'
  },
  confirmButton: {
    height: 48,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center'
  },
  confirmText: {
    color: colors.surface,
    fontWeight: '900',
    fontSize: 13
  }
});
