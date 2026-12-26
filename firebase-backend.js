// MAHBY QURAN online backend — Firebase Authentication, Firestore and Storage.
// Firebase web config is public app configuration; security is enforced by Firebase Rules.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, updateProfile } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getFirestore, doc, setDoc, getDoc, collection, addDoc, onSnapshot, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-storage.js';

const firebaseConfig = {
  apiKey: 'AIzaSyCEegw1dLE6k89rbloZvFwCNp-uOb3MWxA',
  authDomain: 'mahby-quran.firebaseapp.com',
  projectId: 'mahby-quran',
  storageBucket: 'mahby-quran.firebasestorage.app',
  messagingSenderId: '1013877742713',
  appId: '1:1013877742713:web:18cf43accf3064e3e8c8a8',
  measurementId: 'G-SW4MVXMCXQ'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const $ = s => document.querySelector(s);
const form = $('#authForm');
const status = $('#authStatus');
const notice = $('#accountConfigNotice');
let activeUser = null;
let stopBookmarks = null;
let stopProgress = null;
let stopResources = null;

function setStatus(message, isError = false) {
  if (status) { status.textContent = message; status.style.color = isError ? '#b42318' : ''; }
}
function showUser(user) {
  $('#accountSignedOut').hidden = !!user;
  $('#accountSignedIn').hidden = !user;
  if (user) {
    $('#accountUserEmail').textContent = `${user.displayName || 'MAHBY user'} (${user.email || ''})`;
    $('#accountSyncStatus').textContent = 'Online account active. Your profile, bookmarks and reading progress sync across devices.';
  }
}

// Capture the existing local-only form so passwords are handled only by Firebase Auth.
form?.addEventListener('submit', async event => {
  event.preventDefault();
  event.stopImmediatePropagation();
  const mode = document.querySelector('[data-auth-tab].active')?.dataset.authTab || 'signup';
  const email = $('#authEmail').value.trim().toLowerCase();
  const password = $('#authPassword').value;
  const name = $('#authName').value.trim();
  const button = $('#authSubmit');
  button.disabled = true;
  setStatus(mode === 'signup' ? 'Creating your secure online account…' : 'Signing in…');
  try {
    let credential;
    if (mode === 'signup') {
      if (!name) throw new Error('Please enter your name.');
      if (password.length < 8) throw new Error('Use a password with at least 8 characters.');
      credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: name });
    } else {
      credential = await signInWithEmailAndPassword(auth, email, password);
    }
    const profileData = {
      uid: credential.user.uid,
      name: credential.user.displayName || name || '',
      email: credential.user.email,
      updatedAt: serverTimestamp()
    };
    if (mode === 'signup') profileData.createdAt = serverTimestamp();
    await setDoc(doc(db, 'users', credential.user.uid), profileData, { merge: true });
    setStatus(mode === 'signup' ? 'Online account created successfully.' : 'You are signed in.');
  } catch (error) {
    const messages = {
      'auth/email-already-in-use': 'This email already has an account. Choose Log in.',
      'auth/invalid-credential': 'Email or password is incorrect.',
      'auth/weak-password': 'Choose a stronger password (at least 6 characters).',
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/network-request-failed': 'Network error. Check your internet connection.'
    };
    setStatus(messages[error.code] || error.message || 'Could not complete account request.', true);
  } finally { button.disabled = false; }
}, true);

// Replace local logout with Firebase logout.
$('#logoutBtn')?.addEventListener('click', async event => {
  event.preventDefault();
  event.stopImmediatePropagation();
  try { await signOut(auth); setStatus('You have logged out.'); }
  catch (error) { setStatus(error.message, true); }
}, true);

