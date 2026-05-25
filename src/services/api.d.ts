import {
  ActiveSession,
  AuthResponse,
  Classroom,
  LoginPayload,
  SessionSnapshot,
  SeatSelectionResponse,
  SeatStatus,
  SignupPayload
} from '../types';

export class AppApiError extends Error {
  code: string;
  status?: number;
}

export const api: {
  auth: {
    signup(payload: SignupPayload): Promise<AuthResponse>;
    login(payload: LoginPayload): Promise<AuthResponse>;
    restoreSession(): Promise<SessionSnapshot | null>;
    logout(): Promise<void>;
    getToken(): Promise<string | null>;
  };
  classrooms: {
    list(): Promise<Classroom[]>;
    getSeats(classroomId: string): Promise<Classroom>;
  };
  qr: {
    resolve(code: string): Promise<Classroom>;
  };
  seats: {
    select(classroomId: string, seatId: string): Promise<SeatSelectionResponse>;
    release(classroomId: string, seatId: string): Promise<Classroom>;
  };
  admin: {
    resetClassroom(classroomId: string): Promise<Classroom>;
    releaseAllSeats(): Promise<Classroom[]>;
    updateSeatStatus(classroomId: string, seatId: string, status: SeatStatus): Promise<Classroom>;
  };
  realtime: {
    connect(
      onClassroomUpdate: (classroom: Classroom) => void,
      onReset?: (classrooms: Classroom[]) => void
    ): Promise<() => void>;
    joinClassroom(classroomId: string): void;
  };
  helpers: {
    getFriendlyError(error: unknown): string;
    normalizeApiError(error: unknown): AppApiError;
  };
};
