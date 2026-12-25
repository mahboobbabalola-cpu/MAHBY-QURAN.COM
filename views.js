(() => {
  const parts = [...document.querySelectorAll('[data-screen]')];
  const tabs = [...document.querySelectorAll('.tabbar a')];
  const extra = ['hadith', 'ruqyah', 'reciters', 'library', 'donate', 'names', 'account', 'settings', 'about'];
  function show() {
    const target = document.getElementById(location.hash.slice(1));
    const name = target?.dataset.screen || 'home';
    parts.forEach(p => p.classList.toggle('screen-off', p.dataset.screen !== name));
    tabs.forEach(t => {
      const on = t.dataset.tab === name || (t.dataset.tab === 'more' && extra.includes(name));
      t.classList.toggle('on', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
  window.addEventListener('hashchange', show);
  show();
})();

// Pin a favourite Surah to the top of Home
(() => {
  const select = document.getElementById('readerSurah');
  const actions = document.querySelector('#read .player-actions');
  const home = document.querySelector('.home-shortcuts');
  const button = document.createElement('button');
  button.type = 'button';
  const card = document.createElement('a');
  card.className = 'shortcut-card';
  card.href = '#read';
  card.innerHTML = '<span class="shortcut-icon">★</span><span><strong>Pinned Surah</strong><small></small></span><b>›</b>';
  actions.append(button);
  home.prepend(card);
  let pinned = null;
  try { pinned = localStorage.getItem('mahby-pinned-surah'); } catch {}
  const option = () => [...select.options].find(o => o.value === pinned);
  function draw() {
    card.hidden = !option();
    card.style.display = card.hidden ? 'none' : '';
    card.querySelector('small').textContent = option()?.textContent || '';
    button.textContent = select.value === pinned ? 'Unpin this Surah' : 'Pin this Surah';
  }
  button.addEventListener('click', () => {
    pinned = select.value === pinned ? null : select.value;
    try {
      if (pinned) localStorage.setItem('mahby-pinned-surah', pinned);
      else localStorage.removeItem('mahby-pinned-surah');
    } catch {}
    draw();
  });
  card.addEventListener('click', () => {
    select.value = pinned;
    select.dispatchEvent(new Event('change'));
  });
  select.addEventListener('change', draw);
  new MutationObserver(draw).observe(select, { childList: true });
  draw();
})();

// Reciters: search and tap a picture to choose
(() => {
  const gallery = document.getElementById('reciterGallery');
  const select = document.getElementById('reciterSelect');
  const search = Object.assign(document.createElement('input'), { type: 'search', placeholder: 'Search reciters', className: 'extra-input' });
  search.setAttribute('aria-label', 'Search reciters');
  gallery.before(search);
  const cards = () => gallery.querySelectorAll('.reciter-card');
  const filter = () => cards().forEach(c => {
    c.style.display = c.querySelector('h3').textContent.toLowerCase().includes(search.value.toLowerCase()) ? '' : 'none';
    c.tabIndex = 0;
  });
  function choose(event) {
    const card = event.target.closest('.reciter-card');
    if (!card || event.target.closest('a')) return;
    const name = card.querySelector('h3').textContent.trim();
    const option = [...select.options].find(o => o.textContent.trim().startsWith(name));
    if (!option) return;
    select.value = option.value;
    select.dispatchEvent(new Event('change'));
    location.hash = 'listen';
  }
  gallery.addEventListener('click', choose);
  gallery.addEventListener('keydown', e => { if (e.key === 'Enter') choose(e); });
  search.addEventListener('input', filter);
  new MutationObserver(filter).observe(gallery, { childList: true });
  filter();
})();

// Play the next Surah automatically
(() => {
  const player = document.getElementById('quranPlayer');
  const surah = document.getElementById('surahSelect');
  player.addEventListener('ended', () => {
    if (surah.selectedIndex >= surah.options.length - 1) return;
    surah.selectedIndex += 1;
    surah.dispatchEvent(new Event('change'));
    document.getElementById('playQuranBtn').click();
  });
})();

// Continue reading, and a tasbih counter
(() => {
  const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const select = document.getElementById('readerSurah');
  const link = Object.assign(document.createElement('a'), { className: 'shortcut-card quran-shortcut', href: '#read' });
  link.innerHTML = '<span class="shortcut-icon">↺</span><span><strong>Continue reading</strong><small></small></span>';
  document.querySelector('.home-shortcuts').prepend(link);
  function draw() {
    const option = [...select.options].find(o => o.value === read('mahby-last-surah'));
    link.style.display = option ? '' : 'none';
    link.querySelector('small').textContent = option?.textContent || '';
  }
  select.addEventListener('change', () => { write('mahby-last-surah', select.value); draw(); });
  link.addEventListener('click', () => {
    select.value = read('mahby-last-surah');
    select.dispatchEvent(new Event('change'));
  });
  new MutationObserver(draw).observe(select, { childList: true });
  draw();

  const box = document.createElement('div');
  box.className = 'panel tasbih';
  box.innerHTML = '<h3>Tasbih counter</h3><output></output><div class="player-actions"><button type="button" class="gold-btn">Count</button><button type="button">Reset</button></div>';
  document.getElementById('names').append(box);
  const out = box.querySelector('output');
  const [count, reset] = box.querySelectorAll('button');
  let total = Number(read('mahby-tasbih')) || 0;
  const set = n => { total = n; out.textContent = n; write('mahby-tasbih', n); };
  count.addEventListener('click', () => set(total + 1));
  reset.addEventListener('click', () => set(0));
  set(total);
})();

// Verse bookmarks: tap a verse to save or remove it
(() => {
  const select = document.getElementById('readerSurah');
  const list = document.getElementById('ayahList');
  let marks = [];
  try { marks = JSON.parse(localStorage.getItem('mahby-bookmarks')) || []; } catch {}
  const box = document.createElement('div');
  box.className = 'panel extra-box';
  document.querySelector('#library .tools').before(box);
  const number = a => a.querySelector('.ayah-number').textContent;
  const paint = () => list.querySelectorAll('.ayah').forEach(a =>
    a.classList.toggle('marked', marks.some(m => m.s === select.value && m.n === number(a))));
  function draw() {
    box.innerHTML = '<h3>Bookmarked verses</h3>' + (marks.length ? '' : '<p>Tap a verse in the Quran to bookmark it.</p>');
    marks.forEach(m => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${[...select.options].find(o => o.value === m.s)?.textContent || 'Surah ' + m.s}, verse ${m.n}`;
      b.addEventListener('click', () => {
        document.getElementById('ayahSearch').value = '';
        select.value = m.s;
        select.dispatchEvent(new Event('change'));
        location.hash = 'read';
        setTimeout(() => [...list.querySelectorAll('.ayah')].find(a => number(a) === m.n)?.scrollIntoView({ block: 'center' }), 100);
      });
      box.append(b);
    });
    paint();
  }
  list.addEventListener('click', e => {
    const ayah = e.target.closest('.ayah');
    if (!ayah) return;
    const s = select.value, n = number(ayah);
    const i = marks.findIndex(m => m.s === s && m.n === n);
    if (i < 0) marks.push({ s, n }); else marks.splice(i, 1);
    try { localStorage.setItem('mahby-bookmarks', JSON.stringify(marks)); } catch {}
    draw();
  });
  new MutationObserver(paint).observe(list, { childList: true });
  new MutationObserver(draw).observe(select, { childList: true });
  draw();
})();

// Sleep timer for recitations
(() => {
  const player = document.getElementById('quranPlayer');
  const label = document.createElement('label');
  label.innerHTML = 'Sleep timer<select><option value="0">Off</option><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">60 minutes</option></select>';
  player.before(label);
  let timer;
  label.querySelector('select').addEventListener('change', e => {
    clearTimeout(timer);
    const minutes = Number(e.target.value);
    if (minutes) timer = setTimeout(() => { player.pause(); e.target.value = '0'; }, minutes * 60000);
  });
})();

// Qibla direction from the device location
(() => {
  const box = document.createElement('div');
  box.className = 'panel extra-box';
  box.innerHTML = '<h3>Qibla direction</h3><button type="button">Find Qibla</button><p role="status">Uses your location.</p>';
  document.querySelector('#prayer .panel').before(box);
  const text = box.querySelector('p');
  const rad = d => d * Math.PI / 180;
  box.querySelector('button').addEventListener('click', () => {
    if (!navigator.geolocation) { text.textContent = 'This browser cannot get your location.'; return; }
    text.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const lat = rad(coords.latitude), d = rad(39.8262 - coords.longitude), k = rad(21.4225);
      const angle = Math.atan2(Math.sin(d), Math.cos(lat) * Math.tan(k) - Math.sin(lat) * Math.cos(d)) * 180 / Math.PI;
      text.textContent = `Face ${Math.round((angle + 360) % 360)}° clockwise from true north.`;
    }, () => { text.textContent = 'Allow location access, then try again.'; });
  });
})();

// Donations: paste your own payment page link (https) between the quotes
const DONATION_LINK = '';
(() => {
  if (DONATION_LINK.startsWith('https://')) {
    const link = document.getElementById('donateLink');
    link.href = DONATION_LINK;
    link.hidden = false;
    document.getElementById('donateStatus').textContent = 'You will finish your gift on a secure payment page.';
  }
  const share = document.getElementById('shareBtn');
  share.addEventListener('click', async () => {
    const url = location.href.split('#')[0];
    try {
      if (navigator.share) await navigator.share({ title: 'MAHBY QURAN', url });
      else { await navigator.clipboard.writeText(url); share.textContent = 'Link copied'; }
    } catch {}
  });
})();

// Bank transfer option: type your details between the quotes (shown to everyone who opens Donate)
const BANK_DETAILS = '';
if (BANK_DETAILS) {
  const line = document.getElementById('donateStatus');
  line.textContent = 'Bank transfer: ' + BANK_DETAILS;
}

// OPay donation account. Type the account name exactly as OPay shows it.
const ACCOUNT_NAME = 'Ruqqayah Babalola';
(() => {
  const number = '7026690489';
  const status = document.getElementById('donateStatus');
  status.textContent = 'Send ₦1,000 or more by bank transfer:';
  const box = document.createElement('div');
  box.innerHTML = '<p>Bank: <strong>OPay</strong></p><p>Account number: <strong></strong></p><p class="who"></p><p>Suggested amount: <b>₦1,000</b></p><p>Before you send, check that the name your banking app shows matches the account name above.</p><button type="button" class="gold-btn">Copy account number</button>';
  box.querySelectorAll('strong')[1].textContent = number;
  if (ACCOUNT_NAME) box.querySelector('.who').textContent = 'Account name: ' + ACCOUNT_NAME;
  status.after(box);
  const button = box.querySelector('button');
  button.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(number); button.textContent = 'Copied'; }
    catch { button.textContent = 'Press and hold the number to copy'; }
  });
})();

// Pay with OPay: copies the number and shows the steps (the donor sends from their own OPay app)
(() => {
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Pay with OPay', className: 'gold-btn' });
  const steps = document.createElement('p');
  steps.setAttribute('role', 'status');
  document.getElementById('donateStatus').before(button, steps);
  button.addEventListener('click', async () => {
    let copied = true;
    try { await navigator.clipboard.writeText('7026690489'); } catch { copied = false; }
    steps.textContent = (copied ? 'Number copied. ' : 'Copy 7026690489. ') + 'Open your OPay app, send to an OPay account, enter the number, check the name is Ruqqayah Babalola, then send ₦1,000 or more.';
  });
})();

// Record deck: spins while a recitation plays
(() => {
  const player = document.getElementById('quranPlayer');
  const surah = document.getElementById('surahSelect');
  const deck = document.createElement('div');
  deck.className = 'deck';
  deck.innerHTML = '<div class="deck-disc"><span>MAHBY<br>QURAN</span></div><div class="player-actions" style="justify-content:center"><button type="button" aria-label="Previous Surah">⏮</button><button type="button" aria-label="Back 10 seconds">−10s</button><button type="button" class="gold-btn" aria-label="Play or pause">▶</button><button type="button" aria-label="Forward 10 seconds">+10s</button><button type="button" aria-label="Next Surah">⏭</button></div>';
  player.before(deck);
  const [previous, back, play, forward, next] = deck.querySelectorAll('button');
  const load = () => document.getElementById('playQuranBtn').click();
  const step = n => {
    const i = surah.selectedIndex + n;
    if (i < 0 || i >= surah.options.length) return;
    surah.selectedIndex = i;
    surah.dispatchEvent(new Event('change'));
    load();
  };
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  back.addEventListener('click', () => { player.currentTime = Math.max(0, player.currentTime - 10); });
  forward.addEventListener('click', () => { player.currentTime += 10; });
  play.addEventListener('click', () => {
    if (!player.paused) player.pause();
    else if (player.getAttribute('src')) player.play().catch(() => {});
    else load();
  });
  const sync = () => {
    deck.classList.toggle('playing', !player.paused);
    play.textContent = player.paused ? '▶' : '❚❚';
  };
  ['play', 'pause', 'ended', 'emptied'].forEach(e => player.addEventListener(e, sync));
})();

// Sponsor advert on Home. Change the text and add the advertiser's https link.
const AD_TEXT = 'Your advert here';
const AD_LINK = '';
(() => {
  const ad = document.createElement(AD_LINK.startsWith('https://') ? 'a' : 'div');
  if (ad.tagName === 'A') { ad.href = AD_LINK; ad.target = '_blank'; ad.rel = 'noopener sponsored'; }
  ad.className = 'ad-box';
  const label = Object.assign(document.createElement('small'), { textContent: 'Advertisement' });
  const text = Object.assign(document.createElement('strong'), { textContent: AD_TEXT });
  ad.append(label, text);
  document.querySelector('.home-shortcuts').append(ad);
})();

// Show the advert video in the advert space instead of the text
(() => {
  const ad = document.querySelector('.ad-box');
  const video = Object.assign(document.createElement('video'), { src: 'mahby-quran-advert.mp4', muted: true, loop: true, autoplay: true, controls: true, playsInline: true });
  video.style.cssText = 'width:100%;max-width:280px;border-radius:12px';
  video.setAttribute('aria-label', 'MAHBY QURAN advert');
  ad.querySelector('strong').replaceWith(video);
})();

// Background alarms: export the saved prayer times to the phone's calendar
(() => {
  const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Add prayer alarms to calendar', className: 'gold-btn' });
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  const box = document.createElement('div');
  box.className = 'panel extra-box';
  box.append(button, note);
  document.querySelector('#prayer .prayer-panel').before(box);
  button.addEventListener('click', () => {
    const key = 'mahby-times-' + document.getElementById('prayerCity').value.trim().toLowerCase() + '|' + document.getElementById('prayerCountry').value.trim().toLowerCase();
    let days = {};
    try { days = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
    const stamp = d => d.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const events = [];
    for (const [date, day] of Object.entries(days)) {
      const [d, m, y] = date.split('-').map(Number);
      for (const name of ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
        if (!day.timings[name]) continue;
        const [h, min] = day.timings[name].split(':').map(Number);
        const start = new Date(y, m - 1, d, h, min);
        if (start < new Date()) continue;
        events.push('BEGIN:VEVENT', `UID:${date}-${name}@mahbyquran`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, 'DURATION:PT10M', `SUMMARY:${name} prayer`,
          'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${name} prayer`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
      }
    }
    if (!events.length) { note.textContent = 'Tap "Get prayer times" while online first.'; return; }
    const file = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MAHBY QURAN//EN', ...events, 'END:VCALENDAR'].join('\r\n');
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([file], { type: 'text/calendar' })), download: 'prayer-alarms.ics' });
    link.click();
    note.textContent = 'Open prayer-alarms.ics and add the events to your calendar.';
  });
})();