function startPersonalSync(user) {
  stopBookmarks?.(); stopProgress?.(); stopResources?.();
  const bookmarksRef = doc(db, 'users', user.uid, 'private', 'bookmarks');
  const progressRef = doc(db, 'users', user.uid, 'private', 'readingProgress');
  stopBookmarks = onSnapshot(bookmarksRef, snapshot => {
    if (!snapshot.exists()) return;
    const remote = snapshot.data().items || [];
    try {
      const local = JSON.parse(localStorage.getItem('mahby-bookmarks') || '[]');
      const merged = [...new Map([...remote, ...local].map(x => [`${x.s}:${x.n}`, x])).values()];
      localStorage.setItem('mahby-bookmarks', JSON.stringify(merged));
      document.querySelector('#readerSurah')?.dispatchEvent(new Event('change'));
    } catch (e) { console.warn('Bookmark sync', e); }
  }, error => console.warn('Bookmark sync unavailable', error));
  stopProgress = onSnapshot(progressRef, snapshot => {
    if (!snapshot.exists()) return;
    const remote = snapshot.data();
    if (remote.surah) {
      localStorage.setItem('mahby-last-surah', String(remote.surah));
      const select = $('#readerSurah');
      if (select && !select.value) select.value = String(remote.surah);
      select?.dispatchEvent(new Event('change'));
    }
  }, error => console.warn('Progress sync unavailable', error));

  // Show cloud library items on every signed-in device.
  let cloudBox = document.querySelector('#cloudLibraryItems');
  if (!cloudBox) {
    cloudBox = document.createElement('div'); cloudBox.id = 'cloudLibraryItems'; cloudBox.className = 'panel extra-box';
    cloudBox.innerHTML = '<h3>Cloud library</h3><p>Files uploaded to your MAHBY account appear here on your other devices.</p><div class="cloud-files"></div>';
    document.querySelector('#library .tools')?.after(cloudBox);
  }
  stopResources = onSnapshot(collection(db, 'users', user.uid, 'resources'), snapshot => {
    const host = cloudBox.querySelector('.cloud-files'); host.replaceChildren();
    if (snapshot.empty) { const p = document.createElement('p'); p.textContent = 'No cloud files yet.'; host.append(p); return; }
    snapshot.docs.forEach(item => { const data = item.data(); const a = document.createElement('a'); a.href = data.downloadUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = `${data.title || data.filename} · ${data.category || 'file'}`; host.append(a); });
  }, error => console.warn('Cloud library sync unavailable', error));

  // Push existing local bookmarks to the user's private cloud document.
  setTimeout(async () => {
    try {
      const items = JSON.parse(localStorage.getItem('mahby-bookmarks') || '[]');
      await setDoc(bookmarksRef, { items, updatedAt: serverTimestamp() }, { merge: true });
      const lastSurah = localStorage.getItem('mahby-last-surah');
      if (lastSurah) await setDoc(progressRef, { surah: Number(lastSurah), updatedAt: serverTimestamp() }, { merge: true });
    } catch (e) { console.warn('Could not upload bookmarks', e); }
  }, 700);
}

// Sync bookmark changes and the selected Surah to the signed-in user's private documents.
document.addEventListener('click', event => {
  if (!activeUser || !event.target.closest('#ayahList .ayah')) return;
  setTimeout(async () => {
    try {
      const items = JSON.parse(localStorage.getItem('mahby-bookmarks') || '[]');
      await setDoc(doc(db, 'users', activeUser.uid, 'private', 'bookmarks'), { items, updatedAt: serverTimestamp() }, { merge: true });
    } catch (e) { console.warn('Bookmark save failed', e); }
  }, 50);
}, true);
$('#readerSurah')?.addEventListener('change', async event => {
  if (!activeUser || !event.target.value) return;
  try {
    await setDoc(doc(db, 'users', activeUser.uid, 'private', 'readingProgress'), {
      surah: Number(event.target.value), updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (e) { console.warn('Reading progress save failed', e); }
});

// Upload the same selected resource to Firebase Storage after the existing local save.
$('#uploadForm')?.addEventListener('submit', async event => {
  if (!activeUser) return;
  const chosen = $('#file').files?.[0];
  const title = $('#title').value.trim();
  const category = $('#category').value;
  if (!chosen || !title || chosen.size > 30 * 1024 * 1024) return;
  const user = activeUser;
  const safeName = chosen.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const path = `users/${user.uid}/library/${Date.now()}-${safeName}`;
  try {
    const fileRef = ref(storage, path);
    await uploadBytes(fileRef, chosen, { contentType: chosen.type || 'application/octet-stream' });
    const downloadUrl = await getDownloadURL(fileRef);
    await addDoc(collection(db, 'users', user.uid, 'resources'), {
      title, category, filename: chosen.name, storagePath: path, downloadUrl,
      size: chosen.size, contentType: chosen.type || '', createdAt: serverTimestamp()
    });
    const uploadStatus = $('#status');
    if (uploadStatus) uploadStatus.textContent = 'Saved on this device and synced to your online account.';
  } catch (error) {
    console.error('Cloud upload failed', error);
    const uploadStatus = $('#status');
    if (uploadStatus) uploadStatus.textContent = 'Saved on this device, but cloud upload failed. Check Firebase Storage setup and try again.';
  }
}, true);

onAuthStateChanged(auth, async user => {
  activeUser = user;
  showUser(user);
  if (!user) {
    stopBookmarks?.(); stopProgress?.(); stopResources?.(); stopBookmarks = stopProgress = null;
    if (notice) notice.textContent = 'Sign in with your email to sync your Quran account across devices.';
    return;
  }
  if (notice) notice.textContent = 'Connected to Firebase. Your private account data is protected by Firebase security rules.';
  try {
    const profileRef = doc(db, 'users', user.uid);
    const profile = await getDoc(profileRef);
    if (!profile.exists()) await setDoc(profileRef, { uid: user.uid, name: user.displayName || '', email: user.email, createdAt: serverTimestamp() }, { merge: true });
    startPersonalSync(user);
  } catch (error) {
    console.error(error);
    if (notice) notice.textContent = 'Signed in, but cloud database setup needs attention. Check Firestore rules.';
  }
});
