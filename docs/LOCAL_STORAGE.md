# Local Storage Documentation

Classroom Seat Finder now runs without a live backend. The app stores its local
database on the Android device with AsyncStorage.

## Stored Data

- Users created through student or admin signup
- Local auth token and active user session
- Classrooms and QR codes
- Seat layout and availability
- Active, released, and expired seat sessions

## Local Database Keys

- `classroomSeatFinder.localDb.v2`
- `classroomSeatFinder.localToken.v2`
- `classroomSeatFinder.localUserId.v2`

## Seeded Classrooms

The first launch creates these local classrooms:

- `ROOM-302` - Room 302
- `LIB-MAIN` - Main Library
- `MATH-LAB` - Math Lab
- `STUDY-PODS` - Study Pods

The QR scanner accepts the QR code values above. It also accepts values like
`classroom:302`, `room:302`, `qr:ROOM-302`, or JSON containing `classroomId`,
`roomId`, `id`, or `qrCode`.

## Local Rules

- Student and admin accounts are saved on the device.
- Login verifies the saved local account.
- A student can have one active seat session at a time.
- Occupied, reserved, and out-of-service seats cannot be selected by students.
- Selecting a seat marks it occupied in local storage.
- Releasing a seat clears the active local session.
- Admins can reset one classroom or release all seats.
- Admins can update a seat to `available`, `occupied`, `reserved`, or `out`.

## Resetting Data

Clear Android app storage or uninstall the app to reset the local database and
return to the seeded classroom data.
