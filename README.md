# MAHBY QURAN

A browser-based Quran library made with HTML, CSS and JavaScript. It does not require Node.js, npm or a backend.

## Included
- Arabic Uthmani Quran reader covering all 114 Surahs. The text is fetched once from AlQuran Cloud and saved in the browser's IndexedDB for offline reading.
- Reciter directory from MP3Quran. The app displays the complete recitation options returned by the service (normally many options; the number can change).
- Stream any available Surah while online.
- Download all 114 Surahs for one selected reciter into local browser storage for offline playback. You can repeat for other reciters if your Mac has enough storage.
- Search within the displayed Surah text.
- Personal PDF, audio and image library saved locally in IndexedDB.
- Installable PWA support and service-worker caching for the app shell.

## Run on a Mac
1. Extract the ZIP.
2. Open the extracted folder in Visual Studio Code.
3. Install the **Live Server** extension if it is not already installed.
4. Right-click `index.html` and choose **Open with Live Server**.
5. Connect to the internet the first time. Load the Arabic text and download the audio packs you want available offline.
6. To install the web app, open the served site in a supported browser and use its install/add-to-dock option when available.

## Offline use and limitations
- The Arabic text is available offline after its first successful load and save.
- Audio is available offline only after the full pack (or individual audio files) has finished downloading. Audio downloads can be large. Download one reciter at a time, keep the app open, and use Wi-Fi. The app reports failed Surahs so you can retry.
- The reciter list is cached after first connection. New reciter-directory updates need internet.
- Browser storage is local to that browser profile. Do not clear website data or browser storage if you want to keep downloaded audio. Browser storage quotas vary by device and browser; a browser may refuse large downloads.
- This is an installable web app (PWA), not a signed native macOS `.app` or `.dmg` installer. It runs on MacBook in a browser and can be added to the Dock where supported. No Node.js is used.
- MP3Quran and AlQuran Cloud are external services. Their availability, content and terms are controlled by those providers. Check recitation attribution and provider terms before redistributing any downloaded audio.

## Local storage
User uploads, Quran text, reciter metadata and downloaded audio are stored in IndexedDB on the current device/browser. They are not automatically synced to other devices.


## Offline Quran audio

1. Open MAHBY QURAN in Chrome, Edge, or Safari while connected to the internet.
2. Wait for the reciter list to load, then choose a reciter.
3. Choose a Surah and select **Save this Surah offline** to save only that Surah.
4. Or select **Download all 114** to save the complete recitation for the chosen reciter. Keep the page open until it finishes. If some files fail, press the button again while online to retry.
5. The counter shows how many Surahs for the selected reciter are stored on this device.
6. After saving, disconnect from the internet, select the same reciter and Surah, then press **Play selected Surah**. The app plays the saved local audio file.
7. Use **Remove this reciter's downloads** to delete that reciter's saved audio and free storage.

Audio is stored in this browser's IndexedDB on this Mac. Browser storage limits vary, and clearing website data may remove downloads. Downloaded audio is not included in the project ZIP and is not automatically copied to another device. The reciter catalogue requires internet the first time; it is cached for later offline use after it loads successfully. This is an installable web app, not a native macOS .app or .dmg.


## Home, Settings and About
- The top navigation includes Home, Quran, Recitations, Library, Settings and About.
- Settings lets you switch between light and dark themes and adjust Arabic reader text size. Preferences are saved in the current browser.
- About describes the MAHBY QURAN project and its current features.
- The app icon and header branding use a Quran-themed MAHBY QURAN logo.


## 99 Names of Allah — offline use

- All 99 Arabic names, transliterations and English meanings are included directly in `app.js`; this section does not need an internet connection after the app shell has been cached.
- The Listen buttons use the Arabic speech voice installed on your device. If no Arabic voice is installed, the app will say so instead of silently using an incorrect voice.
- Browser speech voices are supplied by the operating system/browser. Offline playback therefore works only when an Arabic voice is installed locally; the project ZIP does not contain a human-recorded audio track.
- Open the app once using Live Server while online so the service worker can cache the app files. Then reopen the same local app address after disconnecting.


## Local sign-up and login

- Users can create a local profile with a name, email and password, then log in and out on the same browser.
- Passwords are hashed with PBKDF2 before being saved in this browser's local storage.
- This is not a secure online account service. It does not verify email addresses, recover forgotten passwords, sync across devices, or protect accounts from someone with access to the browser profile or developer tools.
- Do not reuse an important password. Clearing browser data may remove local accounts.
- For real accounts across devices, an online authentication service such as Supabase is required.

\n## Offline Adhan recording\n\n- In Prayer Times & Adhan, choose an Adhan audio file from your Mac (MP3, M4A, WAV or another browser-supported audio format).\n- Select **Save for offline**. The recording is stored in this browser's IndexedDB on this device.\n- Use **Play Adhan** after saving; playback does not need internet.\n- The app does not bundle a recording. Use an audio file you have permission to use. Browser storage limits apply; clearing website data can remove the saved recording.\n- Prayer timetable updates and notifications still need the internet/app to be open as described above.\n