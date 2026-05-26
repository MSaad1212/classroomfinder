import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Field } from '../components/Field';
import { Icon } from '../components/Icon';
import { colors } from '../theme';
import { Classroom } from '../types';

interface ClassroomPayload {
  name: string;
  hall: string;
  building: string;
  floor: string;
  qrCode: string;
}

interface Props {
  classrooms: Classroom[];
  onOpenDrawer: () => void;
  onOpenSeatMap: (classroomId: string) => void;
  onAddClassroom: (payload: ClassroomPayload) => Promise<void>;
  onUpdateClassroom: (classroomId: string, payload: ClassroomPayload) => Promise<void>;
  onDeleteClassroom: (classroomId: string) => Promise<void>;
  onAddSeat: (classroomId: string, seatCode: string) => Promise<void>;
  onDeleteSeat: (classroomId: string, seatCode: string) => Promise<void>;
  onResetRoom: (classroomId: string) => Promise<void>;
}

const emptyPayload = {
  name: '',
  hall: '',
  building: '',
  floor: '',
  qrCode: ''
};

export const ManageRoomsScreen = ({
  classrooms,
  onOpenDrawer,
  onOpenSeatMap,
  onAddClassroom,
  onUpdateClassroom,
  onDeleteClassroom,
  onAddSeat,
  onDeleteSeat,
  onResetRoom
}: Props) => {
  const [selectedId, setSelectedId] = useState(classrooms[0]?.id || '');
  const selectedRoom = useMemo(
    () => classrooms.find((classroom) => classroom.id === selectedId) || classrooms[0],
    [classrooms, selectedId]
  );
  const [newRoom, setNewRoom] = useState<ClassroomPayload>(emptyPayload);
  const [editRoom, setEditRoom] = useState<ClassroomPayload | null>(null);
  const [seatCode, setSeatCode] = useState('');
  const [saving, setSaving] = useState(false);

  const beginEdit = (room: Classroom) => {
    setSelectedId(room.id);
    setEditRoom({
      name: room.name,
      hall: room.hall,
      building: room.building,
      floor: room.floor,
      qrCode: room.qrCode
    });
  };

  const submitNewRoom = async () => {
    if (!newRoom.name.trim() || !newRoom.hall.trim() || !newRoom.building.trim() || !newRoom.floor.trim() || !newRoom.qrCode.trim()) {
      Alert.alert('Missing details', 'Please fill in room name, hall, building, floor, and QR code.');
      return;
    }

    setSaving(true);
    try {
      await onAddClassroom(newRoom);
      setNewRoom(emptyPayload);
    } finally {
      setSaving(false);
    }
  };

  const submitEditRoom = async () => {
    if (!selectedRoom || !editRoom) {
      return;
    }
    setSaving(true);
    try {
      await onUpdateClassroom(selectedRoom.id, editRoom);
      setEditRoom(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={onOpenDrawer}>
          <Icon name="menu" size={24} color={colors.primary} />
        </TouchableOpacity>
        <View style={styles.headerCopy}>
          <Text style={styles.title}>Manage Rooms</Text>
          <Text style={styles.subtitle}>Local classroom, QR and seat controls</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionLabel}>ACTIVE CLASSROOMS</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.roomChips}>
          {classrooms.map((room) => (
            <TouchableOpacity
              key={room.id}
              activeOpacity={0.85}
              style={[styles.roomChip, selectedRoom?.id === room.id && styles.roomChipActive]}
              onPress={() => {
                setSelectedId(room.id);
                setEditRoom(null);
              }}
            >
              <Text style={[styles.roomChipText, selectedRoom?.id === room.id && styles.roomChipTextActive]}>
                {room.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {selectedRoom ? (
          <View style={styles.roomCard}>
            <View style={styles.roomTop}>
              <View style={styles.roomIcon}>
                <Icon name="room" size={22} color={colors.primary} />
              </View>
              <View style={styles.roomCopy}>
                <Text style={styles.roomName}>{selectedRoom.name}</Text>
                <Text style={styles.roomMeta}>
                  {selectedRoom.hall} • {selectedRoom.location}
                </Text>
                <Text style={styles.qrValue}>QR: {selectedRoom.qrCode}</Text>
              </View>
              <TouchableOpacity style={styles.smallButton} onPress={() => onOpenSeatMap(selectedRoom.id)}>
                <Text style={styles.smallButtonText}>Map</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.statRow}>
              <ManagerStat label="Total Seats" value={String(selectedRoom.totalSeats)} />
              <ManagerStat label="Available" value={String(selectedRoom.availableSeats)} />
              <ManagerStat label="Occupied" value={String(selectedRoom.totalSeats - selectedRoom.availableSeats)} />
            </View>

            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => beginEdit(selectedRoom)}>
                <Text style={styles.secondaryButtonText}>Edit Room</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => {
                  Alert.alert('Reset seats?', `Release all seats in ${selectedRoom.name}?`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Reset', style: 'destructive', onPress: () => void onResetRoom(selectedRoom.id) }
                  ]);
                }}
              >
                <Text style={styles.secondaryButtonText}>Reset</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.dangerButton}
              onPress={() => {
                Alert.alert('Delete classroom?', `Delete ${selectedRoom.name} and all of its seats?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Delete', style: 'destructive', onPress: () => void onDeleteClassroom(selectedRoom.id) }
                ]);
              }}
            >
              <Text style={styles.dangerButtonText}>Delete Classroom</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {editRoom ? (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Edit Classroom</Text>
            <RoomForm value={editRoom} onChange={setEditRoom} />
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => setEditRoom(null)}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryButton, saving && styles.disabledButton]} disabled={saving} onPress={submitEditRoom}>
                <Text style={styles.primaryButtonText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {selectedRoom ? (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Seat Controls</Text>
            <Field label="Seat Code" value={seatCode} onChangeText={setSeatCode} autoCapitalize="characters" placeholder="A8" />
            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.primaryButton}
                onPress={async () => {
                  if (!seatCode.trim()) {
                    Alert.alert('Seat code required', 'Enter a seat code like A8.');
                    return;
                  }
                  await onAddSeat(selectedRoom.id, seatCode.trim().toUpperCase());
                  setSeatCode('');
                }}
              >
                <Text style={styles.primaryButtonText}>Add Seat</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dangerButtonSmall}
                onPress={() => {
                  if (!seatCode.trim()) {
                    Alert.alert('Seat code required', 'Enter the seat code to delete.');
                    return;
                  }
                  Alert.alert('Delete seat?', `Delete seat ${seatCode.toUpperCase()} from ${selectedRoom.name}?`, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: () => {
                        void onDeleteSeat(selectedRoom.id, seatCode.trim().toUpperCase()).then(() => setSeatCode(''));
                      }
                    }
                  ]);
                }}
              >
                <Text style={styles.dangerButtonText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Add Classroom</Text>
          <RoomForm value={newRoom} onChange={setNewRoom} />
          <TouchableOpacity style={[styles.primaryButton, saving && styles.disabledButton]} disabled={saving} onPress={submitNewRoom}>
            <Text style={styles.primaryButtonText}>{saving ? 'Creating...' : 'Create Classroom'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const RoomForm = ({
  value,
  onChange
}: {
  value: ClassroomPayload;
  onChange: (payload: ClassroomPayload) => void;
}) => (
  <>
    <Field label="Room Name" value={value.name} onChangeText={(name) => onChange({ ...value, name })} placeholder="Room 302" />
    <Field label="Hall" value={value.hall} onChangeText={(hall) => onChange({ ...value, hall })} placeholder="Hall A" />
    <Field
      label="Building"
      value={value.building}
      onChangeText={(building) => onChange({ ...value, building })}
      placeholder="Science Building"
    />
    <Field label="Floor" value={value.floor} onChangeText={(floor) => onChange({ ...value, floor })} placeholder="Floor 3" />
    <Field
      label="QR Value"
      value={value.qrCode}
      onChangeText={(qrCode) => onChange({ ...value, qrCode: qrCode.toUpperCase() })}
      autoCapitalize="characters"
      placeholder="ROOM-302"
    />
  </>
);

const ManagerStat = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.statCard}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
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
    paddingTop: 10,
    paddingBottom: 146,
    gap: 14
  },
  sectionLabel: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1
  },
  roomChips: {
    gap: 8,
    paddingRight: 20
  },
  roomChip: {
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    paddingHorizontal: 13,
    paddingVertical: 9
  },
  roomChipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primarySoft
  },
  roomChipText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '900'
  },
  roomChipTextActive: {
    color: colors.primary
  },
  roomCard: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    padding: 16,
    gap: 14
  },
  roomTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  roomIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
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
  roomMeta: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
    marginTop: 2
  },
  qrValue: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: '900',
    marginTop: 5
  },
  smallButton: {
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 9
  },
  smallButtonText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '900'
  },
  statRow: {
    flexDirection: 'row',
    gap: 8
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: colors.surfaceAlt,
    padding: 12
  },
  statValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900'
  },
  statLabel: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: '900',
    marginTop: 2
  },
  formCard: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(203,196,210,0.35)',
    padding: 16,
    gap: 12
  },
  formTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '900'
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10
  },
  primaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '900'
  },
  secondaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12
  },
  secondaryButtonText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '900'
  },
  dangerButton: {
    minHeight: 46,
    borderRadius: 999,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14
  },
  dangerButtonSmall: {
    minWidth: 98,
    minHeight: 46,
    borderRadius: 999,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14
  },
  dangerButtonText: {
    color: colors.surface,
    fontSize: 12,
    fontWeight: '900'
  },
  disabledButton: {
    opacity: 0.55
  }
});
