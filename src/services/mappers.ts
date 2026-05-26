import { ActiveSession, Classroom, HistoryEntry, Role, Seat, SeatStatus, User } from '../types';

export type UserRow = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  studentCode: string;
  department: string;
  semester: string;
};

export type ClassroomRow = {
  id: string;
  name: string;
  hall: string;
  building: string;
  floor: string;
  qrCode: string;
  image: string;
  isActive: number;
  waitTimesMin: number;
  updatedAt: string;
  totalSeats?: number;
  availableSeats?: number;
};

export type SeatRow = {
  id: string;
  classroomId: string;
  seatCode: string;
  rowLabel: string;
  colNumber: number;
  status: SeatStatus;
  occupiedByUserId?: string | null;
  hasPower: number;
  hasTable: number;
  isWindow: number;
  updatedAt: string;
};

export type SessionRow = {
  id: string;
  userId: string;
  classroomId: string;
  seatId: string;
  status: string;
  startedAt: string;
  endedAt: string | null;
  duration: string | null;
  roomName: string;
  hall: string;
  building: string;
  floor: string;
  seatCode: string;
};

export type HistoryRow = {
  id: string;
  userId: string;
  classroomName: string;
  hall: string;
  seatCode: string;
  dateLabel: string;
  duration: string;
  status: string;
};

export const normalizeRole = (role: Role): Role => (role === 'admin' ? 'manager' : role);

export const mapUser = (row: UserRow): User => ({
  id: row.id,
  fullName: row.name,
  email: row.email,
  role: normalizeRole(row.role),
  universityId: row.studentCode,
  studentCode: row.studentCode,
  department: row.department,
  semester: row.semester
});

export const mapSeat = (row: SeatRow): Seat => ({
  id: row.seatCode,
  classroomId: row.classroomId,
  seatCode: row.seatCode,
  row: row.rowLabel,
  rowLabel: row.rowLabel,
  column: row.colNumber,
  colNumber: row.colNumber,
  status: row.status,
  occupiedByUserId: row.occupiedByUserId,
  hasPower: Boolean(row.hasPower),
  hasTable: Boolean(row.hasTable),
  isWindow: Boolean(row.isWindow)
});

export const mapClassroom = (row: ClassroomRow, seats: Seat[] = []): Classroom => {
  const totalSeats = row.totalSeats ?? seats.length;
  const availableSeats = row.availableSeats ?? seats.filter((seat) => seat.status === 'available').length;
  const campusLoadPct = totalSeats === 0 ? 0 : Math.round(((totalSeats - availableSeats) / totalSeats) * 100);

  return {
    id: row.id,
    name: row.name,
    hall: row.hall,
    building: row.building,
    floor: row.floor,
    location: `${row.building}, ${row.floor}`,
    qrCode: row.qrCode,
    image: row.image,
    isActive: Boolean(row.isActive),
    totalSeats,
    availableSeats,
    waitTimesMin: row.waitTimesMin,
    campusLoadPct,
    seats,
    lastSyncedAt: row.updatedAt
  };
};

export const mapSession = (row: SessionRow): ActiveSession => {
  const started = new Date(row.startedAt);
  const ends = row.endedAt ? new Date(row.endedAt) : new Date(Date.now() + 45 * 60 * 1000);

  return {
    id: row.id,
    userId: row.userId,
    classroomId: row.classroomId,
    classroomName: row.roomName,
    roomName: row.roomName,
    hall: row.hall,
    location: `${row.building}, ${row.floor}`,
    seatId: row.seatCode,
    seatCode: row.seatCode,
    startedAt: row.startedAt,
    endsAt: ends.toISOString(),
    endedAt: row.endedAt,
    totalSeconds: Math.max(1, Math.floor((ends.getTime() - started.getTime()) / 1000)),
    remainingSeconds: Math.max(0, Math.floor((ends.getTime() - Date.now()) / 1000))
  };
};

export const mapHistory = (row: HistoryRow): HistoryEntry => ({
  id: row.id,
  userId: row.userId,
  classroomName: row.classroomName,
  roomName: row.classroomName,
  hall: row.hall,
  seatCode: row.seatCode,
  seatId: row.seatCode,
  dateLabel: row.dateLabel,
  date: row.dateLabel,
  duration: row.duration,
  status: row.status
});
