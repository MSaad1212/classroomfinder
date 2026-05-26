export type Role = 'student' | 'manager' | 'admin';

export interface User {
  id: string;
  fullName: string;
  universityId: string;
  studentCode: string;
  department: string;
  semester: string;
  email: string;
  role: Role;
}

export type SeatStatus = 'available' | 'occupied' | 'reserved' | 'out';

export interface Seat {
  id: string;
  classroomId: string;
  seatCode: string;
  row: string;
  rowLabel: string;
  column: number;
  colNumber: number;
  status: SeatStatus;
  hasPower: boolean;
  hasTable: boolean;
  isWindow: boolean;
  occupiedByUserId?: string | null;
}

export interface Classroom {
  id: string;
  name: string;
  hall: string;
  building: string;
  floor: string;
  location: string;
  qrCode: string;
  image: string;
  isActive: boolean;
  totalSeats: number;
  availableSeats: number;
  waitTimesMin: number;
  campusLoadPct: number;
  seats: Seat[];
  lastSyncedAt: string;
}

export interface ActiveSession {
  id: string;
  classroomId: string;
  classroomName: string;
  roomName: string;
  hall: string;
  location: string;
  seatId: string;
  seatCode: string;
  userId: string;
  startedAt: string;
  endsAt: string;
  endedAt?: string | null;
  totalSeconds: number;
  remainingSeconds: number;
}

export interface HistoryEntry {
  id: string;
  userId: string;
  classroomName: string;
  roomName: string;
  hall: string;
  seatCode: string;
  seatId: string;
  dateLabel: string;
  date: string;
  duration: string;
  status: string;
}

export interface Preferences {
  userId: string;
  darkTheme: boolean;
  selectedRole: Role;
}

export interface LoginPayload {
  role: Role;
  email: string;
  password: string;
}

export interface SignupPayload {
  role: Role;
  fullName: string;
  universityId: string;
  department: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  activeSession: ActiveSession | null;
}

export interface SessionSnapshot {
  user: User;
  activeSession: ActiveSession | null;
}

export interface SeatSelectionResponse {
  session: ActiveSession;
  classroom: Classroom;
}

export interface ClassroomResponse {
  classroom: Classroom;
}

export interface ApiErrorShape {
  code: string;
  message: string;
  status?: number;
}
