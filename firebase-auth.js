import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, signOut, updateProfile
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import { getFirestore, doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const $ = (selector) => document.querySelector(selector);
const notice = $('#accountConfigNotice');
const form = $('#authForm');
const status = $('#authStatus');
const submit = $('#authSubmit');
const signedOut = $('#accountSignedOut');
const signedIn = $('#accountSignedIn');
let mode = 'signup';
let auth = null;
let db = null;

function showUser(user) {
  signedOut.hidden = !!user;
  signedIn.hidden = !user;
  if (user) {
    $('#accountUserEmail').textContent = user.displayName ? `${user.displayName} (${user.email})` : user.email;
    $('#accountSyncStatus').textContent = 'Signed in with Firebase. Your account can be used on other devices.';
  }
}
function setMode(next) {
  mode = next;
  document.querySelectorAll('[data-auth-tab]').forEach(b => b.classList.toggle('active', b.dataset.authTab === mode));
  $('#authNameWrap').hidden = mode !== 'signup';
  $('#authPassword').autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
  submit.textContent = mode === 'signup' ? 'Create account' : 'Log in';
  status.textContent = mode === 'signup' ? 'Create your online MAHBY account.' : 'Enter your email and password.';
}
function configured() {
  return firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('PASTE_') &&
    firebaseConfig.projectId && !firebaseConfig.projectId.startsWith('PASTE_') &&
    firebaseConfig.appId && !firebaseConfig.appId.startsWith('PASTE_');
}

if (!configured()) {
  notice.textContent = 'Firebase is selected but not connected yet. Add your Firebase web app config in firebase-config.js, then enable Email/Password sign-in and create the Firestore database.';
  status.textContent = 'Setup required before online sign-up or login can work.';
  submit.disabled = true;
} else {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    notice.textContent = 'Firebase is configured. Online account sign-up and login are enabled.';
    onAuthStateChanged(auth, user => showUser(user));
    submit.disabled = false;
  } catch (error) {
    notice.textContent = 'Firebase could not start. Check firebase-config.js and your internet connection.';
    status.textContent = error.message;
    submit.disabled = true;
  }
}

document.querySelectorAll('[data-auth-tab]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.authTab)));
form?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!auth || !db) return;
  const email = $('#authEmail').value.trim().toLowerCase();
  const password = $('#authPassword').value;
  const name = $('#authName').value.trim();
  submit.disabled = true;
  status.textContent = mode === 'signup' ? 'Creating your online account…' : 'Signing in…';
  try {
    if (mode === 'signup') {
      if (!name) throw new Error('Please enter your name.');
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: name });
      await setDoc(doc(db, 'users', credential.user.uid), {
        displayName: name, email, createdAt: serverTimestamp(), updatedAt: serverTimestamp()
      }, { merge: true });
      showUser(credential.user);
      status.textContent = 'Your online MAHBY account has been created.';
    } else {
      const credential = await signInWithEmailAndPassword(auth, email, password);
      showUser(credential.user);
      status.textContent = 'You are signed in.';
    }
  } catch (error) {
    const messages = {
      'auth/email-already-in-use': 'This email already has an account. Choose Log in.',
      'auth/invalid-email': 'Enter a valid email address.',
      'auth/weak-password': 'Choose a password with at least 6 characters.',
      'auth/invalid-credential': 'Email or password is incorrect.',
      'auth/network-request-failed': 'Network error. Check your internet connection.'
    };
    status.textContent = messages[error.code] || error.message || 'Could not complete the request.';
  } finally { submit.disabled = false; }
});
$('#logoutBtn')?.addEventListener('click', async () => {
  if (!auth) return;
  try { await signOut(auth); showUser(null); status.textContent = 'You have logged out.'; }
  catch (error) { $('#accountSyncStatus').textContent = error.message; }
});
