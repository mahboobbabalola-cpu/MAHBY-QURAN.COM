# MAHBY QURAN — Firebase online accounts

This version replaces the browser-only password/profile system with Firebase Authentication (email/password) and a Firestore user profile document. Existing Quran reader, reciters, prayer timetable, offline downloads, library and other sections are retained.

## Important: one-time Firebase setup is still required
The app cannot create real online accounts until it is connected to a Firebase project that you control. Do these steps with a parent/guardian if needed:

1. Open https://console.firebase.google.com/ and create a Firebase project named `mahby-quran` (or another name you choose).
2. In Project settings, add a **Web app** and copy its Firebase configuration.
3. Open `firebase-config.js` in VS Code and replace every `PASTE_...` value with the matching value from Firebase. These web config values identify the project; never put service-account private keys or other server secrets in this file.
4. In Firebase Console → Authentication → Sign-in method, enable **Email/Password**.
5. In Firestore Database, create a database. Open Rules and publish the contents of `firestore.rules`.
6. Run the site through VS Code Live Server while connected to the internet. Firebase modules load from Google's CDN, so internet is required for online sign-up/login.

## What is implemented
- Firebase email/password registration and login.
- Firebase sign-out and signed-in state display.
- A private Firestore `users/{uid}` profile document on registration.
- Per-user Firestore rules: a signed-in user can read/write only their own user document and subcollection data.
- The old local password hashing/account code is removed.

## Not yet implemented
Bookmarks, reading progress, settings, and personal library uploads are still stored locally by the existing app. They are **not yet synced to Firestore**. Admin roles/content management, email verification, password reset UI, and storage upload migration also remain to be added. This ZIP is a Firebase-connected starter, not a fully deployed online service.

## Run on Mac
1. Extract the ZIP.
2. Open the folder in VS Code.
3. Open `index.html` with Live Server.
4. Finish the Firebase setup above before testing account creation.

Never share your Firebase console password, email password, OTP, or private service-account key.
