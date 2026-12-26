(() => {
  const parts = [...document.querySelectorAll('[data-screen]')];
  const tabs = [...document.querySelectorAll('.tabbar a')];
  const extra = ['adhkar', 'hifz', 'planner', 'calendar', 'hadith', 'ruqyah', 'reciters', 'library', 'donate', 'names', 'account', 'settings', 'about'];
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

// 99 Names: one recording instead of the computer voice
(() => {
  const audio = Object.assign(document.createElement('audio'), { controls: true, preload: 'metadata', src: 'public/audio/99-names.mp3' });
  audio.style.width = '100%';
  const note = document.createElement('p');
  audio.addEventListener('error', () => { note.textContent = 'The recording has not been added yet.'; });
  document.querySelector('.names-toolbar').after(audio, note);
})();

// Read chapter by chapter: chapter list, then one chapter with Previous and Next
(() => {
  const select = document.getElementById('readerSurah');
  const list = document.getElementById('ayahList');
  const panel = document.querySelector('#read .reader-panel');
  const make = (tag, props) => Object.assign(document.createElement(tag), props);
  const chapters = make('div', { className: 'chapters' });
  const back = make('button', { type: 'button', textContent: '‹ All chapters', className: 'chapter-btn' });
  const title = make('h3', { className: 'chapter-title' });
  const nav = make('div', { className: 'chapter-nav' });
  const previous = make('button', { type: 'button', textContent: '‹ Previous', className: 'chapter-btn' });
  const next = make('button', { type: 'button', textContent: 'Next ›', className: 'chapter-btn' });
  nav.append(previous, next);
  panel.before(chapters, back);
  list.before(title);
  list.after(nav);
  const view = reading => {
    chapters.hidden = reading;
    panel.hidden = back.hidden = !reading;
  };
  const sync = () => {
    title.textContent = select.options[select.selectedIndex]?.textContent || '';
    previous.disabled = select.selectedIndex <= 0;
    next.disabled = select.selectedIndex >= select.options.length - 1;
  };
  const open = index => {
    select.selectedIndex = index;
    document.getElementById('ayahSearch').value = '';
    select.dispatchEvent(new Event('change'));
    view(true);
    list.scrollTop = 0;
  };
  const build = () => {
    chapters.replaceChildren(...[...select.options].map((o, i) => {
      const button = make('button', { type: 'button', textContent: o.textContent });
      button.addEventListener('click', () => open(i));
      return button;
    }));
    sync();
  };
  back.addEventListener('click', () => view(false));
  previous.addEventListener('click', () => open(select.selectedIndex - 1));
  next.addEventListener('click', () => open(select.selectedIndex + 1));
  select.addEventListener('change', () => { sync(); view(true); });
  new MutationObserver(build).observe(select, { childList: true });
  build();
  view(false);
})();

// Full-screen reading mode
(() => {
  const list = document.getElementById('ayahList');
  const title = document.querySelector('.chapter-title');
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'chapter-btn reading-toggle', textContent: 'Reading mode' });
  title.before(button);
  const set = on => {
    document.body.classList.toggle('reading', on);
    button.textContent = on ? '✕ Exit reading mode' : 'Reading mode';
    window.scrollTo(0, 0);
  };
  button.addEventListener('click', () => set(!document.body.classList.contains('reading')));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  window.addEventListener('hashchange', () => set(false));
  document.querySelector('.chapter-nav').addEventListener('click', () => { list.scrollTop = 0; window.scrollTo(0, 0); });
})();

