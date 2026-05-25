import AsyncStorage from '@react-native-async-storage/async-storage';

const DB_KEY = 'classroomSeatFinder.localDb.v2';
const TOKEN_KEY = 'classroomSeatFinder.localToken.v2';
const USER_ID_KEY = 'classroomSeatFinder.localUserId.v2';

export class AppApiError extends Error {
  constructor(message, code = 'UNKNOWN_ERROR', status) {
    super(message);
    this.name = 'AppApiError';
    this.code = code;
    this.status = status;
  }
}

const nowIso = () => new Date().toISOString();

const clone = (value) => JSON.parse(JSON.stringify(value));

const createId = (prefix) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

const hashPassword = (password, salt) => {
  const text = `${salt}:${password}`;
  let hash = 5381;

  for (let i = 0; i < text.length; i += 1) {
    hash = (hash * 33) ^ text.charCodeAt(i);
  }

  return (hash >>> 0).toString(16);
};

const seededStatuses = {
  '302': {
    A2: 'occupied',
    B4: 'occupied',
    B6: 'out',
    D7: 'occupied',
    E6: 'reserved',
    F6: 'occupied',
    A7: 'reserved'
  },
  lib: {
    A1: 'occupied',
    A2: 'occupied',
    A3: 'occupied',
    B1: 'reserved',
    B2: 'occupied',
    C4: 'out',
    D7: 'occupied',
    F3: 'reserved',
    H6: 'occupied'
  },
  math: {
    A5: 'occupied',
    B6: 'reserved',
    C3: 'out',
    D1: 'occupied',
    F7: 'occupied'
  },
  pods: {
    A1: 'occupied',
    A2: 'reserved',
    B3: 'occupied',
    C5: 'out',
    E7: 'occupied'
  }
};

const createSeats = (classroomId) => {
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const statuses = seededStatuses[classroomId] || {};

  return rows.flatMap((row) =>
    Array.from({ length: 7 }, (_, index) => {
      const column = index + 1;
      const id = `${row}${column}`;

      return {
        id,
        row,
        column,
        status: statuses[id] || 'available',
        hasPower: column === 3 || column === 6 || id === 'C2',
        hasTable: column % 2 === 1 || id === 'B4',
        isWindow: column === 1 || column === 7,
        occupiedBy: null,
        updatedAt: nowIso()
      };
    })
  );
};

const createInitialDb = () => ({
  version: 2,
  users: [],
  sessions: [],
  classrooms: [
    {
      id: '302',
      name: 'Room 302',
      hall: 'Hall A',
      location: 'Science Building, Floor 3',
      qrCode: 'ROOM-302',
      seats: createSeats('302'),
      updatedAt: nowIso()
    },
    {
      id: 'lib',
      name: 'Main Library',
      hall: 'Hall C',
      location: 'Central Library, Floor 2',
      qrCode: 'LIB-MAIN',
      seats: createSeats('lib'),
      updatedAt: nowIso()
    },
    {
      id: 'math',
      name: 'Math Lab',
      hall: 'Hall B',
      location: 'Engineering Building, Room 104',
      qrCode: 'MATH-LAB',
      seats: createSeats('math'),
      updatedAt: nowIso()
    },
    {
      id: 'pods',
      name: 'Study Pods',
      hall: 'Atrium',
      location: 'Student Hub, Level 1',
      qrCode: 'STUDY-PODS',
      seats: createSeats('pods'),
      updatedAt: nowIso()
    }
  ]
});

const readDb = async () => {
  const raw = await AsyncStorage.getItem(DB_KEY);
  if (!raw) {
    const db = createInitialDb();
    await writeDb(db);
    return db;
  }

  try {
    const db = JSON.parse(raw);
    if (db.version !== 2 || !Array.isArray(db.classrooms) || !Array.isArray(db.users)) {
      const freshDb = createInitialDb();
      await writeDb(freshDb);
      return freshDb;
    }

    return expireSessions(db);
  } catch (_error) {
    const db = createInitialDb();
    await writeDb(db);
    return db;
  }
};

const writeDb = async (db) => {
  await AsyncStorage.setItem(DB_KEY, JSON.stringify(db));
};

