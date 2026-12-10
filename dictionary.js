// Kamus kata & pola teks. Dimuat sebelum app.js, jadi semua konstanta ini bisa dipakai langsung.
// Mau nambah sapaan, kata ketawa, atau stopword? Cukup edit file ini.

// ---------- Nama hari & bulan ----------
const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MON = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

// ---------- Pesan sistem, media, dan pesan dihapus ----------
const RE_SYS = /pinned|unpinned|menyematkan|melepas sematan|end-to-end|enkripsi|terenkripsi|created (the )?group|membuat grup|added|menambahkan|changed|mengubah|left|keluar|joined|bergabung|removed|mengeluarkan/i;
// Kejadian yang ditulis atas nama pengekspor, misal "You: You pinned a message."
const RE_SELF = /^(you|anda|kamu)$/i;            // nama pengirim = si pengekspor
const RE_SELF_EVENT = /^(you|anda|kamu)\s/i;     // teks diawali "You ..." (kejadian, bukan pesan)
const RE_BOT = /^meta\s*ai$/i;                   // pengirim bot (Meta AI): balasannya nggak dihitung
// Kalimat sistem WhatsApp yang selalu dibuang, siapa pun "pengirimnya" (sering atas nama grup)
const RE_SYS_STRICT = new RegExp([
  /^(messages and calls are end-to-end encrypted|messages to this group are now secured|pesan dan panggilan (terenkripsi|dienkripsi) (secara )?end-to-end)/,
  /\bcreated (the )?group\b|\bmembuat grup\b/,
  /\badded you\.?$|\bmenambahkan (anda|kamu)\.?$/,
  /joined using this group's invite link|bergabung (menggunakan|dengan|melalui) tautan undangan/,
  /changed (the subject|this group's icon|the group description|the group name|this group's settings|the settings)/,
  /mengubah (subjek|ikon grup|deskripsi grup|nama grup|setelan grup)/,
  /security code with .+ changed|kode keamanan .+ berubah/,
  /(turned (on|off)|mengaktifkan|menonaktifkan) (disappearing messages|pesan sementara)/,
  /you're now an admin|sekarang (adalah )?admin/,
].map(r => r.source).join('|'), 'i');
const RE_EDIT = /<(this message was edited|pesan ini diedit)>/gi;
const RE_MEDIA = /omitted|tidak disertakan|dihilangkan|file attached|file terlampir|<media/i;
const RE_DEL = /pesan ini (telah )?dihapus|menghapus pesan ini|this message was deleted|you deleted this message/i;

// ---------- Ketawa & jawaban "iya" ----------
const RE_LAUGH = /(wk){2,}|(ha){2,}|(he){3,}|(hi){3,}|xixi|awok|\blol\b|lmao|[\u{1F602}\u{1F923}]/iu;
const RE_LAUGH_W = /wkwk|kwkw|haha|hehe|hihi|xixi|awok/;
const RE_YES = /^(iya+h?|iy+a+|ya+h?|yap|yup|yoi|yes|betul|bener|boleh|gas+|siap)(?![\p{L}])/iu;

// ---------- Sapaan & kata andalan ----------
const GREET = [
  { k: 'pagi', icon: '🌅', label: 'Pagi', re: /\b(pagi|morning)\b/ },
  { k: 'malam', icon: '🌙', label: 'Malam', re: /\b(malam|mlm|night)\b/ },
  { k: 'hati', icon: '🛵', label: 'Hati-hati', re: /\b((ha|a)ti[- ]?(ha|a)ti|take care)\b/ },
  { k: 'otw', icon: '📍', label: 'OTW', re: /\botw\b/ },
  { k: 'makasih', icon: '🙏', label: 'Makasih', re: /\b(makasih|makasi|terima kasih|thanks|thx|tengkyu)\b/ },
  { k: 'maaf', icon: '🙇', label: 'Maaf', re: /\b(maaf|sorry|sori)\b/ },
];

// ---------- Stopword (kata yang diabaikan di "kata paling sering") ----------
const STOP = new Set(`yang dan di ke dari ini itu aku kamu kau lu lo gue gua gw saya kita kami mereka dia ada apa aja ajaa saja juga udah udh sudah belum blm lagi mau gak ga nggak ngga enggak engga tidak tdk bukan bisa jadi sama buat untuk utk dengan dgn karena krn kalau kalo klo tapi atau ato pun nya sih kok dong deh nih tuh lah kan yaa iya iyaa yah yuk ayo oke okay sip emang emg banget bgt gitu gini gimana gmn kenapa knp kapan dimana mana siapa tadi nanti ntar terus trus trs abis habis masih msh baru cuma cuman paling lebih semua kayak kyk kaya jam hari adalah akan pada oleh dalam the and you that this with for are was have just not but what can get your all she him her his they them will its i'm don't dont like yes yeah omitted media deleted pesan dihapus image video sticker null https http www com`.split(/\s+/));

// ---------- Data contoh ("Coba pakai chat contoh") ----------
const SAMPLE_PEOPLE = ['Andi', 'Andi', 'Andi', 'Andi', 'Sari', 'Sari', 'Sari', 'Bimo', 'Bimo', 'Dewi'];
const SAMPLE_LINES = ['wkwkwk sumpah ngakak', 'otw ya', 'udah makan belum?', 'gas nanti malem', '😂😂😂', 'mantap 🔥',
  'besok jadi ngopi?', 'haha iya bener banget', 'capek kerja hari ini 😭', '<Media tidak disertakan>', 'oke siap 👍',
  'nonton bioskop yuk', 'macet parah di jalan', 'kangen kalian ❤️', 'kopi susu gula aren enak', 'gajian kapan sih 😭',
  'meeting mulu', 'weekend ke pantai?', 'wkwk dasar', 'ngopi dimana nih ☕', 'Pesan ini telah dihapus', 'setuju 👍',
  'selamat pagi semua', 'selamat malam', 'hati-hati di jalan ya', 'makasih ya', 'maaf telat', 'jadi ke sana?', 'iya gas',
  'yap boleh', 'cek ini https://youtu.be/abc123', 'sticker omitted', 'image omitted', 'video omitted'];

// ---------- Animasi emoji di slide (emoji -> jenis gerakan, lihat .ae-* di style.css) ----------
// Emoji yang nggak ada di sini dapat gerakan "bob" (naik-turun pelan).
const EMOJI_ANIM = Object.fromEntries(Object.entries({
  flicker: '🔥',
  look: '👀',
  hop: '🦗',
  wave: '👋',
  beat: '❤️💖💕💗💓😍🥰👍',
  shake: '😂🤣😭😆😹',
  sway: '🌙🌅☕🍜',
  spin: '☀️⚙️',
  zap: '⚡',
  crawl: '🐢',
  flip: '⏳⌛',
  flap: '🦇',
  float: '👻',
  drive: '🛵🚌🚗',
  bow: '🙇🙏',
  tilt: '❓🤔❗',
  wiggle: '✏️🗑️🔗📎📜🗣️🖼️🎬🎭',
  twinkle: '✨💡🌟⭐👑',
  flash: '📸📷',
  drop: '📍',
}).flatMap(([kind, list]) => Array.from(list.replace(/\uFE0F/g, '')).map(e => [e, kind])));
