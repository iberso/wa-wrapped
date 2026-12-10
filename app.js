// ================== Helpers ==================
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('id-ID');
const pct = (a, b) => Math.round((a / b) * 100);
const pad = n => String(n).padStart(2, '0');
const fmtDate = (d, opt = {}) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', ...opt });
const dayNum = d => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
// Jam mulai hari (diatur di halaman awal). Contoh 5: chat jam 02.00 masih dihitung hari sebelumnya.
let DAY_START = 0;
const shiftDay = d => new Date(d - DAY_START * 36e5);
const dayOf = d => dayNum(shiftDay(d));
const median = a => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const dur = min => min < 1 ? 'kurang dari 1 menit' : min < 60 ? `${Math.round(min)} menit` : `${Math.floor(min / 60)} jam ${Math.round(min % 60)} menit`;
const durLong = min => min < 1440 ? dur(min) : `${Math.floor(min / 1440)} hari ${Math.floor((min % 1440) / 60)} jam`;

// ================== Regex ==================
// Tag orang: "@⁨Andi Pratama⁩" (ekspor baru membungkus nama dengan U+2068/U+2069), "@Andi", atau "@628123…".
// Dibuang sebelum menghitung kata, biar nama yang di-tag nggak masuk "kata paling sering".
const RE_MENTION = /@⁨[^⁩]*⁩|@[\p{L}\p{N}_.]+/gu;
const RE_LINE = /^[\u200e\u200f\ufeff]*\[?(\d{1,4})[\/.\-](\d{1,2})[\/.\-](\d{1,4}),?\s+(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?(?:\s*([AaPp])\.?\s?[Mm]\.?)?\]?\s*(?:[-–]\s*)?(.*)$/;
const RE_EMOJI = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
const RE_URL = /https?:\/\/\S+/gi;


// Emoji pakai gambar Twemoji (jdecked/twemoji, lanjutan twitter/twemoji, emoji baru ikut). Kalau gagal dimuat, emoji bawaan sistem tetap tampil.
const TWEMOJI = { base: 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@17.0.3/assets/', folder: 'svg', ext: '.svg' };
const emojify = el => { if (window.twemoji) twemoji.parse(el, TWEMOJI); };
// Kasih animasi ke emoji di slide sesuai jenisnya (EMOJI_ANIM di dictionary.js).
// Emoji di isi chat asli (gelembung) dan daftar kecil dibiarkan diam supaya nggak ramai.
function animateEmoji(root) {
  root.querySelectorAll('img.emoji').forEach(img => {
    if (img.closest('.bubble, .emo-row, .flame')) return;
    const kind = img.closest('.emoji-hero') ? 'pop' : EMOJI_ANIM[img.alt.replace(/\uFE0F/g, '')] || 'bob';
    img.classList.add('ae', 'ae-' + kind);
    img.style.animationDelay = (-Math.random() * 2).toFixed(2) + 's'; // biar nggak gerak barengan
  });
}

// Jangkrik animasi untuk slide "hari paling sepi" (gerakannya di style.css, bagian .cricket)
const CRICKET_SVG = `
<div class="cricket" aria-hidden="true">
  <span class="krik k1">krik</span><span class="krik k2">krik…</span>
  <svg viewBox="0 0 140 100">
    <ellipse class="cr-shadow" cx="66" cy="90" rx="38" ry="5"/>
    <g class="cr-body">
      <g class="cr-antenna">
        <path d="M100 44 C 80 10, 50 6, 22 14" />
        <path d="M102 45 C 88 18, 66 4, 44 4" />
      </g>
      <g class="cr-hind">
        <path class="cr-thigh" d="M58 62 L 40 30 L 50 30 L 66 60 Z"/>
        <path class="cr-shin" d="M42 32 L 20 82 L 26 84 L 48 34 Z"/>
      </g>
      <path class="cr-leg" d="M86 66 L 94 86"/>
      <path class="cr-leg" d="M76 68 L 76 88"/>
      <ellipse class="cr-abdomen" cx="62" cy="62" rx="34" ry="15"/>
      <path class="cr-wing" d="M36 56 C 50 42, 82 42, 92 52 C 80 58, 52 62, 36 56 Z"/>
      <path class="cr-wing-line" d="M44 55 C 58 50, 76 50, 88 53"/>
      <circle class="cr-head" cx="98" cy="54" r="13"/>
      <circle class="cr-eye" cx="103" cy="50" r="3.6"/>
      <circle class="cr-eye-hl" cx="104.3" cy="48.8" r="1.2"/>
      <path class="cr-leg" d="M104 64 L 112 80"/>
    </g>
  </svg>
</div>`;

// ================== State ==================
let ALL = [], chatName = 'Chat kamu', slides = [], cur = 0, cal = null;

// ================== Input ==================
const drop = $('#drop'), fileInput = $('#file');
['dragenter', 'dragover'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', ev => { const f = ev.dataTransfer.files[0]; if (f) loadFile(f); });
fileInput.addEventListener('change', () => { if (fileInput.files[0]) loadFile(fileInput.files[0]); });
$('#demo').addEventListener('click', () => setData(makeSample(), 'Geng Kopi (contoh)'));
$('#start').addEventListener('click', startStory);

function showMsg(text, isErr = false) {
  const m = $('#msg');
  m.textContent = text;
  m.classList.toggle('err', isErr);
}

async function loadFile(f) {
  showMsg('Membaca ' + f.name + '…');
  $('#setup').hidden = true;
  try {
    const buf = new Uint8Array(await f.arrayBuffer());
    const isZip = buf[0] === 0x50 && buf[1] === 0x4b;
    const text = isZip ? await unzipChat(buf) : new TextDecoder('utf-8').decode(buf);
    const msgs = parseChat(text);
    if (msgs.length < 2) throw new Error('Format chat nggak kebaca. Pastikan ini file .txt atau .zip hasil "Ekspor chat" dari WhatsApp.');
    setData(msgs, cleanName(f.name));
  } catch (e) {
    showMsg(e.message || 'Gagal membaca file.', true);
  }
}

function cleanName(n) {
  const s = n.replace(/\.(txt|zip)$/i, '')
    .replace(/^(WhatsApp Chat( with| -)?|Chat WhatsApp( dengan| -)?)\s*/i, '')
    .replace(/^[-\s]+/, '').trim();
  return s && !/^_?chat$/i.test(s) ? s : 'Chat kamu';
}

function setData(msgs, name) {
  ALL = msgs;
  chatName = name;
  const years = [...new Set(msgs.map(m => m.d.getFullYear()))].sort((a, b) => b - a);
  const sel = $('#year');
  sel.innerHTML = '<option value="all">Semua tahun</option>' + years.map(y => `<option value="${y}">${y}</option>`).join('');
  sel.value = String(years[0]);
  $('#setup').hidden = false;
  showMsg(`${name}: ${fmt(msgs.length)} pesan dari ${fmt(new Set(msgs.map(m => m.who)).size)} orang terbaca.`);
}

// ================== ZIP reader (tanpa library) ==================
async function unzipChat(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('File zip rusak atau nggak lengkap.');

  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  let best = null;
  for (let k = 0; k < count; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true);
    const size = dv.getUint32(p + 20, true);
    const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    const offset = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    if (/\.txt$/i.test(name) && !/__MACOSX/.test(name) && (!best || /_chat\.txt$/i.test(name))) {
      best = { method, size, offset };
    }
    p += 46 + nl + xl + cl;
  }
  if (!best) throw new Error('Nggak ada file .txt di dalam zip ini.');

  const ln = dv.getUint16(best.offset + 26, true), lx = dv.getUint16(best.offset + 28, true);
  const start = best.offset + 30 + ln + lx;
  const data = b.subarray(start, start + best.size);
  if (best.method === 0) return new TextDecoder().decode(data);
  if (best.method !== 8 || typeof DecompressionStream === 'undefined') {
    throw new Error('Zip ini nggak bisa dibuka di browser ini. Ekstrak dulu, lalu drop file .txt-nya.');
  }
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return await new Response(stream).text();
}

// ================== Parser ==================
function parseChat(text) {
  const raw = [];
  let last = null;
  const lines = text.split(/\r?\n/);
  // Bentuk header (angka → 9, AM/PM → X), mis. "[9/9/9, 9.9.9] ". Header asli selalu sama bentuknya;
  // baris di dalam isi pesan yang kebetulan diawali tanggal/angka bentuknya beda → dianggap lanjutan pesan.
  const sigOf = (line, m) => line.slice(0, line.length - m[8].length).replace(/^[‎‏﻿]+/, '')
    .replace(/[AaPp]\.?\s?[Mm]\.?/g, 'X').replace(/\d+/g, '9').replace(/\s+/g, ' ');
  const sigs = new Map();
  for (const line of lines) { const m = line.match(RE_LINE); if (m) sigs.set(sigOf(line, m), (sigs.get(sigOf(line, m)) || 0) + 1); }
  const mainSig = [...sigs.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  for (const line of lines) {
    const m0 = line.match(RE_LINE), m = m0 && sigOf(line, m0) === mainSig ? m0 : null;
    if (m) {
      const rest = m[8];
      const i = rest.indexOf(': ');
      const txt = i > 0 ? rest.slice(i + 2) : '';
      // Baris sistem: diawali tanda tak terlihat, atau kejadian atas nama pengekspor ("You pinned a message.")
      const selfEvent = i > 0 && RE_SELF.test(rest.slice(0, i).replace(/[\u200e\u202f~]/g, '').trim()) && RE_SELF_EVENT.test(txt.replace(/^\u200e/, ''));
      const isSystem = i < 1 || i > 60 || ((/^\u200e/.test(txt) || selfEvent) && RE_SYS.test(txt)) || (selfEvent && RE_DEL.test(txt))
        || RE_SYS_STRICT.test(txt.replace(/^[‎‏]+/, ''));
      if (isSystem) { last = null; continue; }
      // Nama pengirim dibersihkan dari karakter arah teks tak terlihat (di mana pun posisinya) dan spasi aneh,
      // biar "Andi" dan "Andi\u200e" nggak jadi dua orang, dan "\u2068Meta AI\u2069" tetap kena filter bot
      const who = rest.slice(0, i).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
        .replace(/[\s\u00a0\u202f]+/g, ' ').replace(/^[~ ]+/, '').trim();
      if (!who || RE_BOT.test(who)) { last = null; continue; } // baris lanjutan balasan bot ikut terbuang
      last = { a: +m[1], b: +m[2], c: +m[3], h: +m[4], mi: +m[5], s: +(m[6] || 0), ap: m[7], who, txt };
      raw.push(last);
    } else if (last) {
      last.txt += '\n' + line;
    }
  }

  // Deteksi urutan tanggal: Y/M/D, M/D/Y, atau D/M/Y (default Indonesia)
  // Pakai mayoritas, bukan satu baris, biar satu baris aneh nggak bikin semua tanggal salah baca
  const count = f => raw.reduce((n, r) => n + (f(r) ? 1 : 0), 0);
  const ymd = count(r => r.a > 31) > raw.length / 2;
  const mdy = !ymd && count(r => r.b > 12) > count(r => r.a > 12);

  const out = [];
  for (const r of raw) {
    let y, mo, d;
    if (ymd) [y, mo, d] = [r.a, r.b, r.c];
    else if (mdy) [mo, d, y] = [r.a, r.b, r.c];
    else [d, mo, y] = [r.a, r.b, r.c];
    if (y < 100) y += 2000;
    if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
    let h = r.h;
    if (r.ap) h = (h % 12) + (/p/i.test(r.ap) ? 12 : 0);
    const date = new Date(y, mo - 1, d, h, r.mi, r.s);
    if (isNaN(date)) continue;
    out.push({ d: date, who: r.who, edited: r.txt.search(RE_EDIT) >= 0, txt: r.txt.replace(/[\u200e\u200f]/g, '').replace(RE_EDIT, '').trim() });
  }
  return out.sort((x, y) => x.d - y.d);
}

// ================== Statistik ==================
function computeStats(msgs) {
  const P = new Map(), days = new Map(), emo = new Map(), emoWho = new Map(), wc = new Map();
  const hours = Array(24).fill(0), wd = Array(7).fill(0);
  const inc = (map, k) => map.set(k, (map.get(k) || 0) + 1);
  let words = 0, media = 0, deleted = 0, laugh = 0, prev = null, longest = null, waitFrom = null;
  let prevQ = false, edited = 0, questions = 0, linkTotal = 0, ses = null, bestSes = null;
  const firstOf = new Map(), openOf = new Map(), lastOf = new Map(), months = new Map(), mediaM = new Map(), gt = {};
  const kinds = { photo: 0, video: 0, sticker: 0, other: 0 };
  // Sesi = rentetan pesan dengan jeda antar pesan <= 30 menit
  const closeSes = () => { if (ses && (!bestSes || ses.end - ses.start > bestSes.end - bestSes.start)) bestSes = ses; };

  for (const m of msgs) {
    let p = P.get(m.who);
    if (!p) P.set(m.who, p = { name: m.who, n: 0, w: 0, start: 0, night: 0, laugh: 0, media: 0, rt: [], q: 0, yes: 0, links: 0, g: {}, edit: 0, del: 0, first: 0, last: 0, dayset: new Set(), maxGap: 0, hr: Array(24).fill(0), wdc: Array(7).fill(0), mon: new Map(), snip: new Map() });
    p.n++;

    const h = m.d.getHours();
    hours[h]++; p.hr[h]++;
    wd[shiftDay(m.d).getDay()]++; p.wdc[shiftDay(m.d).getDay()]++;
    const dk = dayOf(m.d), monthKey = m.d.getFullYear() * 12 + m.d.getMonth();
    if (!days.has(dk)) firstOf.set(dk, m.who);
    if (!openOf.has(dk)) openOf.set(dk, m.who); // pembuka hari = chat pertama sejak hari dimulai (DAY_START)
    lastOf.set(dk, m.who); // pesan terakhir di hari yang sama (patokan: pergantian hari)
    inc(days, dk);
    inc(months, monthKey); inc(p.mon, monthKey);
    // jejak per orang: terakhir muncul, hari aktif, dan jeda terpanjang tanpa bersuara
    p.seen = m.d; p.dayset.add(dk);
    if (p.prevDay !== undefined && dk - p.prevDay - 1 > p.maxGap) { p.maxGap = dk - p.prevDay - 1; p.gapFrom = p.prevDay + 1; }
    p.prevDay = dk;
    if (h < 4) p.night++;

    const t = m.txt;
    if (m.edited) { edited++; p.edit++; }
    let isQ = false;
    if (t.length < 80 && RE_MEDIA.test(t)) {
      media++; p.media++; inc(mediaM, monthKey);
      kinds[/stick|stiker/i.test(t) ? 'sticker' : /video|gif/i.test(t) ? 'video' : /image|gambar|foto|photo/i.test(t) ? 'photo' : 'other']++;
    }
    else if (RE_DEL.test(t)) { deleted++; p.del++; }
    else {
      const urls = t.match(RE_URL);
      if (urls) { p.links += urls.length; linkTotal += urls.length; }
      if (t.replace(RE_URL, '').includes('?')) { p.q++; isQ = true; questions++; }
      const low = t.toLowerCase();
      for (const g of GREET) if (g.re.test(low)) { p.g[g.k] = (p.g[g.k] || 0) + 1; gt[g.k] = (gt[g.k] || 0) + 1; }
      for (const e of t.match(RE_EMOJI) || []) {
        inc(emo, e);
        if (!emoWho.has(e)) emoWho.set(e, new Map());
        inc(emoWho.get(e), m.who); // siapa saja yang pakai emoji ini
      }
      if (RE_LAUGH.test(t)) { laugh++; p.laugh++; }
      // Potongan pesan asli (kata-kata awal selama muat 8 huruf, sisanya "…") buat bubble di animasi "si paling cerewet".
      // Tanpa link, tag, dan emoji (emoji di dalam SVG nggak bisa diganti Twemoji).
      const sn = t.replace(RE_URL, ' ').replace(RE_MENTION, ' ').replace(RE_EMOJI, ' ').replace(/[️‍]/g, '')
        .toLowerCase().trim().split(/\s+/).filter(Boolean);
      if (sn.length) {
        const len = x => Array.from(x).length;
        let cut = '';
        for (const w of sn) { const c = cut ? cut + ' ' + w : w; if (len(c) > 8) break; cut = c; }
        if (!cut) cut = Array.from(sn[0]).slice(0, 7).join(''); // kata pertama kepanjangan
        inc(p.snip, cut === sn.join(' ') ? cut : cut + '…');
      }
      const ws = t.replace(RE_MENTION, ' ').toLowerCase().match(/\p{L}[\p{L}']*/gu) || [];
      words += ws.length;
      p.w += ws.length;
      for (const w of ws) if (w.length > 2 && !STOP.has(w) && !RE_LAUGH_W.test(w)) inc(wc, w);
    }

    // Obrolan baru = jeda > 6 jam. Waktu balas = jeda saat pengirim berganti.
    const gap = prev ? (m.d - prev.d) / 60000 : Infinity;
    if (gap > 30) { closeSes(); ses = { start: m.d, end: m.d, n: 0, who: new Map() }; }
    ses.end = m.d; ses.n++; inc(ses.who, m.who);
    // Pertanyaan yang langsung dijawab "iya" oleh orang lain (maks 10 menit)
    if (prevQ && prev.who !== m.who && gap <= 10 && RE_YES.test(t.trim())) P.get(prev.who).yes++;
    if (gap > 360) p.start++;
    else if (prev.who !== m.who) p.rt.push((m.d - waitFrom.d) / 60000);
    // waitFrom = pesan pertama dari rentetan yang belum dibales
    if (prev && prev.who !== m.who) {
      const wait = (m.d - waitFrom.d) / 60000;
      if (!longest || wait > longest.gap) longest = { gap: wait, who: m.who, to: prev.who, at: waitFrom.d, ask: waitFrom.txt, reply: m.txt, replyAt: m.d };
    }
    if (!prev || prev.who !== m.who) waitFrom = m;
    prev = m;
    prevQ = isQ;
  }

  const dn = [...days.keys()].sort((a, b) => a - b);
  let streak = 1, run = 1, streakEnd = dn[0];
  for (let i = 1; i < dn.length; i++) {
    run = dn[i] - dn[i - 1] === 1 ? run + 1 : 1;
    if (run > streak) { streak = run; streakEnd = dn[i]; }
  }
  closeSes();
  for (const w of openOf.values()) P.get(w).first++;
  for (const w of lastOf.values()) P.get(w).last++;
  let silence = null;
  for (let i = 1; i < dn.length; i++) {
    const d = dn[i] - dn[i - 1] - 1;
    if (d > 0 && (!silence || d > silence.days)) {
      silence = { days: d, from: new Date((dn[i - 1] + 1) * 864e5), to: new Date((dn[i] - 1) * 864e5), back: firstOf.get(dn[i]), backDay: dn[i] };
    }
  }
  const greet = GREET.filter(g => gt[g.k]).map(g => {
    const top = [...P.values()].reduce((a, b) => ((b.g[g.k] || 0) > (a.g[g.k] || 0) ? b : a));
    const by = [...P.values()].filter(p => p.g[g.k]).map(p => [p.name, p.g[g.k]]).sort((a, b) => b[1] - a[1]);
    return { icon: g.icon, label: g.label, total: gt[g.k], who: top.name, n: top.g[g.k], by };
  }).sort((a, b) => b.total - a.total);
  let busiest = { d: dn[0], n: 0 };
  for (const [d, n] of days) if (n > busiest.n) busiest = { d, n };

  const sorted = map => [...map.entries()].sort((a, b) => b[1] - a[1]);
  for (const p of P.values()) { p.snips = sorted(p.snip).slice(0, 8).map(([t]) => t); delete p.snip; } // 8 potongan paling sering
  const topW = sorted(wc).slice(0, 10), wWho = new Map(topW.map(([w]) => [w, new Map()]));
  for (const m of msgs) {
    if ((m.txt.length < 80 && RE_MEDIA.test(m.txt)) || RE_DEL.test(m.txt)) continue;
    for (const w of m.txt.replace(RE_MENTION, ' ').toLowerCase().match(/\p{L}[\p{L}']*/gu) || []) if (wWho.has(w)) inc(wWho.get(w), m.who);
  }
  return {
    total: msgs.length, hasSec: msgs.some(m => m.d.getSeconds()), words, media, deleted, laugh, hours, wd, streak, days, longest,
    edited, openDays: openOf.size, session: bestSes, silence, months, mediaM, kinds, linkTotal, questions, greet,
    activeDays: days.size,
    streakFrom: streakEnd - streak + 1, streakTo: streakEnd, // nomor hari (dayNum)
    spanDays: dn[dn.length - 1] - dn[0] + 1,
    first: msgs[0].d, last: msgs[msgs.length - 1].d,
    busiest: { date: new Date(busiest.d * 864e5), n: busiest.n },
    // 5 pesan terakhir sebelum periode hening
    silenceMsgs: silence ? (k => msgs.slice(Math.max(0, k - 5), k))(msgs.findIndex(m => dayOf(m.d) >= silence.backDay)) : [],
    resumeMsgs: silence ? (k => msgs.slice(k, k + 3))(msgs.findIndex(m => dayOf(m.d) >= silence.backDay)) : [], // 3 pesan pertama setelah hening
    busiestMsgs: msgs.filter(m => dayOf(m.d) === busiest.d).slice(0, 10),
    busiestWho: sorted(msgs.filter(m => dayOf(m.d) === busiest.d).reduce((mp, m) => (inc(mp, m.who), mp), new Map())),
    sessionMsgs: bestSes ? msgs.filter(m => m.d >= bestSes.start && m.d <= bestSes.end).slice(0, 10) : [],
    topHour: hours.indexOf(Math.max(...hours)),
    topWd: wd.indexOf(Math.max(...wd)),
    people: [...P.values()].sort((a, b) => b.n - a.n),
    emojis: sorted(emo).slice(0, 10).map(([e, n]) => [e, n, sorted(emoWho.get(e))]),
    topWords: topW.map(([w, n]) => [w, n, sorted(wWho.get(w))]),
  };
}

function awards(S) {
  const ps = S.people.filter(p => p.n >= 10);
  if (ps.length < 2) return [];
  const pick = (arr, key) => arr.reduce((a, b) => (key(b) > key(a) ? b : a));
  const out = [];
  let p;

  p = pick(ps, x => x.start);
  if (p.start) out.push({ icon: '🗣️', title: 'Si paling sering mulai obrolan', name: p.name, detail: `Membuka ${fmt(p.start)} obrolan baru` });

  const repliers = ps.filter(x => x.rt.length >= 5);
  if (repliers.length >= 2) {
    p = pick(repliers, x => -median(x.rt));
    out.push({ icon: '⚡', title: 'Si paling cepet bales', name: p.name, detail: 'Biasanya bales dalam ' + dur(median(p.rt)) });
  }

  const avgW = x => x.w / Math.max(1, x.n - x.media);
  p = pick(ps, avgW);
  out.push({ icon: '📜', title: 'Si paling panjang ngetik', name: p.name, detail: `Rata-rata ${avgW(p).toFixed(1).replace('.', ',')} kata per bubble chat` });

  p = pick(ps, x => x.night);
  if (p.night) out.push({ icon: '🦇', title: 'Si paling kalong', name: p.name, detail: `${fmt(p.night)} bubble chat antara jam 00.00–04.00` });

  p = pick(ps, x => x.laugh);
  if (p.laugh) out.push({ icon: '🤣', title: 'Si paling receh', name: p.name, detail: `Ketawa di ${fmt(p.laugh)} bubble chat` });

  p = pick(ps, x => x.media);
  if (p.media) out.push({ icon: '📸', title: 'Si paling rajin kirim media', name: p.name, detail: `${fmt(p.media)} foto, video, atau stiker` });

  return out;
}

// ================== Slides ==================
function buildSlides(S, year) {
  const out = [];
  const add = (theme, html) => out.push({ theme, html });
  const label = year === 'all' ? 'Sepanjang masa' : year;
  const yearTxt = year === 'all' ? 'sepanjang masa' : 'tahun ' + year;
  const top = S.people.slice(0, 8);
  const maxN = top[0].n;
  const maxH = Math.max(...S.hours) || 1;
  // ---- Warna chart ----
  // Semua warna chart dari OKLCH: kecerahan & kepekatan sama, cuma hue yang beda, jadi nggak ada yang "teriak" sendiri.
  // Orang: satu warna tetap per orang (6 teratas), sama di semua slide. Sisanya abu-abu.
  // 6 hue berjarak 60° di roda warna, diurutkan berpasangan komplementer (biru↔kuning, ungu↔hijau, merah↔toska)
  // supaya warna yang bersebelahan di bar selalu kontras.
  const PAL = ['#5c87ec', '#d9a100', '#bb66c1', '#40a449', '#dc5e59', '#00a5ba'];
  const colorOf = new Map(S.people.slice(0, PAL.length).map((p, i) => [p.name, PAL[i]]));
  const personColor = name => colorOf.get(name) || 'color-mix(in srgb, currentColor 28%, transparent)';
  // Jam: siang pakai warna hangat (kuning → oranye → koral), malam warna dingin (biru, ungu)
  const hourColor = hr => hr < 5 ? '#9e8cf4' : hr < 11 ? '#c39900' : hr < 15 ? '#e48233' : hr < 19 ? '#ed756e' : '#59a0f9';
  // Bulan: 12 hue berjarak 30° mengelilingi roda warna (Jan merah → Des magenta)
  const MONTH_COL = ['#c55865', '#c26030', '#b07100', '#8d8300', '#599234', '#00996b', '#00989a', '#008fbe', '#4081d2', '#7971d0', '#9f63b9', '#b95a93'];
  const monthColor = mo => MONTH_COL[mo];

  // Gelembung chat ala WhatsApp, dipakai di hari paling sepi, hari paling heboh, dan obrolan terpanjang
  const clip = t => t.length < 80 && RE_MEDIA.test(t) ? '📎 Media' : RE_DEL.test(t) ? '🚫 Bubble chat dihapus'
    : (t.length > 90 ? t.slice(0, 88) + '…' : t) || '…';
  // Dibungkus header "Doksli" (dokumentasi asli) ala layar chat, biar jelas ini cuplikan riwayat chat beneran
  const chatBubbles = (list, withDate = false) => `<div class="doksli">
      <div class="doksli-head"><span class="doksli-ava">D</span><div><b>Doksli</b><small>dokumentasi asli · ${fmt(list.length)} bubble chat</small></div></div>
      <div class="chat">${list.map(m => `
        <div class="bubble">
          <b style="color: color-mix(in srgb, ${personColor(m.who)} 55%, white)">${esc(m.who)}</b>
          <span>${esc(clip(m.txt))}</span>
          <time>${withDate ? fmtDate(m.d, { year: undefined }) + ' · ' : ''}${pad(m.d.getHours())}.${pad(m.d.getMinutes())}</time>
        </div>`).join('')}
      </div>
    </div>`;

  // Avatar bulat berisi inisial, warnanya warna orang itu
  const initials = name => esc(name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => Array.from(w)[0]).join('').toUpperCase() || '?');
  const inkOn = c => { // teks gelap di warna terang, putih di warna gelap
    const m = /^#(..)(..)(..)$/.exec(c);
    return m && .299 * parseInt(m[1], 16) + .587 * parseInt(m[2], 16) + .114 * parseInt(m[3], 16) > 150 ? '#1a1a1a' : '#ffffff';
  };
  const avatar = (p, cls = '') => `<span class="avatar ${cls}" style="background: ${personColor(p.name)}; color: ${inkOn(personColor(p.name))}">${initials(p.name)}</span>`;
  // Rincian per orang: avatar + nama + angka, urut terbesar (6 teratas, sisanya "+N lainnya")
  const byPeople = f => S.people.map(p => [p.name, f(p)]).sort((a, b) => b[1] - a[1]);
  const whoStrip = (list, unit = '', label = '') => {
    const nz = list.filter(([, c]) => c > 0), top = nz.slice(0, 6), more = nz.length - top.length;
    if (!top.length) return '';
    return `<div class="who-strip">${label ? `<small class="ws-label">${label}</small>` : ''}${top.map(([w, c]) => `<span class="ws-chip">${avatar({ name: w }, 'xs')}<span class="ws-name">${esc(w)}</span><b>${fmt(c)}${unit}</b></span>`).join('')}${more > 0 ? `<span class="ws-more">+${fmt(more)} lainnya</span>` : ''}</div>`;
  };

  // Bar porsi per orang, dipakai di slide hari favorit, sapaan, emoji & kata
  const paint = w => `background: ${personColor(w)}`;
  const parts = (who, n) => { // 4 pemakai teratas + sisanya
    const top = who.slice(0, 4), rest = n - top.reduce((a, [, c]) => a + c, 0);
    return rest > 0 ? [...top, ['Lainnya', rest]] : top;
  };
  // Label di dalam potongan bar: "jumlah · persen" kalau muat, cuma persen kalau sempit, kosong kalau terlalu kecil
  const segLabel = (c, n, [full, only]) => { const p = (c / n) * 100; return p >= full ? `${fmt(c)} · ${Math.round(p)}%` : p >= only ? `${Math.round(p)}%` : ''; };
  const bar = (ps, n, fit = [20, 8]) => `<div class="share">${ps.map(([w, c]) => `<span style="flex: ${c}; ${paint(w)}; color: ${inkOn(personColor(w))}" title="${esc(w)} · ${fmt(c)} · ${pct(c, n)}%">${segLabel(c, n, fit)}</span>`).join('')}</div>`;

  // 1. Intro
  add('t-dark', `
    <p class="kicker">WhatsApp Wrapped</p>
    <h2 class="huge">${esc(label)}</h2>
    <p class="big">${esc(chatName)}</p>
    <p class="muted">${fmt(S.people.length)} orang · ${fmtDate(S.first)} – ${fmtDate(S.last)}</p>
    <p class="cta">Tap untuk mulai →</p>`);

  // 2. Total pesan + tumpukan buku: 1 buku = 1.000 pesan (maks 14 buku digambar, sisanya "+N")
  const pages = Math.max(1, S.words / 250), books = Math.max(1, Math.ceil(S.total / 1000)), shown = Math.min(books, 14);
  const BOOK_COL = ['#7c2d12', '#1e3a8a', '#b45309', '#14532d', '#6b21a8', '#9f1239', '#0f766e'];
  const bookStack = Array.from({ length: shown }, (_, i) => `<span class="book" style="--i: ${i}; --c: ${BOOK_COL[i % BOOK_COL.length]}; --w: ${78 + ((i * 37) % 20)}%; --x: ${((i * 53) % 13) - 6}px; --r: ${((i * 29) % 7) - 3}deg"></span>`).join('');
  add('t-green', `
    <div class="total-bubble">
      <span class="tb-label">Total bubble chat ${esc(yearTxt)}</span>
      <div class="num" data-count="${S.total}">0</div>
      <span class="tb-foot">bubble chat terkirim <i class="tb-ticks" aria-label="terbaca">✓✓</i></span>
    </div>
    ${whoStrip(byPeople(p => p.n), '', 'Dikirim oleh')}
    <div class="book-row">
      <div class="books" aria-hidden="true">${books > shown ? `<span class="books-more">+${fmt(books - shown)}</span>` : ''}${bookStack}</div>
      <p>Itu sekitar <b>${fmt(S.words)}</b> kata, kira-kira setebal <b>${fmt(pages)}</b> halaman. Kalau 1 buku isinya 1.000 bubble chat, chat kalian udah jadi <b>${fmt(books)} buku</b>.</p>
    </div>
    <p class="muted">Rata-rata ${fmt(S.total / S.activeDays)} bubble chat per hari aktif · ${fmt(S.media)} media · ${fmt(S.deleted)} bubble chat dihapus 👀</p>`);

  // 3. Konsistensi
  const utcDate = d => fmtDate(new Date(d * 864e5), { timeZone: 'UTC' });
  add('t-purple', `
    <p class="kicker">Konsistensi</p>
    <p class="big">Kalian ngobrol di</p>
    <div class="num" data-count="${S.activeDays}">0</div>
    <p class="big">dari ${fmt(S.spanDays)} hari</p>
    ${whoStrip(byPeople(p => p.dayset.size), ' hari', 'Hari aktif per orang')}
    <div class="box"><p class="kicker">Streak terpanjang</p><div class="streak"><span class="flame" aria-hidden="true"><i class="ember"></i><i class="ember"></i><i class="ember"></i>🔥</span><p class="big">${fmt(S.streak)} hari berturut-turut</p></div>
      <p class="streak-range">${utcDate(S.streakFrom)} – ${utcDate(S.streakTo)}</p></div>`);

  // Kalender: buka di bulan yang ada hari paling hebohnya
  const monthIdx = d => d.getUTCFullYear() * 12 + d.getUTCMonth();
  const dayDate = d => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  cal = {
    days: S.days,
    max: S.busiest.n,
    min: monthIdx(dayDate(S.first)),
    last: monthIdx(dayDate(S.last)),
    month: monthIdx(S.busiest.date),
    sel: S.busiest.date.getTime() / 864e5,
  };
  add('t-dark', `
    <p class="kicker">Kalender chat</p>
    <p class="muted">Makin terang, makin rame. Tap tanggal buat lihat detailnya.</p>
    <div class="cal"></div>`);

  // Hari paling sepi
  if (S.silence) {
    const sl = S.silence, utc = { timeZone: 'UTC' };
    add('t-teal', `
      <p class="kicker">Hari paling sepi</p>
      <p class="big">Sempat nggak ngobrol sama sekali selama</p>
      <div class="silence-hero">
        <div class="num${fmt(sl.days).length > 3 ? ' num-long' : ''}">${fmt(sl.days)}</div>
        ${CRICKET_SVG}
      </div>
      <p class="big">hari berturut-turut</p>
      <div class="box">
        <p class="kicker">Periode hening</p>
        <p class="big">${fmtDate(sl.from, { ...utc, year: undefined })} – ${fmtDate(sl.to, utc)}</p>
        ${sl.back ? `<p>Yang akhirnya buka obrolan lagi: <b>${esc(sl.back)}</b> 👋</p>` : ''}
      </div>
      ${S.silenceMsgs.length ? `<p class="kicker">Bubble chat terakhir sebelum hening</p>${chatBubbles(S.silenceMsgs, true)}` : ''}
      ${S.resumeMsgs.length ? `<p class="kicker">Gimana obrolan dimulai lagi</p>${chatBubbles(S.resumeMsgs, true)}` : ''}`);
  }

  // Bulan paling rame
  const mKeys = [...S.months.keys()];
  const mFirst = Math.min(...mKeys), mLast = Math.max(...mKeys);
  if (mLast > mFirst) {
    const ms = [];
    for (let k = mFirst; k <= mLast; k++) ms.push({ k, n: S.months.get(k) || 0, name: MON[k % 12], y: Math.floor(k / 12) });
    const mTop = ms.reduce((a, b) => (b.n > a.n ? b : a)), mLow = ms.reduce((a, b) => (b.n < a.n ? b : a));
    const few = ms.length <= 12;
    // Penanda tahun di bawah chart: di awal data & tiap Januari, dijarangkan kalau rentangnya puluhan tahun
    const yearTicks = list => {
      const N = list.length, step = Math.ceil(N / 12 / 9), minGap = Math.max(4, N / 12);
      let lastI = -Infinity;
      return list.map((x, i) => {
        if (i > 0 && (MON.indexOf(x.name) !== 0 || (x.y - list[0].y) % step)) return '';
        if (i - lastI < minGap || (i / N) > .9) return '';
        lastI = i;
        return `<span style="left: ${(i / N) * 100}%">${i === 0 && MON.indexOf(x.name) !== 0 ? x.name.slice(0, 3) + ' ' : ''}${x.y}</span>`;
      }).join('');
    };
    add('t-yellow', `
      <p class="kicker">Bulan paling rame</p>
      <h2>${mTop.name} ${mTop.y}</h2>
      <p class="big">${fmt(mTop.n)} bubble chat</p>
      ${whoStrip(byPeople(p => p.mon.get(mTop.k) || 0), '', `Bubble chat di ${mTop.name} ${mTop.y}`)}
      <div class="hours${ms.length > 120 ? ' dense xdense' : ms.length > 24 ? ' dense' : ''}">${ms.map(x => `<span class="${x === mTop ? 'hi' : ''}" style="background: ${monthColor(MON.indexOf(x.name))}; opacity: ${x === mTop ? 1 : .7}" data-h="${(x.n / mTop.n) * 100}" title="${x.name} ${x.y} · ${fmt(x.n)} bubble chat"></span>`).join('')}</div>
      ${few
        ? `<div class="hours-lbl few">${ms.map(x => `<span>${x.name.slice(0, 3)}</span>`).join('')}</div>`
        : `<div class="year-axis">${yearTicks(ms)}</div>`}
      <div class="box">
        <p class="kicker">Bulan paling sepi</p>
        <p class="big">${mLow.name} ${mLow.y}</p>
        <p><b>${fmt(mLow.n)}</b> bubble chat</p>
      </div>`);
  }

  // 4. Paling cerewet: dua orang ngobrol + peringkat bubble chat
  const t0 = top[0];
  // Kerumunan ngobrol: 1 karakter per orang (maks 6). Makin banyak bubble chat-nya, makin cepat mulutnya,
  // makin sering kepalanya goyang, dan makin banyak bubble (potongan pesan aslinya) yang muncul. Yang < 15% dari si paling cerewet cuma diam & ngangguk.
  const crowd = top.slice(0, 6), CW = 64;
  const usedSnip = new Set();
  const crowdSvg = crowd.map((p, i) => {
    const mine = p.snips.filter(t => !usedSnip.has(t)).slice(0, 3);
    mine.forEach(t => usedSnip.add(t));
    const r = p.n / maxN, cx = 32 + i * CW, quiet = r < .15, col = personColor(p.name);
    const sp = (.16 + (1 - r) * .4).toFixed(2), bd = (2.2 + (1 - r) * 2.5).toFixed(1);
    const nb = quiet ? 0 : Math.min(mine.length, Math.max(1, Math.round(r * 3)));
    const bubbles = Array.from({ length: nb }, (_, k) => {
      const t = mine[k], w = Math.min(CW - 2, Array.from(t).length * 5.6 + 12), y = 58 - k * 22, x = cx - w / 2;
      return `<g class="cw-b" style="--bd: ${bd}s; --dl: ${(k * bd / nb / 1.5 + i * .3).toFixed(2)}s"><rect x="${x}" y="${y}" width="${w}" height="18" rx="9"/><text x="${x + w / 2}" y="${y + 12.5}">${esc(t)}</text></g>`;
    }).join('');
    const face = quiet
      ? `<path class="tk-lid" d="M${cx - 9} 101 h6 M${cx + 3} 101 h6 M${cx - 4} 110 h8"/>`
      : `<circle class="tk-eye" cx="${cx - 6}" cy="100" r="2.4"/><circle class="tk-eye" cx="${cx + 6}" cy="100" r="2.4"/><ellipse class="cw-mouth" cx="${cx + 1}" cy="110" rx="5" ry="3.6"/>`;
    return {
      body: `<g class="cw-person${quiet ? ' quiet' : ''}" style="--sp: ${sp}s">
        <path d="M${cx - 26} 150 Q${cx - 26} 122 ${cx} 120 Q${cx + 26} 122 ${cx + 26} 150 Z" fill="${col}"/>
        <text class="cw-ini" x="${cx}" y="143" fill="${inkOn(col)}">${initials(p.name)}</text>
        <g class="cw-head"><circle class="tk-skin" cx="${cx}" cy="100" r="18"/>
          <path class="tk-hair" d="M${cx - 18} 98 Q${cx - 19} 80 ${cx} 80 Q${cx + 19} 80 ${cx + 18} 96 Q${cx + 10} 88 ${cx} 89 Q${cx - 10} 88 ${cx - 18} 98 Z"/>${face}</g>
      </g>`,
      bubbles,
    };
  });
  add('t-coral', `
    <p class="kicker">Si paling cerewet</p>
    <div class="chatty-hero">
      <div class="mascot m-talk crowd" aria-hidden="true" style="max-width: ${crowd.length * 92}px"><svg viewBox="0 0 ${crowd.length * CW} 150">${crowdSvg.map(c => c.body).join('')}${crowdSvg.map(c => c.bubbles).join('')}</svg></div>
      <div class="chatty-who">
        <h2>${esc(t0.name)}</h2>
        <p><b>${fmt(t0.n)}</b> bubble chat · <b>${pct(t0.n, S.total)}%</b> dari semua chat</p>
        <p class="muted">Rata-rata ${fmt(t0.n / Math.max(1, t0.dayset.size))} bubble chat tiap hari dia muncul</p>
      </div>
    </div>
    <div class="chat-rank">${top.map((p, i) => `
      <div class="rk-row">
        <span class="rk-pos">${i === 0 ? mascot('crown') : i + 1}</span>
        ${avatar(p, 'sm')}
        <div class="rk-lane"><span class="rk-bub" style="background: ${personColor(p.name)}; color: ${inkOn(personColor(p.name))}" data-w="${Math.max(38, (p.n / maxN) * 100)}">
          <span class="rk-name">${esc(p.name)}</span><b>${fmt(p.n)}</b>
        </span></div>
      </div>`).join('')}
    </div>
    ${S.people.length > top.length ? `<p class="muted">+${fmt(S.people.length - top.length)} orang lainnya</p>` : ''}`);

  // Si paling jarang bersuara
  if (S.people.length >= 2) {
    const quiet = [...S.people].sort((a, b) => a.n - b.n);
    const q = quiet[0], avgN = S.total / S.people.length;
    // Bubble chat masuk yang tembus pandang (angka pesan si hantu), hantunya muncul pelan-pelan dari balik bubble
    add('t-teal', `
      <p class="kicker">Hantu grup</p>
      <div class="ghost-hero">
        <div class="ghost-bubble">
          <span class="tb-label">Bubble chat dari ${esc(q.name)}</span>
          <div class="num" data-count="${q.n}">0</div>
          <span class="gb-foot">terakhir dilihat ${fmtDate(q.seen)}</span>
        </div>
        ${mascot('ghost', 'ghost-peek')}
      </div>
      <div><h2>${esc(q.name)}</h2><p class="big">Paling jarang bersuara</p></div>
      <div class="box">
        <p>Cuma kirim <b>${fmt(q.n)}</b> bubble chat (${(q.n / S.total * 100).toFixed(1).replace('.', ',')}% dari semua chat). Rata-rata per orang <b>${fmt(avgN)}</b> bubble chat.</p>
        <p>Muncul di <b>${fmt(q.dayset.size)}</b> dari ${fmt(S.activeDays)} hari aktif.</p>
        <p class="muted">Terakhir ngomong ${fmtDate(q.seen)}</p>
        ${q.maxGap > 1 ? `<p class="muted">Pernah ngilang ${fmt(q.maxGap)} hari sejak ${fmtDate(new Date(q.gapFrom * 864e5), { timeZone: 'UTC' })}</p>` : ''}
      </div>
      ${quiet.length > 2 ? `<p class="muted">Disusul: ${quiet.slice(1, 4).map(p => `${esc(p.name)} (${fmt(p.n)})`).join(', ')}</p>` : ''}`);
  }

  // Waktu balas: median per orang (jeda di atas 6 jam dianggap obrolan baru)
  const rep = S.people.filter(p => p.rt.length >= 5)
    .map(p => ({ name: p.name, t: median(p.rt), avg: p.rt.reduce((x, y) => x + y, 0) / p.rt.length }))
    .sort((a, b) => a.t - b.t || a.avg - b.avg); // median sama (sering di ekspor tanpa detik) → rata-rata yang menentukan
  if (S.longest) {
    const duelCard = (r, label, icon, cls) => `
      <div class="duel-card ${cls}">
        ${mascot(icon, 'sm')}
        <p class="duel-label">${label}</p>
        <p class="duel-name">${avatar(r, 'xs')}<span>${esc(r.name)}</span></p>
        <p class="duel-time">${rtDur(r.t)}</p>
      </div>`;
    // Waktu bales di bawah 10 menit ditulis sampai detik, biar beda tipis tetap kelihatan.
    // Ekspor tanpa detik (umumnya Android): cuma presisi menit, jadi di bawah 1 menit ditulis "< 1 menit".
    const rtDur = min => {
      if (!S.hasSec) return min < 1 ? '&lt; 1 menit' : dur(min);
      const sec = Math.round(min * 60);
      return min >= 10 ? dur(min) : sec < 60 ? sec + ' detik' : Math.floor(sec / 60) + ' mnt ' + (sec % 60) + ' dtk';
    };
    const maxT = rep.length ? rep[rep.length - 1].t : 0;
    const L = S.longest;
    add('t-purple', `
      <p class="kicker">Urusan bales chat</p>
      <h2 class="rt-h">Siapa yang gercep, siapa yang ngilang?</h2>
      ${rep.length >= 2 ? `<div class="duel">
        ${duelCard(rep[0], 'Paling gercep', 'bolt', 'fast')}
        <span class="vs">VS</span>
        ${duelCard(rep[rep.length - 1], 'Paling santai', 'turtle', 'slow')}
      </div>
      <div class="rt-rank">
        <p class="rt-title">Biasanya bales dalam…</p>
        ${rep.slice(0, 6).map((r, i) => `
          <div class="rt-row">
            <span class="rt-pos">${i + 1}</span>
            ${avatar(r, 'xs')}
            <span class="rt-name">${esc(r.name)}</span>
            <div class="rt-track"><i data-w="${maxT ? Math.max(6, (r.t / maxT) * 100) : 100}" style="background: ${personColor(r.name)}"></i></div>
            <b class="rt-t">${rtDur(r.t)}</b>
          </div>`).join('')}
      </div>` : ''}
      <div class="box record">
        <p class="kicker">Rekor nunggu terlama</p>
        <p class="rec-big">${durLong(L.gap)}</p>
        <p class="rec-sub"><b>${esc(L.who)}</b> bikin <b>${esc(L.to)}</b> nunggu selama ini</p>
        <div class="rec-chat">
          <div class="rec-msg in"><b style="color: color-mix(in srgb, ${personColor(L.to)} 55%, white)">${esc(L.to)}</b><span>${esc(clip(L.ask))}</span><time>${fmtDate(L.at)} · ${pad(L.at.getHours())}.${pad(L.at.getMinutes())}</time></div>
          <div class="rec-wait">${mascot('hourglass', 'xs')}<span>dianggurin ${durLong(L.gap)}</span></div>
          <div class="rec-msg out"><b style="color: color-mix(in srgb, ${personColor(L.who)} 55%, white)">${esc(L.who)}</b><span>${esc(clip(L.reply))}</span><time>${fmtDate(L.replyAt)} · ${pad(L.replyAt.getHours())}.${pad(L.replyAt.getMinutes())}</time></div>
        </div>
      </div>`);
  }

  // 5. Jam paling rame
  const h = S.topHour;
  const persona =
    h < 5  ? ['Kalong sejati', 'Jam segini harusnya tidur, tapi chat ini malah paling rame.'] :
    h < 11 ? ['Anak pagi', 'Kalian udah heboh bahkan sebelum kopi pertama.'] :
    h < 15 ? ['Tim istirahat siang', 'Jam makan siang = jam gosip.'] :
    h < 19 ? ['Geng pulang kerja', 'Obrolan paling rame pas perjalanan pulang.'] :
             ['Tim begadang', 'Malam hari adalah waktunya kalian.'];
  add('t-navy', `
    <p class="kicker">Jam paling rame</p>
    <div class="mascot-row">
      <div class="num">${pad(h)}.00</div>
      ${mascot(h < 5 ? 'bat' : h < 11 ? 'sun' : h < 15 ? 'noodle' : h < 19 ? 'bus' : 'moon', 'lg')}
    </div>
    <p class="big">${persona[0]}</p>
    <p class="muted">${persona[1]}</p>
    ${whoStrip(byPeople(p => p.hr[h]), '', `Bubble chat jam ${pad(h)}.00`)}
    <div class="hours">${S.hours.map((v, i) => `<span class="${i === h ? 'hi' : ''}" style="background: ${hourColor(i)}; opacity: ${i === h ? 1 : .6}" data-h="${(v / maxH) * 100}" title="${pad(i)}.00 · ${v} bubble chat"></span>`).join('')}</div>
    <div class="hours-lbl"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>`);

  // Breakdown per jam: rata-rata dibagi jumlah hari aktif
  const avg = v => (v / S.activeDays).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  add('t-navy', `
    <p class="kicker">Breakdown per jam</p>
    <p class="big">Rata-rata ${avg(S.total / 24)} bubble chat per jam</p>
    <p class="muted">Angka besar = rata-rata bubble chat per hari aktif di jam itu. Angka kecil = total bubble chat.</p>
    <div class="per-hour">${S.hours.map((v, i) => `
      <div class="ph${i === h ? ' hi' : ''}">
        <span>${pad(i)}.00</span>
        <span class="track"><span class="fill" style="background: ${hourColor(i)}" data-w="${(v / maxH) * 100}"></span></span>
        <b>${avg(v)}</b>
        <small>${fmt(v)}</small>
      </div>`).join('')}
    </div>`);

  // 6. Hari favorit + hari paling heboh
  const maxWd = Math.max(...S.wd) || 1;
  add('t-yellow', `
    <p class="kicker">Hari favorit</p>
    <h2>${DAYS[S.topWd]}</h2>
    ${whoStrip(byPeople(p => p.wdc[S.topWd]), '', `Bubble chat di hari ${DAYS[S.topWd]}`)}
    <div class="rank wd-rank">${[1, 2, 3, 4, 5, 6, 0].map(d => `
      <div class="rank-row wd-row">
        <span class="name">${DAYS[d]}</span>
        <span class="wd-track"><span class="wd-fill" data-w="${(S.wd[d] / maxWd) * 100}">${bar(parts(byPeople(p => p.wdc[d]), S.wd[d]), S.wd[d], [101, 22])}</span></span>
        <span class="val">${fmt(S.wd[d])}</span>
      </div>`).join('')}
    </div>
    <div class="box">
      <p class="kicker">Hari paling heboh</p>
      <p class="big">${fmtDate(S.busiest.date, { weekday: 'long', month: 'long', timeZone: 'UTC' })}</p>
      <p><b>${fmt(S.busiest.n)}</b> bubble chat dalam sehari. Ada apa tuh? 👀</p>
    </div>`);

  // 10 pesan pertama di hari paling heboh, biar tahu konteksnya
  if (S.busiestMsgs.length) {
    add('t-dark', `
      <p class="kicker">Ada apa di hari paling heboh?</p>
      <p class="big">${fmtDate(S.busiest.date, { weekday: 'long', month: 'long', timeZone: 'UTC' })}</p>
      ${whoStrip(S.busiestWho, '', 'Yang ngobrol hari itu')}
      <p class="muted">${S.busiestMsgs.length} bubble chat pertama hari itu, dari total ${fmt(S.busiest.n)} bubble chat</p>
      ${chatBubbles(S.busiestMsgs)}`);
  }

  // Obrolan terpanjang
  const ss = S.session;
  if (ss && ss.end - ss.start >= 60000) {
    const clock = d => `${pad(d.getHours())}.${pad(d.getMinutes())}`;
    const sw = [...ss.who.entries()].sort((a, b) => b[1] - a[1]);
    add('t-coral', `
      <p class="kicker">Obrolan terpanjang</p>
      <p class="big">Sekali duduk, kalian ngobrol nonstop selama</p>
      <h2>${durLong((ss.end - ss.start) / 60000)}</h2>
      <div class="box">
        <p class="big">${fmtDate(ss.start, { weekday: 'long', month: 'long' })}</p>
        <p>Jam <b>${clock(ss.start)}</b> sampai <b>${clock(ss.end)}</b></p>
        <p><b>${fmt(ss.n)}</b> bubble chat tanpa jeda lebih dari 30 menit</p>
      </div>
      ${whoStrip(sw, '', 'Yang ikut ngobrol')}`);
    if (S.sessionMsgs.length) {
      add('t-dark', `
        <p class="kicker">Gimana obrolan terpanjang dimulai?</p>
        <p class="big">${fmtDate(ss.start, { weekday: 'long', month: 'long' })}, jam ${clock(ss.start)}</p>
        <p class="muted">${S.sessionMsgs.length} bubble chat pertama, dari total ${fmt(ss.n)} bubble chat di obrolan itu</p>
        ${chatBubbles(S.sessionMsgs)}`);
    }
  }

  // Pembuka & penutup chat harian (patokan: hari kalender, 00.00–23.59)
  if (S.people.length >= 2 && S.openDays) {
    const dayBox = (kicker, key, days) => {
      const r = [...S.people].filter(p => p[key] > 0).sort((a, b) => b[key] - a[key]);
      const w = r[0];
      return `<div class="box">
        <p class="kicker">${kicker}</p>
        <p class="big">${esc(w.name)}</p>
        <p><b>${fmt(w[key])}</b> dari ${fmt(days)} hari (${pct(w[key], days)}%)</p>
        ${whoStrip(r.map(p => [p.name, p[key]]), ' hari')}
      </div>`;
    };
    add('t-purple', `
      <p class="kicker">Buka &amp; tutup chat</p>
      <p class="big">Siapa yang selalu mulai dan siapa yang selalu pamit?</p>
      ${dayBox('🌅 Paling sering buka obrolan di hari itu', 'first', S.openDays)}
      ${dayBox('🌙 Paling sering chat terakhir di hari itu', 'last', S.activeDays)}
      <p class="muted">Hari dihitung mulai jam ${pad(DAY_START)}.00. Pembuka = chat pertama sejak jam itu, penutup = chat terakhir sebelum hari berikutnya dimulai.</p>`);
  }

  // Tanya jawab
  const askers = S.people.filter(p => p.n >= 10 && p.q > 0);
  const answered = S.people.filter(p => p.q >= 5 && p.yes > 0);
  const qa = askers.length ? askers.reduce((a, b) => (b.q / b.n > a.q / a.n ? b : a)) : null;
  const ya = answered.length ? answered.reduce((a, b) => (b.yes / b.q > a.yes / a.q ? b : a)) : null;
  if (qa || ya) {
    add('t-pink', `
      <p class="kicker">Tanya jawab</p>
      <p class="big">${fmt(S.questions)} bubble chat berisi tanda tanya ❓</p>
      ${whoStrip(byPeople(p => p.q), '', 'Yang nanya')}
      ${qa ? `<div class="box">
        <p class="kicker">Si paling banyak tanya</p>
        <p class="big">${esc(qa.name)}</p>
        <p><b>${pct(qa.q, qa.n)}%</b> bubble chatnya pakai tanda tanya (${fmt(qa.q)} kali)</p>
      </div>` : ''}
      ${ya ? `<div class="box">
        <p class="kicker">Paling sering dijawab "iya"</p>
        <p class="big">${esc(ya.name)}</p>
        <p><b>${fmt(ya.yes)}</b> dari ${fmt(ya.q)} pertanyaannya langsung dijawab iya (${pct(ya.yes, ya.q)}%)</p>
      </div>
      <p class="muted">Dihitung kalau balasan berikutnya (maks 10 menit) diawali iya, yap, boleh, gas, atau sejenisnya.</p>` : ''}`);
  }

  // Edit & hapus pesan: demo bubble beranimasi + kartu juara + tabel per orang
  if (S.edited || S.deleted) {
    const worst = key => S.people.filter(p => p[key] > 0).reduce((a, b) => (b[key] > a[key] ? b : a), { [key]: 0 });
    const ed = worst('edit'), de = worst('del');
    const card = (p, key, icon, label) => `<div class="ed-card">
        <small>${icon} ${label}</small>
        <div class="ed-who">${avatar(p, 'sm')}<b>${esc(p.name)}</b></div>
        <span class="ed-n" data-count="${p[key]}">0</span>
        <small>${pct(p[key], p.n)}% dari chatnya</small>
      </div>`;
    const rows = S.people.filter(p => p.edit || p.del).sort((a, b) => b.edit + b.del - a.edit - a.del).slice(0, 6);
    const maxE = Math.max(1, ...rows.map(p => p.edit)), maxD = Math.max(1, ...rows.map(p => p.del));
    add('t-coral', `
      <p class="kicker">Edit &amp; hapus bubble chat</p>
      <h2 class="ed-title">Ada yang disesali, ada yang cuma typo 👀</h2>
      <div class="ed-demo" aria-hidden="true">
        <div class="ed-msg ed-fix">nanti aku kabarin <span class="ed-swap"><s>bsk</s><b>besok</b></span><i class="ed-tag">Diedit</i></div>
        <div class="ed-msg ed-del"><span class="ed-orig">eh salah kirim grup 😳</span><span class="ed-gone">🚫 Bubble chat ini telah dihapus</span></div>
      </div>
      <div class="ed-duo">
        ${S.edited ? card(ed, 'edit', '✏️', 'Tukang edit') : ''}
        ${S.deleted ? card(de, 'del', '🗑️', 'Tukang hapus') : ''}
      </div>
      <div class="ed-table">
        <div class="ed-row ed-headrow"><span></span><span>✏️ ${fmt(S.edited)} diedit</span><span>🗑️ ${fmt(S.deleted)} dihapus</span></div>
        ${rows.map(p => `<div class="ed-row">
          <span class="ed-name">${avatar(p, 'xs')}${esc(p.name)}</span>
          <span class="ed-bar"><i class="ed-e" data-w="${p.edit / maxE * 100}"></i><b>${fmt(p.edit)}</b></span>
          <span class="ed-bar"><i class="ed-d" data-w="${p.del / maxD * 100}"></i><b>${fmt(p.del)}</b></span>
        </div>`).join('')}
      </div>
      ${S.edited ? '' : '<p class="muted">Nggak ada bubble chat edit yang terdeteksi. Ekspor dari versi WhatsApp lama biasanya nggak mencatat edit.</p>'}`);
  }

  // Sapaan & kata andalan
  if (S.greet.length) {
    add('t-green', `
      <p class="kicker">Sapaan &amp; kata andalan</p>
      <p class="big">Berapa kali kalian bilang…</p>
      <div class="greet">${S.greet.map(g => `
        <div class="greet-row">
          <span class="g-ico">${g.icon}</span>
          <div><b>${g.label}</b><small>paling sering: ${esc(g.who)} (${fmt(g.n)}×)</small></div>
          <span class="g-n">${fmt(g.total)}×</span>
          <div class="g-share">${bar(parts(g.by, g.total), g.total, [20, 8])}</div>
        </div>`).join('')}
      </div>
      <div class="share-lg">${S.people.slice(0, 6).map(p => `<span><i style="${paint(p.name)}"></i>${esc(p.name)}</span>`).join('')}${S.people.length > 6 ? `<span><i style="${paint('')}"></i>Lainnya</span>` : ''}</div>`);
  }

  // Link & media
  if (S.linkTotal || S.media) {
    const linker = S.people.reduce((a, b) => (b.links > a.links ? b : a));
    const medier = S.people.reduce((a, b) => (b.media > a.media ? b : a));
    const topM = [...S.mediaM.entries()].sort((a, b) => b[1] - a[1])[0];
    const KIND = { photo: ['🖼️', 'Foto'], video: ['🎬', 'Video'], sticker: ['🎭', 'Stiker'], other: ['📎', 'Lainnya'] };
    add('t-navy', `
      <p class="kicker">Link &amp; media</p>
      ${S.linkTotal ? `<div class="box">
        <p class="kicker">🔗 Si paling rajin share link</p>
        <p class="big">${esc(linker.name)}</p>
        <p><b>${fmt(linker.links)}</b> link, dari total ${fmt(S.linkTotal)} link</p>
        ${whoStrip(byPeople(p => p.links))}
      </div>` : ''}
      ${S.media ? `<div class="box">
        <p class="kicker">📸 Si paling rajin kirim media</p>
        <p class="big">${esc(medier.name)}</p>
        <p><b>${fmt(medier.media)}</b> media, dari total ${fmt(S.media)}</p>
        ${whoStrip(byPeople(p => p.media))}
      </div>
      <div class="chips">${Object.entries(S.kinds).filter(([, n]) => n).map(([k, n]) => `<span class="chip"><span class="e">${KIND[k][0]}</span>${KIND[k][1]} ${fmt(n)}</span>`).join('')}</div>
      ${topM ? `<p class="muted">Paling banyak media di bulan ${MON[topM[0] % 12]} ${Math.floor(topM[0] / 12)}: ${fmt(topM[1])} media.</p>` : ''}` : ''}`);
  }

  // 7. Emoji + porsi pemakainya
  if (S.emojis.length) {
    const [e0, n0, w0] = S.emojis[0], p0 = parts(w0, n0);
    add('t-pink', `
      <p class="kicker">Emoji andalan</p>
      <div class="emoji-hero">${esc(e0)}</div>
      <p class="big">dipakai ${fmt(n0)} kali</p>
      <p class="muted">Paling sering dipakai <b>${esc(w0[0][0])}</b> (${pct(w0[0][1], n0)}%)</p>
      ${bar(p0, n0, [14, 6])}
      <div class="share-lg">${p0.map(([w, c], i) => `<span><i style="${paint(w)}"></i>${esc(w)} <b>${pct(c, n0)}%</b></span>`).join('')}</div>
      ${S.emojis.length > 1 ? `<div class="emo-rows">${S.emojis.slice(1, 6).map(([e, n, who]) => `
        <div class="emo-row">
          <span class="e">${esc(e)}</span>
          <span class="emo-n">${fmt(n)}</span>
          ${bar(parts(who, n), n, [101, 14])}
          <span class="emo-top"><i style="${paint(who[0][0])}"></i>${esc(who[0][0])} ${pct(who[0][1], n)}%</span>
        </div>`).join('')}</div>` : ''}`);
  }

  // 8. Kata favorit
  if (S.topWords.length) {
    add('t-dark', `
      <p class="kicker">Kata yang paling sering muncul</p>
      <ol class="words wshare">${S.topWords.map(([w, n, who]) => `
        <li>
          <div class="w-row"><span class="w-word">${esc(w)}</span><b>${fmt(n)}×</b></div>
          <div class="w-line">${bar(parts(who, n), n, [20, 8])}<small class="w-top"><i style="${paint(who[0][0])}"></i>${esc(who[0][0])} ${pct(who[0][1], n)}%</small></div>
        </li>`).join('')}
      </ol>
      <div class="share-lg">${S.people.slice(0, 6).map(p => `<span><i style="${paint(p.name)}"></i>${esc(p.name)}</span>`).join('')}${S.people.length > 6 ? `<span><i style="${paint('')}"></i>Lainnya</span>` : ''}</div>
      <p class="muted">Bonus: ada ${fmt(S.laugh)} bubble chat berisi ketawa (wkwk, haha, 😂).</p>`);
  }

  // 9. Penghargaan
  const aw = awards(S);
  if (aw.length) {
    add('t-dark', `
      <p class="kicker">Penghargaan</p>
      <h2>And the award goes to…</h2>
      <div class="awards">${aw.map(a => `
        <div class="award">
          <span class="ico">${a.icon}</span>
          <div>
            <p class="aw-t">${a.title}</p>
            <p class="aw-n">${esc(a.name)}</p>
            <p class="muted">${esc(a.detail)}</p>
          </div>
        </div>`).join('')}
      </div>`);
  }

  // 10. Ringkasan: gaya struk belanja
  const favDay = S.wd.indexOf(Math.max(...S.wd));
  const row = (k, v, cls = '') => `<div class="rc-row ${cls}"><span>${k}</span><i></i><b>${v}</b></div>`;
  const others = S.people.slice(6);
  add('t-green', `
    <div class="receipt">
      <div class="rc-head">
        <p class="rc-brand">WHATSAPP WRAPPED</p>
        <p>Struk obrolan ${esc(String(label))}</p>
        <p class="rc-name">${esc(chatName)}</p>
        <p>${fmtDate(S.first)} – ${fmtDate(S.last)}</p>
      </div>
      <div class="rc-sep"></div>
      <p class="rc-sub">Bubble chat per orang</p>
      ${S.people.slice(0, 6).map(p => row(esc(p.name), fmt(p.n))).join('')}
      ${others.length ? row(`Lainnya (${fmt(others.length)} orang)`, fmt(others.reduce((n, p) => n + p.n, 0))) : ''}
      <div class="rc-sep"></div>
      ${row('TOTAL BUBBLE CHAT', fmt(S.total), 'rc-total')}
      <div class="rc-sep"></div>
      ${row('Kata', fmt(S.words))}
      ${row('Hari aktif', fmt(S.activeDays))}
      ${row('Streak', fmt(S.streak) + ' hari')}
      ${row('Media', fmt(S.media))}
      ${row('Bubble chat dihapus', fmt(S.deleted))}
      ${row('Jam rame', pad(S.topHour) + '.00')}
      ${row('Hari favorit', DAYS[favDay])}
      ${row('Paling cerewet', esc(top[0].name))}
      ${S.emojis[0] ? row('Emoji andalan', esc(S.emojis[0][0])) : ''}
      <div class="rc-sep"></div>
      <div class="rc-bar" aria-hidden="true"></div>
      <p class="rc-foot">TERIMA KASIH SUDAH NGOBROL<br>dicetak ${fmtDate(new Date())} · tukutahu.tech</p>
    </div>
    <p class="muted">Screenshot buat dibagiin ke grup 📸</p>
    <div class="actions">
      <button data-act="again">Lihat lagi</button>
      <button data-act="home">Ganti file</button>
    </div>`);

  return out;
}

// ================== Kalender ==================
function renderCalendar() {
  const box = $('.cal');
  if (!box) return;
  const y = Math.floor(cal.month / 12), m = cal.month % 12;
  const start = Date.UTC(y, m, 1) / 864e5;
  const len = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const offset = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // minggu mulai Senin
  const utc = { timeZone: 'UTC' };

  let total = 0, active = 0, cells = '<span></span>'.repeat(offset);
  for (let i = 0; i < len; i++) {
    const key = start + i, n = cal.days.get(key) || 0;
    const level = n ? Math.ceil((n / cal.max) * 4) : 0;
    total += n;
    if (n) active++;
    cells += `<button class="day l${level}${key === cal.sel ? ' sel' : ''}" data-day="${key}" aria-label="${i + 1}: ${n} bubble chat">
      <small>${i + 1}</small><b>${n ? fmt(n) : ''}</b></button>`;
  }

  const selIn = cal.sel >= start && cal.sel < start + len;
  box.innerHTML = `
    <div class="cal-nav">
      <button data-month="-1" aria-label="Bulan sebelumnya" ${cal.month <= cal.min ? 'disabled' : ''}>‹</button>
      <strong>${new Date(Date.UTC(y, m, 1)).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', ...utc })}</strong>
      <button data-month="1" aria-label="Bulan berikutnya" ${cal.month >= cal.last ? 'disabled' : ''}>›</button>
    </div>
    <div class="cal-grid">
      ${['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => `<span class="cal-wd">${d}</span>`).join('')}
      ${cells}
    </div>
    <div class="box">
      <p class="big">${selIn ? `${fmtDate(new Date(cal.sel * 864e5), { weekday: 'long', month: 'long', ...utc })}: ${fmt(cal.days.get(cal.sel) || 0)} bubble chat` : 'Pilih tanggal 👆'}</p>
      <p class="muted">Bulan ini: ${fmt(total)} bubble chat dalam ${active} hari aktif</p>
    </div>`;
}

// ================== Navigasi story ==================
function startStory() {
  DAY_START = +$('#dayStart').value || 0;
  const y = $('#year').value;
  const msgs = y === 'all' ? ALL : ALL.filter(m => m.d.getFullYear() === +y);
  if (!msgs.length) { showMsg('Nggak ada pesan di tahun itu.', true); return; }
  const S = computeStats(msgs);
  slides = buildSlides(S, y);
  shot = null;
  $('#bars').innerHTML = slides.map(() => '<i><b></b></i>').join('');
  $('#home').hidden = true;
  $('#story').hidden = false;
  window.Scene3D?.start(S);
  go(0);
}

function closeStory() {
  $('#story').hidden = true;
  window.Scene3D?.stop();
  $('#home').hidden = false;
}

const ENTERS = ['up', 'left', 'zoom', 'right', 'blur', 'drop', 'flip', 'tilt']; // gaya animasi masuk, bergiliran per slide
function go(i) {
  if (i < 0 || i >= slides.length) return;
  cur = i;
  const frame = $('#frame'), slide = $('#slide');
  frame.className = 'frame ' + slides[i].theme;
  slide.dataset.enter = ENTERS[i % ENTERS.length];
  slide.innerHTML = slides[i].html;
  emojify(slide);
  animateEmoji(slide);
  slide.scrollTop = 0;
  [...$('#bars').children].forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'now' : ''; });
  $('.hint').hidden = i === slides.length - 1;
  $('#shareIg span').textContent = 'Share ke IG Story';
  window.Scene3D?.slide(i, slides.length, !!slide.querySelector('[data-count]'));

  renderCalendar();
  slide.querySelectorAll('[data-count]').forEach(countUp);
  setTimeout(() => {
    slide.querySelectorAll('[data-w]').forEach(el => { el.style.width = Math.max(2, +el.dataset.w) + '%'; });
    slide.querySelectorAll('[data-h]').forEach(el => { el.style.height = Math.max(2, +el.dataset.h) + '%'; });
  }, 80);
}

function countUp(el) {
  const end = +el.dataset.count, t0 = performance.now(), duration = 1200;
  const tick = now => {
    const p = Math.max(0, Math.min(1, (now - t0) / duration)); // timestamp frame pertama bisa sedikit sebelum t0
    el.textContent = fmt(end * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

$('#frame').addEventListener('click', e => {
  const act = e.target.closest('[data-act]');
  if (act) { act.dataset.act === 'again' ? go(0) : closeStory(); return; }
  const nav = e.target.closest('[data-month]'), day = e.target.closest('[data-day]');
  if (nav) cal.month += +nav.dataset.month;
  if (day) cal.sel = +day.dataset.day;
  if (nav || day) { renderCalendar(); return; }
  if (e.target.closest('button, .cal')) return;
  const r = e.currentTarget.getBoundingClientRect();
  e.clientX - r.left < r.width * 0.3 ? go(cur - 1) : go(cur + 1);
});
$('#close').addEventListener('click', closeStory);

// ================== Share ke IG Story ==================
// Slide aktif dirender jadi PNG 1080×1920 (rasio story) lalu dibuka lewat share sheet HP → pilih Instagram → Story.
// Web nggak bisa posting langsung ke IG; browser yang nggak bisa share file dapat unduhan gambarnya.
const H2C = 'https://cdn.jsdelivr.net/npm/html2canvas-pro@2.6.6/dist/html2canvas-pro.min.js';
let shot = null; // render terakhir {i, file}: dipakai lagi kalau share butuh tap kedua

const loadScript = src => new Promise((ok, fail) => {
  const s = document.createElement('script');
  s.src = src; s.onload = ok; s.onerror = fail;
  document.head.append(s);
});

async function storyImage() {
  if (!window.html2canvas) await loadScript(H2C); // baru diunduh saat pertama kali share
  // SVG Twemoji nggak punya ukuran bawaan, jadi html2canvas nggak bisa menggambarnya: kasih ukuran dulu, jadikan data URL
  const emo = new Map();
  await Promise.all([...new Set([...$('#slide').querySelectorAll('img.emoji')].map(im => im.src))].map(async src => {
    try {
      const svg = (await (await fetch(src)).text()).replace('<svg', '<svg width="256" height="256"');
      emo.set(src, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
    } catch { /* biarkan emoji ini kosong di gambar */ }
  }));
  const r = $('#frame').getBoundingClientRect();
  const h = r.height, w = Math.round(h * 9 / 16);
  const c = await html2canvas($('#frame'), {
    scale: 1920 / h, useCORS: true, backgroundColor: null, logging: false,
    windowWidth: Math.max(innerWidth, r.left + w),
    ignoreElements: el => el.matches?.('.close, .hint, .share-ig, .cta, .actions, .receipt ~ .muted'),
    onclone: doc => {
      // salinan frame dibikin 9:16 tanpa sudut bulat, animasi dimatikan (tampil di posisi akhir)
      Object.assign(doc.getElementById('frame').style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: w + 'px', height: h + 'px', borderRadius: '0' });
      doc.head.insertAdjacentHTML('beforeend', '<style>*, *::before, *::after { animation: none !important; transition: none !important; } .slide { padding-bottom: 48px; }</style>');
      doc.querySelectorAll('[data-count]').forEach(el => { el.textContent = fmt(+el.dataset.count); });
      doc.querySelectorAll('img.emoji').forEach(im => { if (emo.has(im.src)) im.src = emo.get(im.src); });
    },
  });
  const out = document.createElement('canvas');
  out.width = 1080; out.height = 1920;
  out.getContext('2d').drawImage(c, 0, 0, 1080, 1920);
  const blob = await new Promise(ok => out.toBlob(ok, 'image/png'));
  return new File([blob], `whatsapp-wrapped-${cur + 1}.png`, { type: 'image/png' });
}

$('#shareIg').addEventListener('click', async e => {
  const btn = e.currentTarget, label = btn.querySelector('span');
  if (btn.disabled) return;
  try {
    if (shot?.i !== cur) {
      btn.disabled = true; label.textContent = 'Lagi bikin gambar…';
      shot = { i: cur, file: await storyImage() };
    }
    if (navigator.canShare?.({ files: [shot.file] })) {
      await navigator.share({ files: [shot.file] });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(shot.file); a.download = shot.file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    label.textContent = 'Share ke IG Story';
  } catch (err) {
    // NotAllowedError: izin "tap" sudah kedaluwarsa selama render → gambar sudah siap, tinggal tap sekali lagi
    label.textContent = err.name === 'NotAllowedError' ? 'Gambar siap · tap lagi buat share'
      : err.name === 'AbortError' ? 'Share ke IG Story' : 'Gagal bikin gambar, coba lagi';
  } finally {
    btn.disabled = false;
  }
});

document.addEventListener('keydown', e => {
  if ($('#story').hidden) return;
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); go(cur + 1); }
  if (e.key === 'ArrowLeft') go(cur - 1);
  if (e.key === 'Escape') closeStory();
});

let touchX = null;
$('#frame').addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
$('#frame').addEventListener('touchend', e => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) go(dx < 0 ? cur + 1 : cur - 1);
  touchX = null;
});

// ================== Data contoh ==================
function makeSample() {
  const ppl = SAMPLE_PEOPLE, lines = SAMPLE_LINES;
  const hrs = [7, 8, 12, 12, 13, 17, 19, 20, 20, 21, 21, 21, 22, 22, 23, 23, 0, 1];
  const r = a => a[Math.floor(Math.random() * a.length)];
  const out = [];
  for (let d = new Date(2025, 10, 1); d <= new Date(2026, 11, 9); d.setDate(d.getDate() + 1)) {
    if (Math.random() < 0.2) continue;
    const sessions = 1 + Math.floor(Math.random() * 3);
    for (let s = 0; s < sessions; s++) {
      let t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), r(hrs), Math.floor(Math.random() * 60)).getTime();
      const n = 4 + Math.floor(Math.random() * 30);
      for (let k = 0; k < n; k++) {
        out.push({ d: new Date(t), who: r(ppl), txt: r(lines), edited: Math.random() < 0.03 });
        t += (0.2 + Math.random() * 6) * 60000;
      }
    }
  }
  return out.sort((a, b) => a.d - b.d);
}
emojify(document.body); // emoji di halaman awal