const expireSessions = (db) => {
  const currentTime = Date.now();
  let changed = false;

  db.sessions = db.sessions.map((session) => {
    if (session.status !== 'active' || new Date(session.endsAt).getTime() > currentTime) {
      return session;
    }

    const classroom = db.classrooms.find((item) => item.id === session.classroomId);
    const seat = classroom?.seats.find((item) => item.id === session.seatId);
    if (seat && seat.status === 'occupied' && seat.occupiedBy === session.userId) {
      seat.status = 'available';
      seat.occupiedBy = null;
      seat.updatedAt = nowIso();
      classroom.updatedAt = nowIso();
    }

    changed = true;
    return {
      ...session,
      status: 'expired',
      releasedAt: nowIso()
    };
  });

  if (changed) {
    void writeDb(db);
  }

  return db;
};

const toUser = (storedUser) => ({
  id: storedUser.id,
  fullName: storedUser.fullName,
  universityId: storedUser.universityId,
  department: storedUser.department,
  email: storedUser.email,
  role: storedUser.role
});

const normalizeClassroom = (classroom) => {
  const seats = classroom.seats.map(({ occupiedBy, updatedAt, ...seat }) => seat);
  const totalSeats = seats.length;
  const availableSeats = seats.filter((seat) => seat.status === 'available').length;

  return {
    id: classroom.id,
    name: classroom.name,
    hall: classroom.hall,
    location: classroom.location,
    totalSeats,
    availableSeats,
    waitTimesMin: availableSeats > 10 ? 0 : Math.max(3, 18 - availableSeats),
    campusLoadPct: totalSeats === 0 ? 0 : Math.round(((totalSeats - availableSeats) / totalSeats) * 100),
    seats,
    lastSyncedAt: classroom.updatedAt
  };
};

const normalizeSession = (db, session) => {
  if (!session || session.status !== 'active') {
    return null;
  }

  const classroom = db.classrooms.find((item) => item.id === session.classroomId);
  if (!classroom) {
    return null;
  }

  const started = new Date(session.startedAt);
  const ends = new Date(session.endsAt);

  return {
    id: session.id,
    classroomId: session.classroomId,
    classroomName: classroom.name,
    roomName: classroom.name,
    hall: classroom.hall,
    location: classroom.location,
    seatId: session.seatId,
    userId: session.userId,
    startedAt: session.startedAt,
    endsAt: session.endsAt,
    totalSeconds: Math.max(1, Math.floor((ends.getTime() - started.getTime()) / 1000)),
    remainingSeconds: Math.max(0, Math.floor((ends.getTime() - Date.now()) / 1000))
  };
};

const getCurrentUser = async (db) => {
  const userId = await AsyncStorage.getItem(USER_ID_KEY);
  if (!userId) {
    return null;
  }

  const user = db.users.find((item) => item.id === userId);
  return user || null;
};

const setSession = async (user) => {
  const token = createId('local_token');
  await AsyncStorage.multiSet([
    [TOKEN_KEY, token],
    [USER_ID_KEY, user.id]
  ]);
};

const clearSession = async () => {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_ID_KEY]);
};

const requireCurrentUser = async (db) => {
  const user = await getCurrentUser(db);
  if (!user) {
    throw new AppApiError('Please login again.', 'AUTH_REQUIRED', 401);
  }

  return user;
};

const findActiveSession = (db, userId) =>
  db.sessions.find((session) => session.userId === userId && session.status === 'active') || null;

const findClassroom = (db, classroomId) => db.classrooms.find((item) => item.id === classroomId);

const normalizeQrCode = (rawCode) => {
  const code = String(rawCode || '').trim();

  try {
    const parsed = JSON.parse(code);
    return parsed.classroomId || parsed.roomId || parsed.id || parsed.qrCode || '';
  } catch (_error) {
    return code.replace(/^classroom:/i, '').replace(/^room:/i, '').replace(/^qr:/i, '');
  }
};

const getFriendlyError = (error) => {
  if (error instanceof AppApiError) {
    return error.message;
  }

  return error?.message || 'Unexpected app error. Please try again.';
};

