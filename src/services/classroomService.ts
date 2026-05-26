import { createId, getDb, nowIso } from '../database/db';
import { Classroom, SeatStatus } from '../types';
import { ClassroomRow, mapClassroom, mapSeat, SeatRow } from './mappers';

const classroomSummaryQuery = `
  SELECT classrooms.*,
    COUNT(seats.id) as totalSeats,
    SUM(CASE WHEN seats.status = 'available' THEN 1 ELSE 0 END) as availableSeats
  FROM classrooms
  LEFT JOIN seats ON seats.classroomId = classrooms.id
  GROUP BY classrooms.id
  ORDER BY classrooms.isActive DESC, classrooms.name ASC
`;

const getSeatsForClassroom = async (classroomId: string) => {
  const db = await getDb();
  const seats = await db.getAllAsync<SeatRow>(
    'SELECT * FROM seats WHERE classroomId = ? ORDER BY rowLabel ASC, colNumber ASC',
    classroomId
  );

  return seats.map(mapSeat);
};

export const classroomService = {
  list: async (): Promise<Classroom[]> => {
    const db = await getDb();
    const rows = await db.getAllAsync<ClassroomRow>(classroomSummaryQuery);
    return Promise.all(rows.map(async (row) => mapClassroom(row, await getSeatsForClassroom(row.id))));
  },

  getById: async (classroomId: string): Promise<Classroom | null> => {
    const db = await getDb();
    const row = await db.getFirstAsync<ClassroomRow>(
      `SELECT classrooms.*,
        COUNT(seats.id) as totalSeats,
        SUM(CASE WHEN seats.status = 'available' THEN 1 ELSE 0 END) as availableSeats
       FROM classrooms
       LEFT JOIN seats ON seats.classroomId = classrooms.id
       WHERE classrooms.id = ?
       GROUP BY classrooms.id`,
      classroomId
    );

    if (!row) {
      return null;
    }

    return mapClassroom(row, await getSeatsForClassroom(row.id));
  },

  findByQr: async (code: string): Promise<Classroom | null> => {
    const db = await getDb();
    const rawCode = String(code || '').trim();
    let normalized = rawCode;

    try {
      const parsed = JSON.parse(rawCode);
      normalized = parsed.classroomId || parsed.roomId || parsed.id || parsed.qrCode || rawCode;
    } catch (_error) {
      normalized = rawCode.replace(/^classroom:/i, '').replace(/^room:/i, '').replace(/^qr:/i, '');
    }

    const row = await db.getFirstAsync<ClassroomRow>(
      `SELECT classrooms.*,
        COUNT(seats.id) as totalSeats,
        SUM(CASE WHEN seats.status = 'available' THEN 1 ELSE 0 END) as availableSeats
       FROM classrooms
       LEFT JOIN seats ON seats.classroomId = classrooms.id
       WHERE lower(classrooms.qrCode) = lower(?) OR lower(classrooms.id) = lower(?)
       GROUP BY classrooms.id`,
      normalized,
      normalized
    );

    if (!row) {
      return null;
    }

    return mapClassroom(row, await getSeatsForClassroom(row.id));
  },

  addClassroom: async (payload: {
    name: string;
    hall: string;
    building: string;
    floor: string;
    qrCode: string;
  }): Promise<Classroom> => {
    const db = await getDb();
    const id = createId('room');
    await db.runAsync(
      `INSERT INTO classrooms (id, name, hall, building, floor, qrCode, image, isActive, waitTimesMin, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, 'room402', 1, 0, ?, ?)`,
      id,
      payload.name.trim(),
      payload.hall.trim(),
      payload.building.trim(),
      payload.floor.trim(),
      payload.qrCode.trim().toUpperCase(),
      nowIso(),
      nowIso()
    );

    for (const row of ['A', 'B', 'C']) {
      for (let column = 1; column <= 5; column += 1) {
        const seatCode = `${row}${column}`;
        await classroomService.addSeat(id, seatCode);
      }
    }

    const classroom = await classroomService.getById(id);
    if (!classroom) {
      throw new Error('Classroom could not be created.');
    }
    return classroom;
  },

  updateClassroom: async (classroomId: string, payload: Partial<Classroom>): Promise<Classroom> => {
    const db = await getDb();
    await db.runAsync(
      `UPDATE classrooms
       SET name = COALESCE(?, name),
           hall = COALESCE(?, hall),
           building = COALESCE(?, building),
           floor = COALESCE(?, floor),
           qrCode = COALESCE(?, qrCode),
           updatedAt = ?
       WHERE id = ?`,
      payload.name ?? null,
      payload.hall ?? null,
      payload.building ?? null,
      payload.floor ?? null,
      payload.qrCode ?? null,
      nowIso(),
      classroomId
    );

    const classroom = await classroomService.getById(classroomId);
    if (!classroom) {
      throw new Error('Classroom was not found.');
    }
    return classroom;
  },

  deleteClassroom: async (classroomId: string) => {
    const db = await getDb();
    await db.runAsync('DELETE FROM classrooms WHERE id = ?', classroomId);
  },

  addSeat: async (classroomId: string, seatCode?: string) => {
    const db = await getDb();
    const existing = await db.getAllAsync<SeatRow>('SELECT * FROM seats WHERE classroomId = ?', classroomId);
    const nextCode = seatCode || `X${existing.length + 1}`;
    const rowLabel = nextCode[0]?.toUpperCase() || 'X';
    const colNumber = Number(nextCode.replace(/[^0-9]/g, '')) || existing.length + 1;

    await db.runAsync(
      `INSERT OR IGNORE INTO seats
       (id, classroomId, seatCode, rowLabel, colNumber, status, occupiedByUserId, hasPower, hasTable, isWindow, updatedAt)
       VALUES (?, ?, ?, ?, ?, 'available', NULL, 0, 1, 0, ?)`,
      `${classroomId}-${nextCode}`,
      classroomId,
      nextCode,
      rowLabel,
      colNumber,
      nowIso()
    );
  },

  deleteSeat: async (classroomId: string, seatCode: string) => {
    const db = await getDb();
    await db.runAsync('DELETE FROM seats WHERE classroomId = ? AND seatCode = ?', classroomId, seatCode);
  },

  updateSeatStatus: async (classroomId: string, seatCode: string, status: SeatStatus): Promise<Classroom> => {
    const db = await getDb();
    await db.withExclusiveTransactionAsync(async (txn) => {
      if (status === 'available' || status === 'out') {
        await txn.runAsync(
          `UPDATE sessions
           SET status = 'released', endedAt = ?, duration = COALESCE(duration, 'Released early')
           WHERE classroomId = ? AND seatId IN (SELECT id FROM seats WHERE classroomId = ? AND seatCode = ?) AND status = 'active'`,
          nowIso(),
          classroomId,
          classroomId,
          seatCode
        );
      }

      await txn.runAsync(
        `UPDATE seats
         SET status = ?, occupiedByUserId = NULL, updatedAt = ?
         WHERE classroomId = ? AND seatCode = ?`,
        status,
        nowIso(),
        classroomId,
        seatCode
      );

      await txn.runAsync('UPDATE classrooms SET updatedAt = ? WHERE id = ?', nowIso(), classroomId);
    });

    const classroom = await classroomService.getById(classroomId);
    if (!classroom) {
      throw new Error('Classroom was not found.');
    }
    return classroom;
  },

  resetSeats: async (classroomId: string): Promise<Classroom> => {
    const db = await getDb();
    await db.withExclusiveTransactionAsync(async (txn) => {
      await txn.runAsync(
        `UPDATE sessions SET status = 'released', endedAt = ?, duration = COALESCE(duration, 'Released early')
         WHERE classroomId = ? AND status = 'active'`,
        nowIso(),
        classroomId
      );
      await txn.runAsync(
        `UPDATE seats
         SET status = 'available', occupiedByUserId = NULL, updatedAt = ?
         WHERE classroomId = ? AND status != 'out'`,
        nowIso(),
        classroomId
      );
      await txn.runAsync('UPDATE classrooms SET updatedAt = ? WHERE id = ?', nowIso(), classroomId);
    });

    const classroom = await classroomService.getById(classroomId);
    if (!classroom) {
      throw new Error('Classroom was not found.');
    }
    return classroom;
  }
};
