import { SQLiteDatabase } from 'expo-sqlite';

const nowIso = () => new Date().toISOString();

const createId = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const hashPassword = (password: string) => {
  let hash = 5381;
  for (let index = 0; index < password.length; index += 1) {
    hash = (hash * 33) ^ password.charCodeAt(index);
  }
  return (hash >>> 0).toString(16);
};

const classroomSeeds = [
  {
    id: '302',
    name: 'Room 302',
    hall: 'Hall A',
    building: 'Science Building',
    floor: 'Floor 3',
    qrCode: 'ROOM-302',
    image: 'room302',
    waitTimesMin: 5
  },
  {
    id: 'math',
    name: 'Math Lab',
    hall: 'Hall B',
    building: 'Engineering Building',
    floor: 'Room 104',
    qrCode: 'MATH-LAB',
    image: 'math',
    waitTimesMin: 0
  },
  {
    id: 'lib',
    name: 'Main Library',
    hall: 'Hall C',
    building: 'Central Library',
    floor: 'Floor 2',
    qrCode: 'LIB-MAIN',
    image: 'library',
    waitTimesMin: 25
  },
  {
    id: 'hall-c',
    name: 'Hall C',
    hall: 'Hall C',
    building: 'Central Wing',
    floor: 'Floor 1',
    qrCode: 'HALL-C',
    image: 'hallc',
    waitTimesMin: 10
  },
  {
    id: '402',
    name: 'Room 402',
    hall: 'Engineering Wing',
    building: 'Engineering Building',
    floor: 'Floor 4',
    qrCode: 'ROOM-402',
    image: 'room402',
    waitTimesMin: 0
  },
  {
    id: 'pods',
    name: 'Study Pods',
    hall: 'Atrium',
    building: 'Student Hub',
    floor: 'Level 1',
    qrCode: 'STUDY-PODS',
    image: 'pods',
    waitTimesMin: 3
  }
];

const occupiedByRoom: Record<string, string[]> = {
  '302': ['A-12', 'A2', 'B4', 'D7', 'F6'],
  math: ['A5', 'D1', 'F7'],
  lib: ['A1', 'A2', 'A3', 'D7', 'H6'],
  'hall-c': ['B3', 'E4'],
  '402': ['C2', 'D5'],
  pods: ['A1', 'B3', 'E7']
};

const reservedByRoom: Record<string, string[]> = {
  '302': ['A7', 'E6', 'F8'],
  math: ['B6'],
  lib: ['B1', 'F3'],
  'hall-c': ['C5'],
  '402': ['E2'],
  pods: ['A2']
};

const outByRoom: Record<string, string[]> = {
  '302': ['B6'],
  math: ['C3'],
  lib: ['C4'],
  'hall-c': ['D4'],
  '402': ['B6'],
  pods: ['C5']
};

const buildSeats = (classroomId: string) => {
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
  const occupied = new Set(occupiedByRoom[classroomId] || []);
  const reserved = new Set(reservedByRoom[classroomId] || []);
  const out = new Set(outByRoom[classroomId] || []);

  return rows.flatMap((row) =>
    Array.from({ length: 7 }, (_, index) => {
      const colNumber = index + 1;
      const compactCode = `${row}${colNumber}`;
      const dashedCode = `${row}-${colNumber}`;
      const seatCode = classroomId === '302' && dashedCode === 'A-1' ? 'A-12' : compactCode;
      const status = occupied.has(seatCode) || occupied.has(compactCode)
        ? 'occupied'
        : reserved.has(seatCode) || reserved.has(compactCode)
          ? 'reserved'
          : out.has(seatCode) || out.has(compactCode)
            ? 'out'
            : 'available';

      return {
        id: `${classroomId}-${seatCode}`,
        classroomId,
        seatCode,
        rowLabel: row,
        colNumber,
        status,
        occupiedByUserId: status === 'occupied' && classroomId === '302' && seatCode === 'A-12' ? 'user-alex' : null,
        hasPower: colNumber % 3 === 0 || compactCode === 'C2' || compactCode === 'E1',
        hasTable: colNumber % 2 !== 0 || compactCode === 'B3' || compactCode === 'F4',
        isWindow: colNumber === 1 || colNumber === 7 || compactCode === 'C2'
      };
    })
  );
};

