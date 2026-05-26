import { createId, getDb, nowIso } from '../database/db';
import { ActiveSession, Classroom } from '../types';
import { classroomService } from './classroomService';
import { mapSession, SessionRow } from './mappers';

const activeSessionQuery = `
  SELECT sessions.*, classrooms.name as roomName, classrooms.hall, classrooms.building, classrooms.floor, seats.seatCode
  FROM sessions
  JOIN classrooms ON classrooms.id = sessions.classroomId
  JOIN seats ON seats.id = sessions.seatId
  WHERE sessions.userId = ? AND sessions.status = 'active'
  ORDER BY sessions.startedAt DESC
  LIMIT 1
`;

const dateLabelForToday = () => {
  const now = new Date();
  return `Today, ${now.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
};

export const seatService = {
  getActiveSession: async (userId: string): Promise<ActiveSession | null> => {
    const db = await getDb();
    const row = await db.getFirstAsync<SessionRow>(activeSessionQuery, userId);
    return row ? mapSession(row) : null;
  },

  selectSeat: async (
    userId: string,
    classroomId: string,
    seatCode: string
  ): Promise<{ session: ActiveSession; classroom: Classroom }> => {
    const db = await getDb();
    let sessionId = '';

    await db.withExclusiveTransactionAsync(async (txn) => {
      const existingSession = await txn.getFirstAsync<{ id: string }>(
        'SELECT id FROM sessions WHERE userId = ? AND status = ? LIMIT 1',
        userId,
        'active'
      );

      if (existingSession) {
        throw new Error('Release your active seat before selecting another seat.');
      }

      const seat = await txn.getFirstAsync<{ id: string; status: string }>(
        'SELECT id, status FROM seats WHERE classroomId = ? AND seatCode = ?',
        classroomId,
        seatCode
      );

      if (!seat) {
        throw new Error('Seat was not found.');
      }

      if (seat.status !== 'available') {
        throw new Error('Seat is no longer available.');
      }

      sessionId = createId('session');
      const startedAt = nowIso();
      const endedAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

      await txn.runAsync(
        `UPDATE seats
         SET status = 'occupied', occupiedByUserId = ?, updatedAt = ?
         WHERE id = ? AND status = 'available'`,
        userId,
        nowIso(),
        seat.id
      );

      await txn.runAsync(
        `INSERT INTO sessions (id, userId, classroomId, seatId, status, startedAt, endedAt, duration)
         VALUES (?, ?, ?, ?, 'active', ?, ?, '1 hour')`,
        sessionId,
        userId,
        classroomId,
        seat.id,
        startedAt,
        endedAt
      );

      await txn.runAsync('UPDATE classrooms SET updatedAt = ? WHERE id = ?', nowIso(), classroomId);
    });

    const session = await seatService.getActiveSession(userId);
    const classroom = await classroomService.getById(classroomId);

    if (!session || !classroom) {
      throw new Error('Seat selection could not be synced.');
    }

    return { session, classroom };
  },

  releaseActiveSeat: async (userId: string): Promise<Classroom | null> => {
    const db = await getDb();
    const session = await seatService.getActiveSession(userId);
    if (!session) {
      return null;
    }

    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync(
        `UPDATE sessions
         SET status = 'completed', endedAt = ?, duration = COALESCE(duration, '1 hour')
         WHERE id = ?`,
        nowIso(),
        session.id
      );
      await txn.runAsync(
        `UPDATE seats
         SET status = 'available', occupiedByUserId = NULL, updatedAt = ?
         WHERE classroomId = ? AND seatCode = ?`,
        nowIso(),
        session.classroomId,
        session.seatCode
      );
      await txn.runAsync(
        `INSERT INTO history (id, userId, classroomName, hall, seatCode, dateLabel, duration, status, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Completed', ?)`,
        createId('history'),
        userId,
        session.roomName,
        session.hall,
        session.seatCode,
        dateLabelForToday(),
        '1 hour',
        nowIso()
      );
      await txn.runAsync('UPDATE classrooms SET updatedAt = ? WHERE id = ?', nowIso(), session.classroomId);
    });

    return classroomService.getById(session.classroomId);
  }
};
