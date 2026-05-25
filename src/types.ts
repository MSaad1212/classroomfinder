export type Role = 'student' | 'admin';

export interface User {
  id: string;
  fullName: string;
  universityId: string;
  department: string;
  email: string;
  role: Role;
}

export type SeatStatus = 'available' | 'occupied' | 'reserved' | 'out';

export interface Seat {
  id: string;
  row: string;
  column: number;
  status: SeatStatus;
  hasPower: boolean;
  hasTable: boolean;
  isWindow: boolean;
}

export interface Classroom {
  id: string;
  name: string;
  hall: string;
  location: string;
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
  userId: string;
  startedAt: string;
  endsAt: string;
  totalSeconds: number;
  remainingSeconds: number;
}

export type RootStackParamList = {
  RoleSelection: undefined;
  Login: { role: Role };
  Signup: { role: Role };
  StudentHome: undefined;
  AdminHome: undefined;
  Scanner: undefined;
  SeatMap: { classroomId: string; mode: Role };
  ActiveSession: undefined;
};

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