// Mushaf pages (standard 604-page division), saved on the device after one download
(() => {
  const $ = id => document.getElementById(id);
  const spread = $('mushafSpread'), input = $('mushafPage'), status = $('mushafStatus');
  const wide = matchMedia('(min-width: 900px)');
  const digits = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  let pages = null, loading = false, page = 1;
  try { page = Number(localStorage.getItem('mahby-mushaf-page')) || 1; } catch {}
  const db = () => new Promise((ok, no) => {
    const r = indexedDB.open('mahby-mushaf', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('text');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const store = async value => {
    const t = (await db()).transaction('text', value ? 'readwrite' : 'readonly').objectStore('text');
    const r = value ? t.put(value, 'pages') : t.get('pages');
    return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  };
  async function load() {
    try { pages = await store(); } catch {}
    if (pages) return;
    status.textContent = 'Downloading the Mushaf once…';
    const response = await fetch('https://api.alquran.cloud/v1/quran/quran-uthmani');
    if (!response.ok) throw new Error();
    const all = {};
    for (const surah of (await response.json()).data.surahs)
      for (const a of surah.ayahs) (all[a.page] ||= []).push({ s: surah.number, name: surah.name, n: a.numberInSurah, t: a.text });
    pages = all;
    try { await store(all); } catch {}
  }
  const red = word => {
    const plain = word.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/ٱ/g, 'ا');
    return /^[وفبت]?(الله|لله|اللهم)$/.test(plain) || /^[وفبل]?رب(ك|كم|كما|هم|هما|ه|ها|نا|ي)?$/.test(plain);
  };
  const leaf = number => {
    const article = document.createElement('article');
    article.className = 'leaf';
    const body = document.createElement('div');
    body.className = 'leaf-text';
    for (const a of pages[number] || []) {
      if (a.n === 1) body.append(Object.assign(document.createElement('h4'), { textContent: a.name }));
      for (const word of a.t.trim().split(/\s+/)) {
        body.append(red(word) ? Object.assign(document.createElement('em'), { textContent: word }) : word, ' ');
      }
      body.append(Object.assign(document.createElement('span'), { className: 'rosette', textContent: digits(a.n) }), ' ');
    }
    article.append(body, Object.assign(document.createElement('footer'), { textContent: digits(number) }));
    return article;
  };
  const step = () => wide.matches ? 2 : 1;
  async function draw() {
    if (location.hash !== '#mushaf') return;
    if (!pages) {
      if (loading) return;
      loading = true;
      try { await load(); status.textContent = ''; }
      catch { status.textContent = 'Connect to the internet and open this page again.'; return; }
      finally { loading = false; }
    }
    page = Math.min(604, Math.max(1, page));
    const first = wide.matches ? page - ((page - 1) % 2) : page;
    spread.replaceChildren(...(wide.matches ? [leaf(first), leaf(first + 1)] : [leaf(first)]));
    input.value = page;
    try { localStorage.setItem('mahby-mushaf-page', page); } catch {}
  }
  const turn = n => { page += n * step(); draw(); window.scrollTo(0, 0); };
  $('mushafNext').addEventListener('click', () => turn(1));
  $('mushafBack').addEventListener('click', () => turn(-1));
  input.addEventListener('change', () => { page = Number(input.value) || 1; draw(); });
  document.addEventListener('keydown', e => {
    if (location.hash !== '#mushaf' || e.target === input) return;
    if (e.key === 'ArrowLeft') turn(1);
    if (e.key === 'ArrowRight') turn(-1);
  });
  wide.addEventListener('change', draw);
  window.addEventListener('hashchange', draw);
  draw();
})();

// English meanings (Saheeh International, from AlQuran Cloud), saved after one download
(() => {
  let meanings = null;
  const db = () => new Promise((ok, no) => {
    const r = indexedDB.open('mahby-mushaf', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('text');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  const store = async value => {
    const t = (await db()).transaction('text', value ? 'readwrite' : 'readonly').objectStore('text');
    const r = value ? t.put(value, 'meaning') : t.get('meaning');
    return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  };
  async function load() {
    try { meanings ||= await store(); } catch {}
    if (meanings) return;
    const response = await fetch('https://api.alquran.cloud/v1/quran/en.sahih');
    if (!response.ok) throw new Error();
    meanings = {};
    for (const surah of (await response.json()).data.surahs)
      meanings[surah.number] = surah.ayahs.map(a => ({ n: a.numberInSurah, t: a.text, page: a.page }));
    try { await store(meanings); } catch {}
  }
  const select = document.getElementById('readerSurah');
  const pageInput = document.getElementById('mushafPage');
  const spread = document.getElementById('mushafSpread');
  function add(after, verses, watch) {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'chapter-btn meaning-btn', textContent: 'Show meaning' });
    const box = Object.assign(document.createElement('div'), { className: 'meanings', hidden: true });
    after.after(button, box);
    let open = false;
    const draw = async () => {
      box.hidden = !open;
      button.textContent = open ? 'Hide meaning' : 'Show meaning';
      if (!open) return;
      if (!meanings) box.textContent = 'Loading meanings…';
      try { await load(); } catch { box.textContent = 'Connect to the internet once to download the meanings.'; return; }
      box.replaceChildren(...verses().map(v => {
        const line = document.createElement('p');
        line.textContent = `${v.s}:${v.n}  ${v.t}`;
        return line;
      }));
    };
    button.addEventListener('click', () => { open = !open; draw(); });
    watch(draw);
  }
  add(document.getElementById('ayahList'),
    () => { const s = select.selectedIndex + 1; return (meanings[s] || []).map(v => ({ ...v, s })); },
    draw => select.addEventListener('change', draw));
  add(spread,
    () => {
      const shown = [...spread.querySelectorAll('.leaf footer')].map(f => Number(f.textContent.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))));
      return Object.entries(meanings).flatMap(([s, list]) => list.filter(v => shown.includes(v.page)).map(v => ({ ...v, s })));
    },
    draw => new MutationObserver(draw).observe(spread, { childList: true }));
})();

// Verse audio with repeat, adhkar, hifz tracker, khatm planner, Hijri calendar
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const surahs = $('readerSurah');

  const bar = el('div', { className: 'panel verse-audio' });
  bar.innerHTML = '<label>Verse<input type="number" min="1" value="1"></label><label>Repeat<select><option>1</option><option>3</option><option>5</option><option>10</option></select></label><button type="button" class="chapter-btn">▶ Play verse</button><audio controls></audio><small role="status"></small>';
  $('ayahList').before(bar);
  const [verse, times] = bar.querySelectorAll('input,select');
  const audio = bar.querySelector('audio'), note = bar.querySelector('small');
  let left = 0;
  bar.querySelector('button').addEventListener('click', () => {
    const pad = n => String(n).padStart(3, '0');
    note.textContent = '';
    left = Number(times.value);
    audio.src = `https://everyayah.com/data/Alafasy_128kbps/${pad(surahs.selectedIndex + 1)}${pad(verse.value)}.mp3`;
    audio.play().catch(() => { note.textContent = 'Could not play. Check the verse number and your internet.'; });
  });
  audio.addEventListener('ended', () => { if (--left > 0) audio.play(); });
  surahs.addEventListener('change', () => { audio.pause(); verse.value = 1; });
  window.addEventListener('hashchange', () => audio.pause());

  const quls = [...document.querySelectorAll('#ruqyah .text-card .ar')].slice(1, 5).map(p => p.textContent);
  const adhkar = [
    ...quls.map((t, i) => [t, i ? 3 : 1]),
    ['اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', 1],
    ['بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', 3],
    ['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 100]
  ];
  $('adhkarBody').append(el('p', { textContent: 'Morning and evening. Tap the button for each recitation.' }));
  adhkar.forEach(([text, total]) => {
    let done = 0;
    const card = el('article', { className: 'panel text-card' });
    const button = el('button', { type: 'button', className: 'chapter-btn', textContent: `0 / ${total}` });
    button.addEventListener('click', () => { done = done >= total ? 0 : done + 1; button.textContent = `${done} / ${total}${done === total ? ' ✓' : ''}`; });
    card.append(el('p', { className: 'ar', dir: 'rtl', lang: 'ar', textContent: text }), button);
    $('adhkarBody').append(card);
  });

  const states = ['Not started', 'Memorising', 'Revising', 'Done ✓'];
  const hifz = read('mahby-hifz', {});
  const drawHifz = () => $('hifzBody').replaceChildren(...[...surahs.options].map((o, i) => {
    const button = el('button', { type: 'button', className: 'chapter-btn hifz-row', textContent: `${o.textContent}: ${states[hifz[i] || 0]}` });
    button.addEventListener('click', () => {
      hifz[i] = ((hifz[i] || 0) + 1) % 4;
      button.textContent = `${o.textContent}: ${states[hifz[i]]}`;
      write('mahby-hifz', hifz);
    });
    return button;
  }));
  new MutationObserver(drawHifz).observe(surahs, { childList: true });
  drawHifz();

  $('plannerBody').innerHTML = '<div class="panel"><label>Days to finish<input type="number" min="1" max="604" value="30"></label><label>Current Mushaf page<input type="number" min="1" max="604" value="1"></label><p></p></div>';
  const [days, at] = $('plannerBody').querySelectorAll('input');
  const plan = read('mahby-plan', {});
  days.value = plan.days || 30;
  at.value = plan.page || 1;
  const calculate = () => {
    const d = Math.max(1, Number(days.value) || 1), p = Math.min(604, Math.max(1, Number(at.value) || 1));
    $('plannerBody').querySelector('p').textContent = `Read ${Math.ceil((605 - p) / d)} pages a day to finish in ${d} days.`;
    write('mahby-plan', { days: d, page: p });
  };
  days.addEventListener('input', calculate);
  at.addEventListener('input', calculate);
  calculate();

  const long = new Intl.DateTimeFormat('en-GB-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' });
  const short = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric' });
  const find = (month, day) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    for (let i = 0; i < 400; i++, date.setDate(date.getDate() + 1)) {
      const parts = Object.fromEntries(short.formatToParts(date).map(x => [x.type, x.value]));
      if (Number(parts.month) === month && Number(parts.day) === day) return date.toDateString();
    }
    return 'Not found';
  };
  $('calendarBody').append(...[`Today: ${long.format(new Date())}`, `Ramadan begins: ${find(9, 1)}`, `Eid al-Fitr: ${find(10, 1)}`, `Eid al-Adha: ${find(12, 10)}`, 'Calculated dates (Umm al-Qura). Follow your local moon-sighting announcement.'].map(t => el('p', { textContent: t })));
})();
