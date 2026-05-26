import { getDb, createId, nowIso } from '../database/db';
import { passwordHash } from '../database/seed';
import { AuthResponse, Preferences, Role, SessionSnapshot, SignupPayload, User } from '../types';
import { mapSession, mapUser, normalizeRole, SessionRow, UserRow } from './mappers';

export class LocalDbError extends Error {
  code: string;

  constructor(message: string, code = 'LOCAL_DB_ERROR') {
    super(message);
    this.name = 'LocalDbError';
    this.code = code;
  }
}

const activeSessionQuery = `
  SELECT sessions.*, classrooms.name as roomName, classrooms.hall, classrooms.building, classrooms.floor, seats.seatCode
  FROM sessions
  JOIN classrooms ON classrooms.id = sessions.classroomId
  JOIN seats ON seats.id = sessions.seatId
  WHERE sessions.userId = ? AND sessions.status = 'active'
  ORDER BY sessions.startedAt DESC
  LIMIT 1
`;

export const authService = {
  restoreSession: async (): Promise<SessionSnapshot | null> => {
    const db = await getDb();
    const row = await db.getFirstAsync<UserRow>(
      `SELECT users.*
       FROM app_session
       JOIN users ON users.id = app_session.userId
       WHERE app_session.id = 1`
    );

    if (!row) {
      return null;
    }

    const session = await db.getFirstAsync<SessionRow>(activeSessionQuery, row.id);
    return {
      user: mapUser(row),
      activeSession: session ? mapSession(session) : null
    };
  },

  login: async ({ role, email, password }: { role: Role; email: string; password: string }): Promise<AuthResponse> => {
    const db = await getDb();
    const normalizedRole = normalizeRole(role);
    const normalizedEmail = email.trim().toLowerCase();
    const row = await db.getFirstAsync<UserRow>(
      'SELECT * FROM users WHERE lower(email) = lower(?) AND role = ?',
      normalizedEmail,
      normalizedRole
    );

    if (!row || row.password !== passwordHash(password)) {
      throw new LocalDbError('Invalid email, password, or access role.', 'INVALID_LOGIN');
    }

    await db.runAsync('INSERT OR REPLACE INTO app_session (id, userId, updatedAt) VALUES (1, ?, ?)', row.id, nowIso());
    const session = await db.getFirstAsync<SessionRow>(activeSessionQuery, row.id);

    return {
      token: 'local-sqlite-session',
      user: mapUser(row),
      activeSession: session ? mapSession(session) : null
    };
  },

  signup: async (payload: SignupPayload): Promise<AuthResponse> => {
    const db = await getDb();
    const role = normalizeRole(payload.role);
    const fullName = payload.fullName.trim();
    const email = payload.email.trim().toLowerCase();
    const studentCode = payload.universityId.trim();
    const department = payload.department.trim();

    if (!fullName || !email || !studentCode || !department || !payload.password) {
      throw new LocalDbError('Please fill in all signup fields.', 'VALIDATION_ERROR');
    }

    if (payload.password.length < 8) {
      throw new LocalDbError('Password must be at least 8 characters.', 'VALIDATION_ERROR');
    }

    if (role === 'manager' && !studentCode.toUpperCase().startsWith('ADM')) {
      throw new LocalDbError('Manager staff code must start with ADM.', 'INVALID_MANAGER_CODE');
    }

    const existing = await db.getFirstAsync<{ id: string }>('SELECT id FROM users WHERE lower(email) = lower(?)', email);
    if (existing) {
      throw new LocalDbError('An account already exists for this email.', 'EMAIL_EXISTS');
    }

    const userId = createId(role);
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync(
        `INSERT INTO users (id, name, email, password, role, studentCode, department, semester, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        userId,
        fullName,
        email,
        passwordHash(payload.password),
        role,
        studentCode,
        department,
        role === 'manager' ? 'Staff' : '1st Semester',
        nowIso()
      );
      await txn.runAsync(
        `INSERT INTO preferences (id, userId, darkTheme, selectedRole, updatedAt)
         VALUES (?, ?, 0, ?, ?)`,
        createId('pref'),
        userId,
        role,
        nowIso()
      );
      await txn.runAsync('INSERT OR REPLACE INTO app_session (id, userId, updatedAt) VALUES (1, ?, ?)', userId, nowIso());
    });

    const user = await authService.getCurrentUser();
    if (!user) {
      throw new LocalDbError('Account was created but session could not be restored.', 'SESSION_ERROR');
    }

    return {
      token: 'local-sqlite-session',
      user,
      activeSession: null
    };
  },

  getCurrentUser: async (): Promise<User | null> => {
    const db = await getDb();
    const row = await db.getFirstAsync<UserRow>(
      `SELECT users.*
       FROM app_session
       JOIN users ON users.id = app_session.userId
       WHERE app_session.id = 1`
    );

    return row ? mapUser(row) : null;
  },

  logout: async () => {
    const db = await getDb();
    await db.runAsync('DELETE FROM app_session WHERE id = 1');
  },

  updateRole: async (userId: string, role: Role): Promise<User> => {
    const db = await getDb();
    const normalizedRole = normalizeRole(role);
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync('UPDATE users SET role = ? WHERE id = ?', normalizedRole, userId);
      await txn.runAsync(
        `INSERT INTO preferences (id, userId, darkTheme, selectedRole, updatedAt)
         VALUES (?, ?, 0, ?, ?)
         ON CONFLICT(userId) DO UPDATE SET selectedRole = excluded.selectedRole, updatedAt = excluded.updatedAt`,
        createId('pref'),
        userId,
        normalizedRole,
        nowIso()
      );
    });

    const updated = await db.getFirstAsync<UserRow>('SELECT * FROM users WHERE id = ?', userId);
    if (!updated) {
      throw new LocalDbError('User profile was not found.', 'NOT_FOUND');
    }

    return mapUser(updated);
  },

  getPreferences: async (userId: string): Promise<Preferences> => {
    const db = await getDb();
    const pref = await db.getFirstAsync<{ darkTheme: number; selectedRole: Role }>(
      'SELECT darkTheme, selectedRole FROM preferences WHERE userId = ?',
      userId
    );

    return {
      userId,
      darkTheme: Boolean(pref?.darkTheme),
      selectedRole: normalizeRole(pref?.selectedRole || 'student')
    };
  },

  setDarkTheme: async (userId: string, enabled: boolean): Promise<Preferences> => {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO preferences (id, userId, darkTheme, selectedRole, updatedAt)
       VALUES (?, ?, ?, 'student', ?)
       ON CONFLICT(userId) DO UPDATE SET darkTheme = excluded.darkTheme, updatedAt = excluded.updatedAt`,
      createId('pref'),
      userId,
      enabled ? 1 : 0,
      nowIso()
    );

    return authService.getPreferences(userId);
  },

  getFriendlyError: (error: unknown) => {
    if (error instanceof LocalDbError) {
      return error.message;
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'Something went wrong. Please try again.';
  }
};