export const seedDatabase = async (db: SQLiteDatabase) => {
  const seeded = await db.getFirstAsync<{ value: string }>('SELECT value FROM meta WHERE key = ?', 'seeded_v4');
  if (seeded?.value === 'yes') {
    return;
  }

  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.execAsync(`
      DELETE FROM app_session;
      DELETE FROM preferences;
      DELETE FROM history;
      DELETE FROM sessions;
      DELETE FROM seats;
      DELETE FROM classrooms;
      DELETE FROM users;
    `);

    await txn.runAsync(
      `INSERT INTO users (id, name, email, password, role, studentCode, department, semester, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'user-alex',
      'Alex Mercer',
      'student@university.edu',
      hashPassword('password123'),
      'student',
      '2026-84920',
      'Computer Science',
      '4th Semester',
      nowIso()
    );

    await txn.runAsync(
      `INSERT INTO users (id, name, email, password, role, studentCode, department, semester, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      'user-manager',
      'Sarah Jenkins',
      'manager@university.edu',
      hashPassword('password123'),
      'manager',
      'ADMIN-2026',
      'Facilities Management',
      'Staff',
      nowIso()
    );

    for (const classroom of classroomSeeds) {
      const location = `${classroom.building}, ${classroom.floor}`;
      await txn.runAsync(
        `INSERT INTO classrooms
         (id, name, hall, building, floor, qrCode, image, isActive, waitTimesMin, createdAt, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
        classroom.id,
        classroom.name,
        classroom.hall,
        classroom.building,
        classroom.floor,
        classroom.qrCode,
        classroom.image,
        classroom.waitTimesMin,
        nowIso(),
        nowIso()
      );

      for (const seat of buildSeats(classroom.id)) {
        await txn.runAsync(
          `INSERT INTO seats
           (id, classroomId, seatCode, rowLabel, colNumber, status, occupiedByUserId, hasPower, hasTable, isWindow, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          seat.id,
          seat.classroomId,
          seat.seatCode,
          seat.rowLabel,
          seat.colNumber,
          seat.status,
          seat.occupiedByUserId,
          seat.hasPower ? 1 : 0,
          seat.hasTable ? 1 : 0,
          seat.isWindow ? 1 : 0,
          nowIso()
        );
      }
    }

    const startedAt = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const activeEndsAt = new Date(Date.now() + 45 * 60 * 1000).toISOString();
    await txn.runAsync(
      `INSERT INTO sessions (id, userId, classroomId, seatId, status, startedAt, endedAt, duration)
       VALUES (?, ?, ?, ?, 'active', ?, ?, ?)`,
      'session-active-a12',
      'user-alex',
      '302',
      '302-A-12',
      startedAt,
      activeEndsAt,
      '1 hour'
    );

    const historyRows = [
      ['H1', 'Room 302', 'Hall A', 'A-12', 'Yesterday, May 19', '1 hr 30 mins', 'Completed'],
      ['H2', 'Math Lab', 'Hall B', 'B-4', 'May 17, May 17', '45 mins', 'Completed'],
      ['H3', 'Main Library', 'Hall C', 'C-22', 'May 15, May 15', '2 hours', 'Completed']
    ];

    for (const item of historyRows) {
      await txn.runAsync(
        `INSERT INTO history (id, userId, classroomName, hall, seatCode, dateLabel, duration, status, createdAt)
         VALUES (?, 'user-alex', ?, ?, ?, ?, ?, ?, ?)`,
        item[0],
        item[1],
        item[2],
        item[3],
        item[4],
        item[5],
        item[6],
        nowIso()
      );
    }

    await txn.runAsync(
      `INSERT INTO preferences (id, userId, darkTheme, selectedRole, updatedAt)
       VALUES (?, ?, 0, 'student', ?)`,
      createId('pref'),
      'user-alex',
      nowIso()
    );

    await txn.runAsync(
      `INSERT INTO preferences (id, userId, darkTheme, selectedRole, updatedAt)
       VALUES (?, ?, 0, 'manager', ?)`,
      createId('pref'),
      'user-manager',
      nowIso()
    );

    await txn.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', 'seeded_v4', 'yes');
  });
};

export const passwordHash = hashPassword;
