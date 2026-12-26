const DB_NAME="mahby-quran-db",STORE="resources";let db,items=[],filter="all",urls=[];
const $=s=>document.querySelector(s), form=$("#uploadForm"),category=$("#category"),file=$("#file"),grid=$("#grid");
const types={pdf:".pdf",audio:".mp3,.wav,.ogg,.m4a,.aac,.webm",image:".jpg,.jpeg,.png,.webp,.gif"};
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,3);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE,{keyPath:"id"});if(!d.objectStoreNames.contains("offlineAudio")){const a=d.createObjectStore("offlineAudio",{keyPath:"key"});a.createIndex("reciterId","reciterId");}if(!d.objectStoreNames.contains("quranText"))d.createObjectStore("quranText",{keyPath:"id"});if(!d.objectStoreNames.contains("reciterList"))d.createObjectStore("reciterList",{keyPath:"id"});if(!d.objectStoreNames.contains("adhanAudio"))d.createObjectStore("adhanAudio",{keyPath:"id"});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function transaction(mode,action){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE);let req=action(store);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function refresh(){items=await transaction("readonly",s=>s.getAll());render();}
function render(){urls.forEach(URL.revokeObjectURL);urls=[];const q=$("#search").value.toLowerCase().trim();const shown=items.filter(x=>(filter==="all"||x.category===filter)&&x.title.toLowerCase().includes(q));if(!shown.length){grid.innerHTML='<p class="empty">No matching resources. Upload a PDF, audio recitation or Quran image to begin.</p>';return;}grid.innerHTML=shown.map(x=>{const u=URL.createObjectURL(x.blob);urls.push(u);const visual=x.category==="image"?`<img src="${u}" alt="${esc(x.title)}">`:x.category==="pdf"?"▤":"♫";return `<article class="card"><div class="preview">${visual}</div><div class="info"><span class="type">${x.category}</span><h3>${esc(x.title)}</h3>${x.category==="audio"?`<audio controls preload="metadata" src="${u}"></audio>`:""}<div class="actions"><a href="${u}" ${x.category==="image"?"target=_blank rel=noopener":"download"}>Open / save</a><button data-delete="${x.id}">Delete</button></div></div></article>`;}).join("");}
category.addEventListener("change",()=>{file.accept=types[category.value];file.value="";$("#fileLabel").textContent="Choose a file";});file.accept=types.pdf;
file.addEventListener("change",()=>$("#fileLabel").textContent=file.files[0]?.name||"Choose a file");
form.addEventListener("submit",async e=>{e.preventDefault();const f=file.files[0],title=$("#title").value.trim(),cat=category.value;if(!f||!title)return;if(f.size>30*1024*1024){$("#status").textContent="Please choose a file smaller than 30 MB.";return;}const ext=f.name.split(".").pop().toLowerCase();const valid={pdf:["pdf"],audio:["mp3","wav","ogg","m4a","aac","webm"],image:["jpg","jpeg","png","webp","gif"]};if(!valid[cat].includes(ext)){ $("#status").textContent="That file extension does not match the selected resource type.";return;}try{await transaction("readwrite",s=>s.add({id:Date.now()+Math.random(),title,category:cat,blob:f,filename:f.name,createdAt:new Date().toISOString()}));form.reset();file.accept=types.pdf;$("#fileLabel").textContent="Choose a file";$("#status").textContent="Saved in this browser on this device.";await refresh();}catch(err){$("#status").textContent="Could not save the file. Check available browser storage.";console.error(err);}});
grid.addEventListener("click",async e=>{const b=e.target.closest("[data-delete]");if(!b)return;if(!confirm("Delete this resource?"))return;await transaction("readwrite",s=>s.delete(Number(b.dataset.delete)));await refresh();});
$("#search").addEventListener("input",render);document.querySelectorAll("[data-filter]").forEach(b=>b.addEventListener("click",()=>{filter=b.dataset.filter;document.querySelectorAll("[data-filter]").forEach(x=>x.classList.toggle("active",x===b));render();}));
let promptEvent;window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;$("#installBtn").hidden=false;});$("#installBtn").addEventListener("click",async()=>{if(promptEvent){promptEvent.prompt();await promptEvent.userChoice;promptEvent=null;$("#installBtn").hidden=true;}});
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("service-worker.js").catch(console.error));
openDB().then(async d=>{db=d;await refresh();await refreshAdhanAudio();await loadReciters();updateOfflineCount().catch(console.warn);loadQuranText().then(renderAyahs).catch(()=>{});}).catch(err=>{grid.innerHTML='<p class="empty">This browser could not open local storage. Try a current version of Chrome, Edge or Safari.</p>';console.error(err);});