// Home: next prayer at a glance
(() => {
  const card = Object.assign(document.createElement('a'), { className: 'next-prayer', href: '#prayer' });
  document.querySelector('.hero').replaceWith(card);
  card.id = 'home';
  card.dataset.screen = 'home';
  const draw = () => {
    const now = new Date();
    const time = now.toTimeString().slice(0, 5);
    const next = [...document.querySelectorAll('.prayer-time-card')]
      .map(c => ({ name: c.querySelector('strong').textContent, at: c.querySelector('b').textContent.slice(0, 5) }))
      .find(p => p.name !== 'Sunrise' && p.at > time);
    card.innerHTML = '<small>Assalamu alaikum</small><strong></strong><span></span>';
    card.querySelector('strong').textContent = next ? `${next.name} · ${next.at}` : 'Prayer times';
    card.querySelector('span').textContent = next ? 'Next prayer in ' + document.getElementById('prayerCity').value : 'Tap to view today’s timetable';
    card.classList.toggle('screen-off', !['', '#home'].includes(location.hash));
  };
  new MutationObserver(draw).observe(document.getElementById('prayerTimesGrid'), { childList: true });
  window.addEventListener('hashchange', () => { if (['', '#home'].includes(location.hash)) draw(); else card.classList.add('screen-off'); });
  setInterval(draw, 60000);
  draw();
})();

