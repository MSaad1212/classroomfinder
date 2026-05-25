# Classroom Seat Finder

Android-first React Native app for QR-based classroom lookup, local seat
availability, student booking, and admin seat reset workflows.

The app is fully offline. It does not call a live server. Student/admin
accounts, sessions, classrooms, QR codes, seat layout, and seat status are saved
locally on the Android device with AsyncStorage.

## Prerequisites

- Node.js
- Android Studio / Android SDK
- Expo CLI through `npx expo ...`

## Setup

1. Install dependencies:

```sh
npm install
```

2. Start the mobile app:

```sh
npm run android:dev
```

## Auth Flow

There are no hardcoded demo users. Create accounts from the app:

- Student signup requires name, student ID, department, email, and password.
- Admin signup requires a staff code beginning with `ADM`, department, email, and password.

The app stores the local auth session with AsyncStorage and restores it on launch.

## QR Codes

The first launch creates these local classrooms:

- `ROOM-302`
- `LIB-MAIN`
- `MATH-LAB`
- `STUDY-PODS`

The scanner also accepts values like `classroom:302`, `room:302`, `qr:ROOM-302`,
or JSON containing `classroomId`, `roomId`, `id`, or `qrCode`.

## Local Data

Clearing Android app storage or uninstalling the app resets local accounts and
seat data back to the seeded classroom list.

## Scripts

- `npm run android:dev` - start Expo for Android
- `npm run android` - generate/run native Android app
- `npm run lint` - TypeScript check
- `npm run build:android` - EAS Android build

## Storage Docs

- Local storage behavior: `docs/LOCAL_STORAGE.md`
- Local data schema: `docs/STORAGE_SCHEMA.md`
