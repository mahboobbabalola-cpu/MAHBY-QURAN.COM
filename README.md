# MAHBY QURAN

A browser-based Quran companion with offline reading/recitation and an online Firebase account backend.

## Online backend

- Firebase Authentication: email/password registration, login and logout.
- Cloud Firestore: private user profile, bookmarks and last-read Surah.
- Firebase Storage: uploaded Quran PDFs, audio and images (up to 30 MB each).
- Cloud library: uploaded file links appear for the signed-in user on other devices.
- Firestore and Storage rules restrict each account to its own `users/{uid}` data.

## Firebase setup (one-time)

This project is configured for the existing Firebase project `mahby-quran`.

1. Open Firebase Console and select **mahby-quran**.
2. In **Authentication → Sign-in method**, enable **Email/Password**.
3. In **Firestore Database**, create the database (production mode is recommended).
4. In **Storage**, finish setting up the project's default bucket.
5. Open **Firestore Database → Rules**, replace the rules with the contents of `firestore.rules`, and publish.
6. Open **Storage → Rules**, replace the rules with the contents of `storage.rules`, and publish.
7. Run the app through VS Code Live Server or deploy it on HTTPS. Do not open it as a `file://` page.

Firebase Storage may require the project to be on the Blaze billing plan. Check Firebase's current pricing and set budget alerts before enabling billing. Authentication and Firestore usage may also be subject to Firebase quotas.

## Run on a Mac

1. Extract the ZIP.
2. Open the extracted folder in Visual Studio Code.
3. Install the **Live Server** extension if needed.
4. Right-click `index.html` and choose **Open with Live Server**.
5. Connect to the internet and create an account from the Account section.

## Offline features

- Quran text is downloaded from AlQuran Cloud and cached in IndexedDB for offline reading.
- Recitations are streamed from MP3Quran; selected Surahs can be saved locally for offline playback.
- Local audio downloads, settings and the app shell remain stored in the browser on this device.
- Cloud account features require internet; offline reading and already-downloaded audio remain available without it.

## Important

- Never put Firebase Admin SDK credentials or service-account private keys in this frontend project.
- Firebase web configuration is public app configuration; access is protected by the published Security Rules.
- Email verification and password-reset UI are not included yet. Enable email verification in a future release if you need verified accounts.
- Cloud uploads are copied to Firebase Storage while the browser's local library still keeps its own copy.
