# Local Data Schema

The app persists one JSON database in AsyncStorage under
`classroomSeatFinder.localDb.v2`.

```ts
type LocalDatabase = {
  version: 2;
  users: LocalUser[];
  sessions: SeatSession[];
  classrooms: ClassroomRecord[];
};
```

## `users`

- `id`
- `role` - `student` or `admin`
- `fullName`
- `universityId`
- `department`
- `email`
- `salt`
- `passwordHash`
- `createdAt`

## `classrooms`

- `id`
- `name`
- `hall`
- `location`
- `qrCode`
- `seats`
- `updatedAt`

## `seats`

- `id`
- `row`
- `column`
- `status` - `available`, `occupied`, `reserved`, or `out`
- `hasPower`
- `hasTable`
- `isWindow`
- `occupiedBy`
- `updatedAt`

## `sessions`

- `id`
- `classroomId`
- `seatId`
- `userId`
- `startedAt`
- `endsAt`
- `releasedAt`
- `status` - `active`, `released`, or `expired`