export const api = {
  auth: {
    signup: async (payload) => {
      const db = await readDb();
      const role = payload.role;
      const fullName = String(payload.fullName || '').trim();
      const universityId = String(payload.universityId || '').trim();
      const department = String(payload.department || '').trim();
      const email = String(payload.email || '').trim().toLowerCase();
      const password = String(payload.password || '');

      if (!['student', 'admin'].includes(role)) {
        throw new AppApiError('Role must be student or admin.', 'INVALID_ROLE', 400);
      }

      if (!fullName || !universityId || !department || !email || !password) {
        throw new AppApiError('Please fill in all signup fields.', 'VALIDATION_ERROR', 400);
      }

      if (password.length < 8) {
        throw new AppApiError('Password must be at least 8 characters.', 'VALIDATION_ERROR', 400);
      }

      if (role === 'admin' && !universityId.toUpperCase().startsWith('ADM')) {
        throw new AppApiError('Admin staff code must start with ADM.', 'INVALID_ADMIN_CODE', 403);
      }

      if (db.users.some((user) => user.email === email)) {
        throw new AppApiError('An account already exists for this email.', 'EMAIL_EXISTS', 409);
      }

      const salt = createId('salt');
      const user = {
        id: createId(role),
        role,
        fullName,
        universityId,
        department,
        email,
        salt,
        passwordHash: hashPassword(password, salt),
        createdAt: nowIso()
      };

      db.users.push(user);
      await writeDb(db);
      await setSession(user);

      return {
        token: await AsyncStorage.getItem(TOKEN_KEY),
        user: toUser(user),
        activeSession: null
      };
    },
    login: async ({ role, email, password }) => {
      const db = await readDb();
      const normalizedEmail = String(email || '').trim().toLowerCase();
      const user = db.users.find((item) => item.email === normalizedEmail && item.role === role);

      if (!user || user.passwordHash !== hashPassword(String(password || ''), user.salt)) {
        throw new AppApiError('Invalid email, password, or access role.', 'INVALID_LOGIN', 401);
      }

      await setSession(user);

      return {
        token: await AsyncStorage.getItem(TOKEN_KEY),
        user: toUser(user),
        activeSession: normalizeSession(db, findActiveSession(db, user.id))
      };
    },
    restoreSession: async () => {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (!token) {
        return null;
      }

      const db = await readDb();
      const user = await getCurrentUser(db);
      if (!user) {
        await clearSession();
        return null;
      }

      return {
        user: toUser(user),
        activeSession: normalizeSession(db, findActiveSession(db, user.id))
      };
    },
    logout: clearSession,
    getToken: () => AsyncStorage.getItem(TOKEN_KEY)
  },
  classrooms: {
    list: async () => {
      const db = await readDb();
      await requireCurrentUser(db);
      return db.classrooms.map(normalizeClassroom);
    },
    getSeats: async (classroomId) => {
      const db = await readDb();
      await requireCurrentUser(db);
      const classroom = findClassroom(db, classroomId);
      if (!classroom) {
        throw new AppApiError('Classroom was not found.', 'NOT_FOUND', 404);
      }

      return normalizeClassroom(classroom);
    }
  },
  qr: {
    resolve: async (code) => {
      const db = await readDb();
      await requireCurrentUser(db);
      const qrCode = normalizeQrCode(code);
      const classroom = db.classrooms.find(
        (item) => item.id.toLowerCase() === qrCode.toLowerCase() || item.qrCode.toLowerCase() === qrCode.toLowerCase()
      );

      if (!classroom) {
        throw new AppApiError('Invalid classroom QR code.', 'INVALID_QR', 404);
      }

      return normalizeClassroom(classroom);
    }
  },
  seats: {
    select: async (classroomId, seatId) => {
      const db = await readDb();
      const user = await requireCurrentUser(db);
      if (user.role !== 'student') {
        throw new AppApiError('Only students can select seats.', 'FORBIDDEN', 403);
      }

      if (findActiveSession(db, user.id)) {
        throw new AppApiError('Release your active seat before selecting another seat.', 'ACTIVE_SESSION_EXISTS', 409);
      }

      const classroom = findClassroom(db, classroomId);
      const seat = classroom?.seats.find((item) => item.id === seatId);
      if (!classroom || !seat) {
        throw new AppApiError('Seat was not found.', 'NOT_FOUND', 404);
      }

      if (seat.status !== 'available') {
        throw new AppApiError('Seat is no longer available.', 'SEAT_NOT_AVAILABLE', 409);
      }

      const startedAt = new Date();
      const endsAt = new Date(startedAt.getTime() + 60 * 60 * 1000);
      const session = {
        id: createId('session'),
        classroomId,
        seatId,
        userId: user.id,
        startedAt: startedAt.toISOString(),
        endsAt: endsAt.toISOString(),
        status: 'active',
        releasedAt: null
      };

      seat.status = 'occupied';
      seat.occupiedBy = user.id;
      seat.updatedAt = nowIso();
      classroom.updatedAt = nowIso();
      db.sessions.push(session);
      await writeDb(db);

      return {
        session: normalizeSession(db, session),
        classroom: normalizeClassroom(classroom)
      };
    },
    release: async (classroomId, seatId) => {
      const db = await readDb();
      const user = await requireCurrentUser(db);
      const classroom = findClassroom(db, classroomId);
      const seat = classroom?.seats.find((item) => item.id === seatId);

      if (!classroom || !seat) {
        throw new AppApiError('Seat was not found.', 'NOT_FOUND', 404);
      }

      if (user.role !== 'admin' && seat.occupiedBy !== user.id) {
        throw new AppApiError('You can only release your own selected seat.', 'FORBIDDEN', 403);
      }

      db.sessions = db.sessions.map((session) =>
        session.classroomId === classroomId && session.seatId === seatId && session.status === 'active'
          ? { ...session, status: 'released', releasedAt: nowIso() }
          : session
      );

      if (seat.status !== 'out') {
        seat.status = 'available';
        seat.occupiedBy = null;
        seat.updatedAt = nowIso();
        classroom.updatedAt = nowIso();
      }

      await writeDb(db);
      return normalizeClassroom(classroom);
    }
  },
  admin: {
    resetClassroom: async (classroomId) => {
      const db = await readDb();
      const user = await requireCurrentUser(db);
      if (user.role !== 'admin') {
        throw new AppApiError('Only admins can reset seats.', 'FORBIDDEN', 403);
      }

      const classroom = findClassroom(db, classroomId);
      if (!classroom) {
        throw new AppApiError('Classroom was not found.', 'NOT_FOUND', 404);
      }

      db.sessions = db.sessions.map((session) =>
        session.classroomId === classroomId && session.status === 'active'
          ? { ...session, status: 'released', releasedAt: nowIso() }
          : session
      );
      classroom.seats = classroom.seats.map((seat) =>
        seat.status === 'out'
          ? seat
          : {
              ...seat,
              status: 'available',
              occupiedBy: null,
              updatedAt: nowIso()
            }
      );
      classroom.updatedAt = nowIso();
      await writeDb(db);
      return normalizeClassroom(classroom);
    },
    releaseAllSeats: async () => {
      const db = await readDb();
      const user = await requireCurrentUser(db);
      if (user.role !== 'admin') {
        throw new AppApiError('Only admins can release all seats.', 'FORBIDDEN', 403);
      }

      db.sessions = db.sessions.map((session) =>
        session.status === 'active' ? { ...session, status: 'released', releasedAt: nowIso() } : session
      );
      db.classrooms = db.classrooms.map((classroom) => ({
        ...classroom,
        updatedAt: nowIso(),
        seats: classroom.seats.map((seat) =>
          seat.status === 'out'
            ? seat
            : {
                ...seat,
                status: 'available',
                occupiedBy: null,
                updatedAt: nowIso()
              }
        )
      }));

      await writeDb(db);
      return db.classrooms.map(normalizeClassroom);
    },
    updateSeatStatus: async (classroomId, seatId, status) => {
      const db = await readDb();
      const user = await requireCurrentUser(db);
      if (user.role !== 'admin') {
        throw new AppApiError('Only admins can manage seats.', 'FORBIDDEN', 403);
      }

      if (!['available', 'occupied', 'reserved', 'out'].includes(status)) {
        throw new AppApiError('Invalid seat status.', 'VALIDATION_ERROR', 400);
      }

      const classroom = findClassroom(db, classroomId);
      const seat = classroom?.seats.find((item) => item.id === seatId);
      if (!classroom || !seat) {
        throw new AppApiError('Seat was not found.', 'NOT_FOUND', 404);
      }

      if (status === 'available' || status === 'out') {
        db.sessions = db.sessions.map((session) =>
          session.classroomId === classroomId && session.seatId === seatId && session.status === 'active'
            ? { ...session, status: 'released', releasedAt: nowIso() }
            : session
        );
      }

      seat.status = status;
      seat.occupiedBy = null;
      seat.updatedAt = nowIso();
      classroom.updatedAt = nowIso();
      await writeDb(db);
      return normalizeClassroom(classroom);
    }
  },
  realtime: {
    connect: async () => () => {},
    joinClassroom: () => {}
  },
  helpers: {
    getFriendlyError,
    normalizeApiError: (error) =>
      error instanceof AppApiError
        ? error
        : new AppApiError(error?.message || 'Unexpected app error. Please try again.', 'UNKNOWN_ERROR')
  }
};