// Quran reader + reciter library. Audio packs are stored locally in IndexedDB for offline playback.
const reciterSelect=$("#reciterSelect"),surahSelect=$("#surahSelect"),quranPlayer=$("#quranPlayer"),audioStatus=$("#audioStatus");
const readerSurah=$("#readerSurah"),ayahList=$("#ayahList"),textStatus=$("#textStatus"),downloadProgress=$("#downloadProgress");
const surahs=["Al-Fatihah","Al-Baqarah","Aal-Imran","An-Nisa","Al-Ma'idah","Al-An'am","Al-A'raf","Al-Anfal","At-Tawbah","Yunus","Hud","Yusuf","Ar-Ra'd","Ibrahim","Al-Hijr","An-Nahl","Al-Isra","Al-Kahf","Maryam","Ta-Ha","Al-Anbiya","Al-Hajj","Al-Mu'minun","An-Nur","Al-Furqan","Ash-Shu'ara","An-Naml","Al-Qasas","Al-Ankabut","Ar-Rum","Luqman","As-Sajdah","Al-Ahzab","Saba","Fatir","Ya-Sin","As-Saffat","Sad","Az-Zumar","Ghafir","Fussilat","Ash-Shura","Az-Zukhruf","Ad-Dukhan","Al-Jathiyah","Al-Ahqaf","Muhammad","Al-Fath","Al-Hujurat","Qaf","Adh-Dhariyat","At-Tur","An-Najm","Al-Qamar","Ar-Rahman","Al-Waqi'ah","Al-Hadid","Al-Mujadilah","Al-Hashr","Al-Mumtahanah","As-Saff","Al-Jumu'ah","Al-Munafiqun","At-Taghabun","At-Talaq","At-Tahrim","Al-Mulk","Al-Qalam","Al-Haqqah","Al-Ma'arij","Nuh","Al-Jinn","Al-Muzzammil","Al-Muddaththir","Al-Qiyamah","Al-Insan","Al-Mursalat","An-Naba","An-Nazi'at","Abasa","At-Takwir","Al-Infitar","Al-Mutaffifin","Al-Inshiqaq","Al-Buruj","At-Tariq","Al-A'la","Al-Ghashiyah","Al-Fajr","Al-Balad","Ash-Shams","Al-Layl","Ad-Duha","Ash-Sharh","At-Tin","Al-Alaq","Al-Qadr","Al-Bayyinah","Az-Zalzalah","Al-Adiyat","Al-Qari'ah","At-Takathur","Al-Asr","Al-Humazah","Al-Fil","Quraysh","Al-Ma'un","Al-Kawthar","Al-Kafirun","An-Nasr","Al-Masad","Al-Ikhlas","Al-Falaq","An-Nas"];
function fillSurahMenu(select){surahs.forEach((name,i)=>{const o=document.createElement("option");o.value=String(i+1);o.textContent=`${i+1}. ${name}`;select.append(o);});}
fillSurahMenu(surahSelect);fillSurahMenu(readerSurah);
let reciterOptions=[];
// Publicly reusable portraits from Wikimedia Commons. Names without a freely licensed
// portrait are shown with initials rather than an invented or unlicensed photograph.
const reciterPortraits=[
 {match:["abdul bari ath-thubaity","abdulbari"],file:"Abdulbari_ath-Thubaity_delivering_sermon_at_Prophet's_Mosque_Medina.jpg",credit:"Wikimedia Commons · CC BY-SA 4.0"},
 {match:["abdul basit","abdulbaset"],file:"Abdul_Basit_Abd_us-Samad_in_South_Africa_in_1966_(3)_(cropped).jpg",credit:"Wikimedia Commons · Public domain"},
 {match:["abdullah al-matrood","al matrood"],file:"Abdullah_Al_Matroud.jpg",credit:"Wikimedia Commons · CC BY-SA 4.0"},
 {match:["abdullah awad al-juhani","al-juhani"],file:"Abdullah_Al_Juhany_(Cropped).png",credit:"Wikimedia Commons · CC BY-SA 4.0"},
 {match:["sudais"],file:"Abdul-Rahman_Al-Sudais_(Cropped,_2011).jpg",credit:"Wikimedia Commons · GODL-India"},
 {match:["adel al-kalbani","kalbani"],file:"Kalbani.jpg",credit:"Wikimedia Commons · CC BY-SA 3.0"},
 {match:["ahmed ibn ali al-ajamy","ahmad al-ajmi","al-ajamy"],file:"Ahmad_bin_Ali_Al-Ajmi.png",credit:"Wikimedia Commons · CC BY-SA 3.0"},
 {match:["ali al-hudhaifi","al-hudhaifi"],file:"Huthaify.jpg",credit:"Wikimedia Commons · CC BY-SA 4.0"},
 {match:["ali jaber"],file:"الشيخ_علي_جابر.png",credit:"Wikimedia Commons · CC0"},
 {match:["bandar baleela"],file:"Bandar_Baleela.jpg",credit:"Wikimedia Commons · CC BY-SA 3.0"},
 {match:["maher al-muaiqly","maher al muaiqly","mueaqly"],file:"Maher_Al_Mueaqly.png",credit:"Wikimedia Commons · CC BY-SA 3.0"},
 {match:["mahmoud khalil al-husary","al-husary","husary"],file:"Hussary.jpg",credit:"Wikimedia Commons · Public domain"},
 {match:["mishary","alafasy","afasy"],file:"Мишари_Рашид.jpg",credit:"Wikimedia Commons · Copyrighted free use"},
 {match:["mohamed siddiq al-minshawi","minshawi"],file:"Elminshwey.jpg",credit:"Wikimedia Commons · Public domain"},
 {match:["muhammad jibreel","muhammad jebril"],file:"Qari_Muhammad_Jebril,_Ramadan_2019.png",credit:"Wikimedia Commons · CC BY 3.0"},
 {match:["mustafa ismail","mostafa ismaeel"],file:"Mostafa_Ismaeel.jpg",credit:"Wikimedia Commons · Public domain"},
 {match:["nasser al qattami","nasser al-qatami","al qattami"],file:"صورة_شخصية_الشيخ_ناصر_القطامي.jpg",credit:"Wikimedia Commons · CC BY-SA 4.0"},
 {match:["raad al-kurdi","raad mohammad"],file:"Raad_Mohammad_Al_Kurdi.png",credit:"Wikimedia Commons · CC BY-SA 4.0"},
 {match:["saad al-ghamdi","al-ghamdi"],file:"Saad_al_Ghamdi.jpg",credit:"Wikimedia Commons · CC BY-SA 4.0"},
 {match:["salah al-budair","al-budair"],file:"Salah_Ibn_Mohammed_Al_Budair.jpg",credit:"Wikimedia Commons · CC BY-SA 4.0"},
 {match:["saud ash-shuraim","shuraim"],file:"Saud_Shuraim_doing_the_Khutbah.png",credit:"Wikimedia Commons · CC BY-SA 4.0"},
 {match:["yasser al-dossari","yasser ad-dussary","al-dosari"],file:"Yasser_Al-Dosari_(cropped).jpg",credit:"Wikimedia Commons · CC BY-SA 4.0"}
];
function renderReciterGallery(){
 const gallery=$("#reciterGallery"); if(!gallery)return;
 const unique=[...new Map(reciterOptions.map(r=>[r.name.trim().toLowerCase(),r])).values()];
 if(!unique.length){gallery.innerHTML='<p class="empty">Connect to the internet to load the reciter list.</p>';return;}
 gallery.innerHTML=unique.map(r=>{
  const name=esc(r.name),key=r.name.toLowerCase();
  const portrait=reciterPortraits.find(p=>p.match.some(m=>key.includes(m)));
  const visual=portrait?`<img src="https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(portrait.file).replace(/%2F/g,"/")}" alt="${name}" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'reciter-initials',textContent:${JSON.stringify(r.name.trim().split(/\\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())}}))">`:`<span class="reciter-initials" aria-label="Portrait not available">${esc(r.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())}</span>`;
  const credit=portrait?`<a href="https://commons.wikimedia.org/wiki/Category:Qur%27an_reciters" target="_blank" rel="noopener">${portrait.credit}</a>`:'<small>Portrait not available under a reusable licence</small>';
  return `<article class="reciter-card">${visual}<div><h3>${name}</h3><p>Quran reciter</p>${credit}</div></article>`;
 }).join('');
}
function localGet(store,key){return new Promise((resolve,reject)=>{const r=db.transaction(store,"readonly").objectStore(store).get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function localPut(store,value){return new Promise((resolve,reject)=>{const tx=db.transaction(store,"readwrite"),r=tx.objectStore(store).put(value);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function audioKey(reciterId,surah){return `${reciterId}:${String(surah).padStart(3,"0")}`;}
async function loadReciters(){
 try{
  const response=await fetch("https://mp3quran.net/api/v3/reciters?language=eng");if(!response.ok)throw new Error("Audio directory unavailable");
  const data=await response.json();reciterOptions=(data.reciters||[]).flatMap(r=>(r.moshaf||[]).filter(m=>m.server&&Number(m.surah_total)>=114).map(m=>({name:r.name,moshaf:m.name,server:m.server,id:String(m.id)})));
  reciterOptions.sort((a,b)=>a.name.localeCompare(b.name));
  if(!reciterOptions.length)throw new Error("No complete reciters returned");
  await localPut("reciterList",{id:"complete",items:reciterOptions});
  populateReciters();renderReciterGallery();audioStatus.textContent=`${reciterOptions.length} complete recitation options available. Choose a reciter.`;
 }catch(err){try{const cached=await localGet("reciterList","complete");if(cached?.items?.length){reciterOptions=cached.items;populateReciters();renderReciterGallery();audioStatus.textContent=`${reciterOptions.length} saved reciter options available offline.`;return;}}catch(_){}reciterSelect.innerHTML='<option value="">Reciters need an internet connection</option>';audioStatus.textContent="Could not load the reciter directory. Previously downloaded audio still works offline.";console.warn(err);}
}
function populateReciters(){reciterSelect.innerHTML="";reciterOptions.forEach((r,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=`${r.name} — ${r.moshaf}`;reciterSelect.append(o);});}
function selectedReciter(){return reciterOptions[Number(reciterSelect.value)];}
async function getAudio(reciter,surah){
 const saved=await localGet("offlineAudio",audioKey(reciter.id,surah));
 if(saved?.blob)return URL.createObjectURL(saved.blob);
 const base=reciter.server.endsWith("/")?reciter.server:reciter.server+"/";
 return base+String(surah).padStart(3,"0")+".mp3";
}
async function updateOfflineCount(){
 const reciter=selectedReciter();
 const label=$("#offlineCount");
 if(!reciter){label.textContent="Choose a reciter to see saved audio.";return;}
 const all=await new Promise((resolve,reject)=>{
  const req=db.transaction("offlineAudio","readonly").objectStore("offlineAudio").index("reciterId").getAll(reciter.id);
  req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error);
 });
 label.textContent=`Offline audio for ${reciter.name}: ${all.length}/114 Surahs saved`;
}
async function saveSurah(reciter,n){
 const key=audioKey(reciter.id,n),existing=await localGet("offlineAudio",key);
 if(existing?.blob)return false;
 const base=reciter.server.endsWith("/")?reciter.server:reciter.server+"/";
 const response=await fetch(base+String(n).padStart(3,"0")+".mp3");
 if(!response.ok)throw new Error(`Audio server returned ${response.status}`);
 const blob=await response.blob();
 if(!blob.size)throw new Error("The audio file was empty");
 await localPut("offlineAudio",{key,reciterId:reciter.id,reciterName:reciter.name,surah:n,blob,bytes:blob.size,savedAt:new Date().toISOString()});
 return true;
}
let currentAudioUrl=null,downloading=false;
async function playSelectedSurah(){
 try{
  const reciter=selectedReciter();
  if(!reciter){audioStatus.textContent="Connect to the internet to load reciters, or choose a saved reciter.";return;}
  const n=Number(surahSelect.value),saved=await localGet("offlineAudio",audioKey(reciter.id,n));
  if(currentAudioUrl){URL.revokeObjectURL(currentAudioUrl);currentAudioUrl=null;}
  if(saved?.blob){currentAudioUrl=URL.createObjectURL(saved.blob);quranPlayer.src=currentAudioUrl;audioStatus.textContent=`Playing saved offline audio: ${surahs[n-1]} — ${reciter.name}.`;}
  else{const base=reciter.server.endsWith("/")?reciter.server:reciter.server+"/";quranPlayer.src=base+String(n).padStart(3,"0")+".mp3";audioStatus.textContent=`Streaming ${surahs[n-1]} — ${reciter.name}. Save it first to play offline.`;}
  quranPlayer.load();await quranPlayer.play();
 }catch(e){audioStatus.textContent="Could not play this Surah. Check your internet connection or whether it has been downloaded.";console.error(e);}
}
$("#playQuranBtn").addEventListener("click",playSelectedSurah);
$("#reciterSelect").addEventListener("change",updateOfflineCount);
$("#surahSelect").addEventListener("change",async()=>{
 const reciter=selectedReciter();if(!reciter)return;
 const saved=await localGet("offlineAudio",audioKey(reciter.id,Number(surahSelect.value)));
 $("#downloadSurahBtn").textContent=saved?"Surah saved offline":"Save this Surah offline";
});
$("#downloadSurahBtn").addEventListener("click",async()=>{
 const reciter=selectedReciter(),n=Number(surahSelect.value);
 if(!reciter){audioStatus.textContent="Select a reciter first.";return;}
 const btn=$("#downloadSurahBtn");btn.disabled=true;
 try{const added=await saveSurah(reciter,n);audioStatus.textContent=added?`${surahs[n-1]} saved for offline listening.`:`${surahs[n-1]} is already saved offline.`;await updateOfflineCount();btn.textContent="Surah saved offline";}
 catch(e){audioStatus.textContent=`Download failed for ${surahs[n-1]}. Check your connection and try again.`;console.error(e);}
 finally{btn.disabled=false;}
});
$("#downloadPackBtn").addEventListener("click",async()=>{
 const reciter=selectedReciter();if(!reciter){audioStatus.textContent="Please connect and select a reciter first.";return;}
 if(downloading)return;
 if(!confirm(`Download all 114 Surahs for ${reciter.name}? This may use substantial storage and data. Keep this page open. You can stop by closing the page; completed Surahs will remain saved.`))return;
 const btn=$("#downloadPackBtn");btn.disabled=true;downloading=true;downloadProgress.hidden=false;downloadProgress.value=0;let completed=0,failed=[];
 try{
  for(let n=1;n<=114;n++){
   audioStatus.textContent=`Saving ${reciter.name}: ${n}/114 — ${surahs[n-1]}`;
   try{await saveSurah(reciter,n);completed++;}catch(e){failed.push(n);console.warn("Audio download failed",n,e);}
   downloadProgress.value=n;await updateOfflineCount();
  }
  audioStatus.textContent=`Download finished: ${completed} Surahs checked/saved for ${reciter.name}${failed.length?`. ${failed.length} failed; press Download all again to retry.`:". Ready for offline listening."}`;
 }finally{btn.disabled=false;downloading=false;}
});
$("#deletePackBtn").addEventListener("click",async()=>{
 const reciter=selectedReciter();if(!reciter)return;
 if(!confirm(`Remove all downloaded Surahs for ${reciter.name} from this browser?`))return;
 const tx=db.transaction("offlineAudio","readwrite"),store=tx.objectStore("offlineAudio"),idx=store.index("reciterId"),req=idx.openCursor(IDBKeyRange.only(reciter.id));
 req.onsuccess=()=>{const cursor=req.result;if(cursor){cursor.delete();cursor.continue();}};
 tx.oncomplete=async()=>{audioStatus.textContent=`Offline downloads for ${reciter.name} removed.`;await updateOfflineCount();$("#downloadSurahBtn").textContent="Save this Surah offline";};
 tx.onerror=()=>audioStatus.textContent="Could not remove saved audio.";
});
// Arabic Quran text is downloaded once and kept in IndexedDB for offline reading.
let quranData=null;
async function loadQuranText(){
 try{const cached=await localGet("quranText","uthmani");if(cached?.surahs){quranData=cached.surahs;textStatus.textContent="Arabic Quran text loaded from this device (offline-ready).";return quranData;}}catch(e){console.warn(e);}
 textStatus.textContent="Downloading Arabic Quran text…";const res=await fetch("https://api.alquran.cloud/v1/quran/quran-uthmani");if(!res.ok)throw new Error("Quran text service unavailable");const json=await res.json();if(json.code!==200||!json.data?.surahs)throw new Error("Unexpected Quran text response");quranData=json.data.surahs;await localPut("quranText",{id:"uthmani",surahs:quranData,downloadedAt:new Date().toISOString()});textStatus.textContent="Arabic Quran text saved on this device for offline reading.";return quranData;
}
function renderAyahs(){if(!quranData)return;const surah=quranData[Number(readerSurah.value)-1];const q=$("#ayahSearch").value.trim();const verses=surah.ayahs.filter(a=>!q||a.text.includes(q)||String(a.numberInSurah).includes(q));ayahList.innerHTML=verses.length?verses.map(a=>`<span class="ayah">${esc(a.text)} <span class="ayah-number">${a.numberInSurah}</span></span>`).join(""):'<p class="empty">No matching verses in this Surah.</p>';}
$("#loadTextBtn").addEventListener("click",async()=>{try{await loadQuranText();renderAyahs();}catch(e){textStatus.textContent="Could not download the text. Connect to the internet and try again.";console.error(e);}});
readerSurah.addEventListener("change",renderAyahs);$("#ayahSearch").addEventListener("input",renderAyahs);
// The database must be ready before loading saved reciters and offline audio.



// App preferences: theme and Quran reader font size.
(function initAppSettings(){
 const themeSelect=document.querySelector('#themeSelect');
 const arabicSize=document.querySelector('#arabicSize');
 const arabicSizeValue=document.querySelector('#arabicSizeValue');
 const status=document.querySelector('#settingsStatus');
 if(!themeSelect||!arabicSize)return;
 const savedTheme=localStorage.getItem('mahby-theme')||'light';
 const savedSize=localStorage.getItem('mahby-arabic-size')||'25';
 themeSelect.value=savedTheme;document.body.classList.toggle('dark-theme',savedTheme==='dark');
 arabicSize.value=savedSize;document.documentElement.style.setProperty('--ayah-font-size',savedSize+'px');
 const updateSize=()=>{arabicSizeValue.textContent=arabicSize.value+' px';document.querySelectorAll('.ayah').forEach(el=>el.style.fontSize=arabicSize.value+'px');document.documentElement.style.setProperty('--ayah-font-size',arabicSize.value+'px');};
 updateSize();
 themeSelect.addEventListener('change',()=>{document.body.classList.toggle('dark-theme',themeSelect.value==='dark');localStorage.setItem('mahby-theme',themeSelect.value);status.textContent='Appearance preference saved.';});
 arabicSize.addEventListener('input',()=>{updateSize();localStorage.setItem('mahby-arabic-size',arabicSize.value);status.textContent='Quran text size saved.';});
})();
// Highlight the current navigation destination while moving through the page.
(function initNavigation(){
 const links=[...document.querySelectorAll('.nav-link')];
 const targets=links.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
 if(!('IntersectionObserver'in window))return;
 const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){links.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+entry.target.id));}});},{rootMargin:'-25% 0px -65% 0px'});
 targets.forEach(target=>observer.observe(target));
})();


