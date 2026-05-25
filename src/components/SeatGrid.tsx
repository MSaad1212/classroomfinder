import React from 'react';
import { StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';

import { colors, radii, spacing } from '../theme';
import { Classroom, Role, Seat, SeatStatus } from '../types';

interface SeatGridProps {
  classroom: Classroom;
  mode: Role;
  selectedSeatId?: string | null;
  onSeatPress: (seat: Seat) => void;
}

const statusColor: Record<SeatStatus, { backgroundColor: string; color: string; borderColor?: string }> = {
  available: { backgroundColor: colors.success, color: colors.surface },
  occupied: { backgroundColor: colors.danger, color: colors.surface },
  reserved: { backgroundColor: colors.warningSoft, color: colors.warning, borderColor: '#e3c367' },
  out: { backgroundColor: colors.disabled, color: colors.muted }
};

export const SeatGrid = ({ classroom, mode, selectedSeatId, onSeatPress }: SeatGridProps) => {
  const { width } = useWindowDimensions();
  const tileSize = Math.min(42, Math.floor((Math.min(width, 430) - 78) / 8));
  const rows = Array.from(new Set(classroom.seats.map((seat) => seat.row)));

  return (
    <View style={styles.container}>
      <View style={styles.stage}>
        <Text style={styles.stageText}>FRONT</Text>
      </View>

      {rows.map((row) => {
        const rowSeats = classroom.seats.filter((seat) => seat.row === row).sort((a, b) => a.column - b.column);
        return (
          <View key={row} style={styles.row}>
            <Text style={styles.rowLabel}>{row}</Text>
            {rowSeats.map((seat) => {
              const isSelected = selectedSeatId === seat.id;
              const palette = statusColor[seat.status];
              const disabled = mode === 'student' && seat.status !== 'available';

              return (
                <React.Fragment key={seat.id}>
                  {seat.column === 5 ? <View style={{ width: spacing.sm }} /> : null}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={disabled}
                    onPress={() => onSeatPress(seat)}
                    style={[
                      styles.seat,
                      {
                        width: tileSize,
                        height: tileSize,
                        backgroundColor: isSelected ? colors.primary : palette.backgroundColor,
                        borderColor: isSelected ? colors.surface : palette.borderColor ?? palette.backgroundColor
                      },
                      isSelected && styles.selectedSeat,
                      disabled && styles.disabledSeat
                    ]}
                  >
                    <Text style={[styles.seatText, { color: isSelected ? colors.surface : palette.color }]}>
                      {seat.id}
                    </Text>
                  </TouchableOpacity>
                </React.Fragment>
              );
            })}
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
    alignItems: 'center'
  },
  stage: {
    width: '42%',
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.border,
    marginBottom: spacing.xs
  },
  stageText: {
    color: colors.muted,
    fontSize: 9,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 10,
    letterSpacing: 0
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5
  },
  rowLabel: {
    width: 16,
    color: colors.muted,
    fontSize: 12,
    fontWeight: '900'
  },
  seat: {
    borderRadius: radii.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center'
  },
  selectedSeat: {
    transform: [{ scale: 1.06 }]
  },
  disabledSeat: {
    opacity: 0.72
  },
  seatText: {
    fontSize: 9,
    fontWeight: '900'
  }
});