// Qibla clock dial
(() => {
  const text = [...document.querySelectorAll('#prayer .extra-box p')].find(p => p.textContent === 'Uses your location.');
  if (!text) return;
  let marks = '';
  for (let h = 1; h <= 12; h++) {
    const a = h * Math.PI / 6;
    marks += `<text x="${100 + 78 * Math.sin(a)}" y="${105 - 78 * Math.cos(a)}">${h}</text>`;
  }
  const dial = document.createElement('div');
  dial.innerHTML = `<svg viewBox="0 0 200 200" class="qibla-clock" role="img" aria-label="Qibla clock dial"><circle cx="100" cy="100" r="96"/>${marks}<text x="100" y="45">N</text><g class="hand" hidden><path d="M100 36L109 100H91Z"/><text x="100" y="30">🕋</text></g><circle cx="100" cy="100" r="6" class="pin"/></svg>`;
  text.before(dial);
  const hand = dial.querySelector('.hand');
  new MutationObserver(() => {
    const degrees = text.textContent.match(/(\d+)°/);
    if (!degrees) return;
    const angle = Number(degrees[1]);
    hand.removeAttribute('hidden');
    hand.setAttribute('transform', `rotate(${angle} 100 100)`);
    const minutes = Math.round(angle * 2 / 15) * 15;
    const clock = `${Math.floor(minutes / 60) || 12}:${String(minutes % 60).padStart(2, '0')}`;
    const line = `With 12 pointing to true north, face ${clock} (${angle}°).`;
    if (!text.textContent.includes(line)) text.textContent = line;
  }).observe(text, { childList: true });
})();