// The 99 Names of Allah: Arabic text, transliteration, meanings and device speech playback.
const allahNames = [
['اللَّٰهُ','Allah','The One True God'],['الرَّحْمَٰنُ','Ar-Rahmaan','The Most Compassionate'],['الرَّحِيمُ','Ar-Raheem','The Most Merciful'],['الْمَلِكُ','Al-Malik','The King'],['الْقُدُّوسُ','Al-Quddus','The Most Holy'],['السَّلَامُ','As-Salaam','The Source of Peace'],['الْمُؤْمِنُ','Al-Mu’min','The Giver of Faith and Security'],['الْمُهَيْمِنُ','Al-Muhaymin','The Guardian'],['الْعَزِيزُ','Al-Aziz','The Almighty'],['الْجَبَّارُ','Al-Jabbaar','The Compeller'],['الْمُتَكَبِّرُ','Al-Mutakabbir','The Supremely Great'],
['الْخَالِقُ','Al-Khaaliq','The Creator'],['الْبَارِئُ','Al-Baari','The Originator'],['الْمُصَوِّرُ','Al-Musawwir','The Fashioner'],['الْغَفَّارُ','Al-Ghaffaar','The Constant Forgiver'],['الْقَهَّارُ','Al-Qahhaar','The All-Prevailing'],['الْوَهَّابُ','Al-Wahhaab','The Bestower'],['الرَّزَّاقُ','Ar-Razzaaq','The Provider'],['الْفَتَّاحُ','Al-Fattaah','The Opener'],['الْعَلِيمُ','Al-Aleem','The All-Knowing'],['الْقَابِضُ','Al-Qaabid','The Withholder'],
['الْبَاسِطُ','Al-Baasit','The Extender'],['الْخَافِضُ','Al-Khaafid','The Reducer'],['الرَّافِعُ','Ar-Raafi','The Exalter'],['الْمُعِزُّ','Al-Mu’izz','The Bestower of Honour'],['الْمُذِلُّ','Al-Mudhill','The Humiliator'],['السَّمِيعُ','As-Samee','The All-Hearing'],['الْبَصِيرُ','Al-Baseer','The All-Seeing'],['الْحَكَمُ','Al-Hakam','The Judge'],['الْعَدْلُ','Al-Adl','The Just'],['اللَّطِيفُ','Al-Lateef','The Most Subtle and Kind'],
['الْخَبِيرُ','Al-Khabeer','The All-Aware'],['الْحَلِيمُ','Al-Haleem','The Forbearing'],['الْعَظِيمُ','Al-Azeem','The Magnificent'],['الْغَفُورُ','Al-Ghafoor','The Most Forgiving'],['الشَّكُورُ','Ash-Shakoor','The Appreciative'],['الْعَلِيُّ','Al-Aliyy','The Most High'],['الْكَبِيرُ','Al-Kabeer','The Most Great'],['الْحَفِيظُ','Al-Hafeedh','The Preserver'],['الْمُقِيتُ','Al-Muqeet','The Sustainer'],['الْحَسِيبُ','Al-Haseeb','The Reckoner'],
['الْجَلِيلُ','Al-Jaleel','The Majestic'],['الْكَرِيمُ','Al-Kareem','The Generous'],['الرَّقِيبُ','Ar-Raqeeb','The Watchful'],['الْمُجِيبُ','Al-Mujeeb','The Responsive'],['الْوَاسِعُ','Al-Waasi','The All-Encompassing'],['الْحَكِيمُ','Al-Hakeem','The All-Wise'],['الْوَدُودُ','Al-Wadood','The Most Loving'],['الْمَجِيدُ','Al-Majeed','The Most Glorious'],['الْبَاعِثُ','Al-Baaith','The Resurrector'],['الشَّهِيدُ','Ash-Shaheed','The All-Witnessing'],
['الْحَقُّ','Al-Haqq','The Truth'],['الْوَكِيلُ','Al-Wakeel','The Trustee'],['الْقَوِيُّ','Al-Qawiyy','The All-Strong'],['الْمَتِينُ','Al-Mateen','The Firm'],['الْوَلِيُّ','Al-Waliyy','The Protecting Friend'],['الْحَمِيدُ','Al-Hameed','The Praiseworthy'],['الْمُحْصِي','Al-Muhsi','The Accounter'],['الْمُبْدِئُ','Al-Mubdi','The Originator'],['الْمُعِيدُ','Al-Mueed','The Restorer'],['الْمُحْيِي','Al-Muhyi','The Giver of Life'],
['الْمُمِيتُ','Al-Mumeet','The Bringer of Death'],['الْحَيُّ','Al-Hayy','The Ever-Living'],['الْقَيُّومُ','Al-Qayyoom','The Self-Subsisting'],['الْوَاجِدُ','Al-Waajid','The Finder'],['الْمَاجِدُ','Al-Maajid','The Noble'],['الْوَاحِدُ','Al-Waahid','The One'],['الصَّمَدُ','As-Samad','The Eternal Refuge'],['الْقَادِرُ','Al-Qaadir','The All-Powerful'],['الْمُقْتَدِرُ','Al-Muqtadir','The Determiner'],['الْمُقَدِّمُ','Al-Muqaddim','The Expediter'],
['الْمُؤَخِّرُ','Al-Mu’akhkhir','The Delayer'],['الأَوَّلُ','Al-Awwal','The First'],['الآخِرُ','Al-Aakhir','The Last'],['الظَّاهِرُ','Az-Zaahir','The Manifest'],['الْبَاطِنُ','Al-Baatin','The Hidden'],['الْوَالِي','Al-Waali','The Governor'],['الْمُتَعَالِي','Al-Muta’aali','The Most Exalted'],['الْبَرُّ','Al-Barr','The Source of Goodness'],['التَّوَّابُ','At-Tawwaab','The Accepter of Repentance'],['الْمُنْتَقِمُ','Al-Muntaqim','The Just Requiter'],
['الْعَفُوُّ','Al-Afuww','The Pardoner'],['الرَّؤُوفُ','Ar-Ra’oof','The Most Kind'],['مَالِكُ الْمُلْكِ','Maalik-ul-Mulk','Owner of all Sovereignty'],['ذُو الْجَلَالِ وَالْإِكْرَامِ','Dhul-Jalaali wal-Ikraam','Lord of Majesty and Honour'],['الْمُقْسِطُ','Al-Muqsit','The Equitable'],['الْجَامِعُ','Al-Jaami','The Gatherer'],['الْغَنِيُّ','Al-Ghaniyy','The Self-Sufficient'],['الْمُغْنِي','Al-Mughni','The Enricher'],['الْمَانِعُ','Al-Maani','The Preventer'],['الضَّارُّ','Ad-Daarr','The One Who Allows Harm'],
['النَّافِعُ','An-Naafi','The Benefactor'],['النُّورُ','An-Noor','The Light'],['الْهَادِي','Al-Haadi','The Guide'],['الْبَدِيعُ','Al-Badee','The Incomparable Originator'],['الْبَاقِي','Al-Baaqi','The Everlasting'],['الْوَارِثُ','Al-Waarith','The Inheritor'],['الرَّشِيدُ','Ar-Rasheed','The Guide to the Right Way'],['الصَّبُورُ','As-Saboor','The Patient']
];
const namesGrid=document.querySelector('#namesGrid');
const namesSearch=document.querySelector('#namesSearch');
const namesAudioStatus=document.querySelector('#namesAudioStatus');
let namesQueueActive=false;
function renderAllahNames(){
 if(!namesGrid)return;
 const query=(namesSearch?.value||'').trim().toLocaleLowerCase();
 const rows=allahNames.map((n,i)=>({n,i})).filter(({n,i})=>!query||n.join(' ').toLocaleLowerCase().includes(query)||String(i+1)===query);
 namesGrid.innerHTML=rows.map(({n,i})=>`<article class="name-card"><span class="name-number">${i+1}</span><button class="name-play" type="button" data-name-play="${i}" aria-label="Listen to ${n[1]}">▶ Listen</button><h3 lang="ar" dir="rtl">${n[0]}</h3><strong>${n[1]}</strong><p>${n[2]}</p></article>`).join('')||'<p class="empty">No matching names found.</p>';
}
function getArabicSpeechVoice(){
 if(!('speechSynthesis' in window)) return null;
 return speechSynthesis.getVoices().find(v=>/^ar([_-]|$)/i.test(v.lang)) || null;
}
function updateNamesVoiceStatus(){
 if(!namesAudioStatus)return;
 if(!('speechSynthesis' in window)){namesAudioStatus.textContent='This browser does not support device speech. The Arabic names and meanings remain available offline.';return;}
 const voice=getArabicSpeechVoice();
 namesAudioStatus.textContent=voice ? `Offline Arabic voice available: ${voice.name}. The names can be played without internet.` : 'Arabic text is available offline. To hear it offline, install an Arabic speech voice in your device settings, then reopen this app.';
}
function speakAllahName(index){
 if(!('speechSynthesis' in window)){updateNamesVoiceStatus();return Promise.resolve(false);}
 const voice=getArabicSpeechVoice();
 if(!voice){updateNamesVoiceStatus();return Promise.resolve(false);}
 return new Promise(resolve=>{
  const utterance=new SpeechSynthesisUtterance(allahNames[index][0]);utterance.lang=voice.lang;utterance.voice=voice;utterance.rate=0.78;
  utterance.onend=()=>resolve(true);utterance.onerror=()=>resolve(false);
  speechSynthesis.speak(utterance);
 });
}
if(namesGrid){
 renderAllahNames();namesSearch.addEventListener('input',renderAllahNames);
 updateNamesVoiceStatus();
 if('speechSynthesis' in window)speechSynthesis.addEventListener?.('voiceschanged',updateNamesVoiceStatus);
 namesGrid.addEventListener('click',async event=>{const btn=event.target.closest('[data-name-play]');if(!btn)return;if('speechSynthesis' in window)speechSynthesis.cancel();const i=Number(btn.dataset.namePlay);namesAudioStatus.textContent=`Preparing ${allahNames[i][1]}…`;const played=await speakAllahName(i);if(played)namesAudioStatus.textContent=`Finished ${allahNames[i][1]}.`;});
 document.querySelector('#stopNamesAudio').addEventListener('click',()=>{if('speechSynthesis'in window)speechSynthesis.cancel();namesQueueActive=false;namesAudioStatus.textContent='Audio stopped.';});
 document.querySelector('#playAllNames').addEventListener('click',async()=>{if(!('speechSynthesis'in window)||!getArabicSpeechVoice()){updateNamesVoiceStatus();return;}speechSynthesis.cancel();namesQueueActive=true;for(let i=0;i<allahNames.length&&namesQueueActive;i++){namesAudioStatus.textContent=`Playing name ${i+1} of 99: ${allahNames[i][1]}`;const played=await speakAllahName(i);if(!played){namesQueueActive=false;updateNamesVoiceStatus();return;}}namesQueueActive=false;namesAudioStatus.textContent='Finished listening to all 99 names.';});
}


