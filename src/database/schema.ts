export const schemaSql = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('student', 'manager', 'admin')),
  studentCode TEXT NOT NULL,
  department TEXT NOT NULL,
  semester TEXT NOT NULL,
  createdAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS classrooms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  hall TEXT NOT NULL,
  building TEXT NOT NULL,
  floor TEXT NOT NULL,
  qrCode TEXT NOT NULL UNIQUE,
  image TEXT NOT NULL,
  isActive INTEGER NOT NULL DEFAULT 1,
  waitTimesMin INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seats (
  id TEXT PRIMARY KEY,
  classroomId TEXT NOT NULL,
  seatCode TEXT NOT NULL,
  rowLabel TEXT NOT NULL,
  colNumber INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('available', 'occupied', 'reserved', 'out')),
  occupiedByUserId TEXT,
  hasPower INTEGER NOT NULL DEFAULT 0,
  hasTable INTEGER NOT NULL DEFAULT 0,
  isWindow INTEGER NOT NULL DEFAULT 0,
  updatedAt TEXT NOT NULL,
  UNIQUE(classroomId, seatCode),
  FOREIGN KEY(classroomId) REFERENCES classrooms(id) ON DELETE CASCADE,
  FOREIGN KEY(occupiedByUserId) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  classroomId TEXT NOT NULL,
  seatId TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active', 'released', 'completed', 'expired')),
  startedAt TEXT NOT NULL,
  endedAt TEXT,
  duration TEXT,
  FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY(classroomId) REFERENCES classrooms(id) ON DELETE CASCADE,
  FOREIGN KEY(seatId) REFERENCES seats(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS history (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  classroomName TEXT NOT NULL,
  hall TEXT NOT NULL,
  seatCode TEXT NOT NULL,
  dateLabel TEXT NOT NULL,
  duration TEXT NOT NULL,
  status TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS preferences (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL UNIQUE,
  darkTheme INTEGER NOT NULL DEFAULT 0,
  selectedRole TEXT NOT NULL DEFAULT 'student',
  updatedAt TEXT NOT NULL,
  FOREIGN KEY(userId) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS app_session (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  userId TEXT,
  updatedAt TEXT,
  FOREIGN KEY(userId) REFERENCES users(id) ON DELETE SET NULL
);
`;