// Normal audio players: real recordings only, no computer voice
(() => {
  const base = 'https://cdn.islamic.network/quran/';
  const surah = n => `${base}audio-surah/128/ar.alafasy/${n}.mp3`;
  const quran = [surah(1), base + 'audio/128/ar.alafasy/262.mp3', surah(112), surah(113), surah(114)];
  const add = (card, src, missing) => {
    const audio = Object.assign(document.createElement('audio'), { controls: true, preload: 'none', src });
    audio.style.width = '100%';
    const note = document.createElement('small');
    audio.addEventListener('error', () => { note.textContent = missing; });
    audio.addEventListener('play', () => document.querySelectorAll('audio').forEach(a => { if (a !== audio) a.pause(); }));
    card.append(audio, note);
  };
  document.querySelectorAll('#ruqyah .text-card').forEach((card, i) =>
    add(card, quran[i] || `public/audio/dua-${i - quran.length + 1}.mp3`, i < quran.length ? 'Connect to the internet to listen.' : 'No recording added yet.'));
  document.querySelectorAll('#hadith .text-card').forEach((card, i) =>
    add(card, `public/audio/hadith-${i + 1}.mp3`, 'No recording added yet.'));
})();

// 99 Names: one recording instead of the computer voice
(() => {
  const audio = Object.assign(document.createElement('audio'), { controls: true, preload: 'metadata', src: 'public/audio/99-names.mp3' });
  audio.style.width = '100%';
  const note = document.createElement('p');
  audio.addEventListener('error', () => { note.textContent = 'The recording has not been added yet.'; });
  document.querySelector('.names-toolbar').after(audio, note);
})();