// Local-only account profiles. These do not create online accounts or sync between devices.
let authMode="signup";
const accountSignedOut=document.querySelector("#accountSignedOut"), accountSignedIn=document.querySelector("#accountSignedIn"), authForm=document.querySelector("#authForm"), authStatus=document.querySelector("#authStatus"), authSubmit=document.querySelector("#authSubmit");
const LOCAL_USERS_KEY="mahby-local-users-v1", LOCAL_SESSION_KEY="mahby-local-session-v1";
function readLocalUsers(){try{return JSON.parse(localStorage.getItem(LOCAL_USERS_KEY)||"{}");}catch(_){return {};}}
function writeLocalUsers(users){localStorage.setItem(LOCAL_USERS_KEY,JSON.stringify(users));}
function bytesToHex(bytes){return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");}
async function hashLocalPassword(password,saltHex){if(!crypto?.subtle)throw new Error("Secure password storage needs a modern browser. Open this app through VS Code Live Server.");const salt=saltHex?Uint8Array.from(saltHex.match(/.{2}/g),x=>parseInt(x,16)):crypto.getRandomValues(new Uint8Array(16));const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:180000,hash:"SHA-256"},key,256);return {salt:bytesToHex(salt),hash:bytesToHex(bits)};}
function setAuthMode(mode){authMode=mode;document.querySelectorAll("[data-auth-tab]").forEach(b=>b.classList.toggle("active",b.dataset.authTab===mode));document.querySelector("#authNameWrap").hidden=mode!=="signup";document.querySelector("#authPassword").autocomplete=mode==="signup"?"new-password":"current-password";authSubmit.textContent=mode==="signup"?"Create account":"Log in";authStatus.textContent=mode==="signup"?"Create a local profile for this browser.":"Enter the email and password used on this device.";}
function showAccount(user){accountSignedOut.hidden=!!user;accountSignedIn.hidden=!user;if(user){document.querySelector("#accountUserEmail").textContent=user.name?`${user.name} (${user.email})`:user.email;document.querySelector("#accountSyncStatus").textContent="Your local profile is active on this device only.";}}
function currentLocalUser(){const email=localStorage.getItem(LOCAL_SESSION_KEY);return email?readLocalUsers()[email]||null:null;}
authForm?.addEventListener("submit",async e=>{e.preventDefault();const email=document.querySelector("#authEmail").value.trim().toLowerCase(),password=document.querySelector("#authPassword").value;authSubmit.disabled=true;authStatus.textContent=authMode==="signup"?"Creating your local profile…":"Checking your local profile…";try{const users=readLocalUsers();if(authMode==="signup"){const name=document.querySelector("#authName").value.trim();if(!name)throw new Error("Please enter your name.");if(users[email])throw new Error("An account with this email already exists in this browser. Choose Log in.");if(password.length<8)throw new Error("Use a password with at least 8 characters.");const credentials=await hashLocalPassword(password);users[email]={email,name,salt:credentials.salt,passwordHash:credentials.hash,createdAt:new Date().toISOString()};writeLocalUsers(users);localStorage.setItem(LOCAL_SESSION_KEY,email);showAccount(users[email]);authStatus.textContent="Local profile created successfully.";}else{const user=users[email];if(!user)throw new Error("No local account was found for this email on this browser.");const credentials=await hashLocalPassword(password,user.salt);if(credentials.hash!==user.passwordHash)throw new Error("Incorrect password.");localStorage.setItem(LOCAL_SESSION_KEY,email);showAccount(user);authStatus.textContent="You are logged in.";}}catch(err){authStatus.textContent=err.message||"Could not complete this request.";}finally{authSubmit.disabled=false;}});
document.querySelectorAll("[data-auth-tab]").forEach(b=>b.addEventListener("click",()=>setAuthMode(b.dataset.authTab)));
document.querySelector("#logoutBtn")?.addEventListener("click",()=>{localStorage.removeItem(LOCAL_SESSION_KEY);showAccount(null);authStatus.textContent="You have logged out.";});
showAccount(currentLocalUser());


// Daily prayer timetable from AlAdhan. Location is editable by the user.
(function initPrayerTimes(){
 const city=document.querySelector('#prayerCity'), country=document.querySelector('#prayerCountry'), load=document.querySelector('#loadPrayerTimes');
 const status=document.querySelector('#prayerStatus'), grid=document.querySelector('#prayerTimesGrid'), dateLabel=document.querySelector('#prayerDate');
 const reminders=document.querySelector('#adhanReminders'), notify=document.querySelector('#enablePrayerNotifications');
 if(!city||!country||!load)return;
 const prayerNames=[['Fajr','الفجر'],['Sunrise','الشروق'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']];
 let todayTimes={}, lastAlert='';
 const adhanAudio=document.querySelector('#adhanAudioPlayer');
 const turntable=document.querySelector('.turntable');
 reminders.checked=localStorage.getItem('mahby-auto-adhan')==='true';
 function setTurntablePlaying(playing){if(turntable)turntable.classList.toggle('is-playing',playing);}
 if(adhanAudio){adhanAudio.addEventListener('play',()=>setTurntablePlaying(true));adhanAudio.addEventListener('pause',()=>setTurntablePlaying(false));adhanAudio.addEventListener('ended',()=>setTurntablePlaying(false));}
 reminders.addEventListener('change',async()=>{
   localStorage.setItem('mahby-auto-adhan',String(reminders.checked));
   if(reminders.checked&&adhanAudio){
     try{adhanAudio.muted=true;await adhanAudio.play();adhanAudio.pause();adhanAudio.currentTime=0;adhanAudio.muted=false;status.textContent='Automatic Adhan is enabled. Keep this app open and your device awake.';}
     catch(e){adhanAudio.muted=false;status.textContent='Automatic playback is enabled, but press Play Adhan once to allow your browser to play it automatically later.';}
   }else{status.textContent='Automatic Adhan playback is turned off.';}
 });
 function render(times){todayTimes=times;grid.innerHTML=prayerNames.map(([name,arabic])=>`<article class="prayer-time-card"><span>${arabic}</span><strong>${name}</strong><b>${times[name]||'—'}</b></article>`).join('');}
 async function fetchTimes(){const c=city.value.trim(),co=country.value.trim();if(!c||!co){status.textContent='Enter both a city and country.';return;}load.disabled=true;status.textContent='Loading prayer times…';try{const data=await monthTimes(c,co);render(data.data.timings);dateLabel.textContent=`${data.data.date.readable} · ${data.data.meta.timezone||co}`;status.textContent=`Prayer times loaded for ${c}, ${co}. Calculation: Muslim World League. Check with your local mosque if its timetable differs.`;localStorage.setItem('mahby-prayer-location',JSON.stringify({city:c,country:co}));}catch(e){status.textContent=`${e.message} Check your internet connection and try again.`;}finally{load.disabled=false;}}
 try{const saved=JSON.parse(localStorage.getItem('mahby-prayer-location')||'null');if(saved){city.value=saved.city;country.value=saved.country;}}catch(_){}
 load.addEventListener('click',fetchTimes);fetchTimes();
 notify.addEventListener('click',async()=>{if(!('Notification'in window)){status.textContent='This browser does not support notifications.';return;}const permission=await Notification.requestPermission();status.textContent=permission==='granted'?'Notifications are allowed. Turn on Adhan reminders to receive alerts while the app is open.':'Notification permission was not granted.';});
 function checkPrayerAlerts(){
   if(!reminders.checked||!todayTimes)return;
   const now=new Date(),hh=String(now.getHours()).padStart(2,'0'),mm=String(now.getMinutes()).padStart(2,'0'),stamp=`${now.toDateString()}-${hh}:${mm}`;
   for(const [name] of prayerNames){
     if(name==='Sunrise')continue;
     const t=(todayTimes[name]||'').slice(0,5);
     if(t===`${hh}:${mm}`&&lastAlert!==stamp+name){
       lastAlert=stamp+name;
       if('Notification'in window&&Notification.permission==='granted')new Notification(`Time for ${name}`,{body:`It is time for ${name} prayer in ${city.value}.`});
       if(adhanAudio){
         adhanAudio.currentTime=0;
         adhanAudio.play().then(()=>{status.textContent=`The Adhan for ${name} is now playing.`;}).catch(()=>{
           status.textContent=`It is time for ${name}. Your browser blocked automatic audio; press Play Adhan to start it.`;
         });
       }
     }
   }
 }
 setInterval(checkPrayerAlerts,10000);
 let shownDay=new Date().toDateString();
 setInterval(()=>{if(new Date().toDateString()!==shownDay){shownDay=new Date().toDateString();todayTimes={};fetchTimes();}},30000);
})();

/* Offline Adhan recording: the user supplies an audio file, which is stored in IndexedDB. */
const adhanFileInput=$("#adhanFile"),saveAdhanBtn=$("#saveAdhanAudio"),playAdhanBtn=$("#playAdhanAudio"),stopAdhanBtn=$("#stopAdhanAudio"),adhanStatus=$("#adhanAudioStatus"),adhanPlayer=$("#adhanAudioPlayer");
let adhanObjectUrl=null;
function adhanStoreRequest(mode,action){return new Promise((resolve,reject)=>{const tx=db.transaction("adhanAudio",mode),store=tx.objectStore("adhanAudio"),req=action(store);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function refreshAdhanAudio(){
 if(!db)return;
 const saved=await adhanStoreRequest("readonly",s=>s.get("main"));
 const ready=true;
 playAdhanBtn.disabled=false;stopAdhanBtn.disabled=false;
 if(saved){
   adhanStatus.textContent=`Your saved Adhan is ready: ${saved.filename}. You can play it without internet.`;
 }else{
   adhanPlayer.src="./public/audio/beautiful_adhan.ogg";
   adhanStatus.textContent="Built-in Adhan recording is ready. It is included in the app for offline playback.";
 }
}
saveAdhanBtn.addEventListener("click",async()=>{
 const f=adhanFileInput.files&&adhanFileInput.files[0];
 if(!f){adhanStatus.textContent="Choose an Adhan audio file first.";return;}
 if(!f.type.startsWith("audio/") && !/\.(mp3|m4a|wav|ogg|aac|webm)$/i.test(f.name)){adhanStatus.textContent="Please choose an audio file such as MP3, M4A or WAV.";return;}
 if(f.size>25*1024*1024){adhanStatus.textContent="Please choose an audio file smaller than 25 MB.";return;}
 try{await adhanStoreRequest("readwrite",s=>s.put({id:"main",blob:f,filename:f.name,savedAt:Date.now()}));adhanStatus.textContent="Adhan recording saved on this device for offline playback.";await refreshAdhanAudio();}
 catch(e){adhanStatus.textContent="Could not save the recording. Browser storage may be full.";console.error(e);}
});
playAdhanBtn.addEventListener("click",async()=>{
 try{const saved=await adhanStoreRequest("readonly",s=>s.get("main"));
 if(saved){
   if(adhanObjectUrl)URL.revokeObjectURL(adhanObjectUrl);
   adhanObjectUrl=URL.createObjectURL(saved.blob);adhanPlayer.src=adhanObjectUrl;
   adhanStatus.textContent="Playing your saved Adhan recording offline.";
 }else{
   adhanPlayer.src="./public/audio/beautiful_adhan.ogg";
   adhanStatus.textContent="Playing the built-in Adhan recording offline.";
 }
 adhanPlayer.hidden=false;await adhanPlayer.play();}
 catch(e){adhanStatus.textContent="Playback could not start. Press Play on the audio player.";console.error(e);}
});
stopAdhanBtn.addEventListener("click",()=>{adhanPlayer.pause();adhanPlayer.currentTime=0;});
adhanPlayer.addEventListener("ended",()=>{adhanStatus.textContent="Adhan recording finished.";});

/* Saves this month's and next month's prayer times so they work offline. */
async function monthTimes(city,country){
 const key='mahby-times-'+city.toLowerCase()+'|'+country.toLowerCase();
 let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{};}catch(_){}
 const now=new Date(),pad=n=>String(n).padStart(2,'0');
 const today=`${pad(now.getDate())}-${pad(now.getMonth()+1)}-${now.getFullYear()}`;
 try{
  const fresh={};
  for(const d of [now,new Date(now.getFullYear(),now.getMonth()+1,1)]){
   const r=await fetch(`https://api.aladhan.com/v1/calendarByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=3&month=${d.getMonth()+1}&year=${d.getFullYear()}`);
   const j=await r.json();if(!r.ok||j.code!==200)throw new Error('Could not load prayer times.');
   for(const day of j.data){for(const k in day.timings)day.timings[k]=day.timings[k].slice(0,5);fresh[day.date.gregorian.date]={timings:day.timings,date:day.date,meta:day.meta};}
  }
  saved=fresh;try{localStorage.setItem(key,JSON.stringify(saved));}catch(_){}
 }catch(e){if(!saved[today])throw e;}
 if(!saved[today])throw new Error('No prayer times saved for today. Connect to the internet once.');
 return {code:200,data:saved[today]};
}
