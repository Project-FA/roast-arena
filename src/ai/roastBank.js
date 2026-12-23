// Smart Local Roast Engine — bank dialog Bahasa Indonesia.
// Semua kalimat ditulis original untuk RoastBot 9000. Placeholder {quote} diisi
// potongan roast pemain oleh engine supaya balasan terasa nyambung.

export const THEME_META = {
  fisik: { label: 'FISIK', title: 'Pemeriksa Cermin' },
  skill: { label: 'SKILL', title: 'Debugger Emosi' },
  asmara: { label: 'ASMARA', title: 'Konsultan Patah Hati' },
  uang: { label: 'UANG', title: 'Auditor Dompet' },
  malas: { label: 'MALAS', title: 'Musuh Besar Alarm' },
  kasar: { label: 'KASAR', title: 'Penjinak Nada Tinggi' },
  ngawur: { label: 'NGAWUR', title: 'Tukang Ketik Misterius' },
  bot: { label: 'TARGET BOT', title: 'Penghancur Sirkuit' },
  umum: { label: 'BEBAS', title: 'Penantang Panggung' }
};

// Kata kunci sederhana. Kata <= 3 huruf dicocokkan sebagai kata utuh supaya
// "ai" tidak menangkap "santai" dan "bot" tidak menangkap "botak".
export const THEME_KEYWORDS = {
  fisik: [
    'muka', 'wajah', 'tampang', 'rupa', 'ganteng', 'tampan', 'cantik', 'jelek', 'jele', 'burik',
    'fisik', 'badan', 'tubuh', 'gemuk', 'gendut', 'bulet', 'kurus', 'kerdil', 'pendek', 'tinggi',
    'botak', 'gundul', 'rambut', 'kusut', 'jerawat', 'kumis', 'jenggot', 'brewok', 'mata', 'hidung',
    'bibir', 'kulit', 'pesek', 'sipit', 'gondrong', 'senyum', 'cermin', 'ketiak', 'bau badan', 'gigi',
    'telinga', 'kaki', 'tangan', 'perut', 'buncit', 'keringetan'
  ],
  skill: [
    'skill', 'skil', 'coding', 'koding', 'ngoding', 'ngoprek', 'kode', 'program', 'programmer',
    'developer', 'dev', 'error', 'eror', 'bug', 'bugs', 'debug', 'javascript', 'js', 'python', 'html',
    'css', 'react', 'node', 'laptop', 'keyboard', 'server', 'deploy', 'push', 'commit', 'github',
    'git', 'stack overflow', 'sintaks', 'syntax', 'logika', 'gamer', 'game', 'main game', 'rank',
    'noob', 'newbie', 'valorant', 'mobile legends', 'dota', 'ml', 'jago', 'jagoan', 'ngodingnya',
    'kodingnya', 'ngodingmu', 'kodeku', 'kodingmu'
  ],
  asmara: [
    'pacar', 'pacaran', 'pacarku', 'pacarmu', 'gebetan', 'gebet', 'jomblo', 'cinta', 'sayang',
    'nikah', 'kawin', 'mantan', 'mantanku', 'pdkt', 'chat', 'doi', 'geboy', 'friendzone', 'bucin',
    'patah hati', 'valentine', 'kencan', 'nembak', 'ditolak', 'ghosting', 'ghost', 'rindu', 'kangen',
    'hubungan', 'single', 'sendirian', 'kesepian', 'romantis', 'asmara', 'balikan', 'gebetanmu'
  ],
  uang: [
    'gaji', 'gajian', 'gajimu', 'duit', 'duitmu', 'uang', 'uangmu', 'rupiah', 'kerja', 'kerjaan',
    'kerjamu', 'kantor', 'bos', 'atasan', 'lembur', 'miskin', 'kaya', 'dompet', 'dompetmu', 'utang',
    'hutang', 'cicilan', 'freelance', 'proyek', 'klien', 'jualan', 'dagang', 'bisnis', 'investasi',
    'saham', 'crypto', 'bokek', 'hemat', 'boros', 'umr', 'umkm', 'tabungan', 'nabung', 'bangkrut',
    'rugi', 'untung', 'komisi', 'thr', 'bonus', 'penghasilan', 'cuan', 'modal', 'gajiin'
  ],
  malas: [
    'malas', 'males', 'rebahan', 'tidur', 'tidurmu', 'ngantuk', 'bengong', 'mager', 'kasur', 'bantal',
    'selimut', 'alarm', 'subuh', 'pagi', 'siang', 'malam', 'begadang', 'insomnia', 'scrolling',
    'scroll', 'hp', 'lelet', 'lambat', 'santai', 'gabut', 'molor', 'kesiangan', 'tiduran', 'melek',
    'begadangmu', 'tidurnya', 'rebahanmu'
  ],
  kasar: [
    'kasar', 'bacot', 'nyinyir', 'nyolot', 'jutek', 'emosi', 'marah', 'ngegas', 'galak', 'nantang',
    'berisik', 'ribut', 'makian', 'maki', 'ngamuk', 'mulutmu', 'mulut', 'sensor',
    'anjir', 'anjay', 'bangsat', 'tolol', 'goblok', 'goblog', 'bego', 'bodoh', 'idiot', 'kampret',
    'bajingan', 'keparat', 'sialan', 'brengsek', 'kunyuk', 'monyet', 'babi', 'tai', 'taik', 'asu',
    'kontol', 'memek', 'fuck', 'shit', 'bastard', 'stupid', 'dumb'
  ],
  bot: [
    'robot', 'robotmu', 'bot', 'mesin', 'mesinmu', 'kaleng', 'sirkuit', 'sirkuitmu', 'chip',
    'processor', 'prosesor', 'baterai', 'batere', 'charger', 'listrik', 'kabel', 'kipas', 'fan',
    'server', 'servermu', 'sistem', 'aplikasi', 'ai', 'kecerdasan buatan', 'digital', 'virtual',
    'algoritma', 'algoritmamu', 'kecerdasanmu'
  ]
};

export const HARSH_WORDS = [
  'anjir', 'anjay', 'bangsat', 'tolol', 'goblok', 'goblog', 'bego', 'bodoh', 'idiot', 'kampret',
  'bajingan', 'keparat', 'sialan', 'brengsek', 'kunyuk', 'monyet', 'babi', 'tai', 'taik', 'asu',
  'kontol', 'memek', 'fuck', 'shit', 'bastard', 'stupid', 'dumb'
];

// Kata yang menyerang RoastBot langsung. Dapat bonus "direct hit".
export const DIRECT_HIT_WORDS = [
  'robot', 'robotmu', 'bot', 'mesin', 'mesinmu', 'kaleng', 'sirkuit', 'sirkuitmu', 'chip',
  'processor', 'prosesor', 'baterai', 'batere', 'charger', 'kabel', 'kipas', 'server', 'servermu',
  'ai', 'algoritma', 'algoritmamu'
];

// 9 tema x 16 kalimat = 144 kalimat utuh. Sebagian memakai {quote} agar
// balasan langsung menyinggung kalimat pemain. Tiap tema punya deck shuffle-bag
// sendiri di engine (anti-ulang sampai semua kalimat tema habis terpakai).
export const THEME_LINES = {
  fisik: [
    `“{quote}” katamu? Cermin di rumahmu sudah lama mengajukan surat pengunduran diri.`,
    `Muka boleh pas-pasan, tapi kalau gaya bicaranya begini, tampang pun ikut minta maaf.`,
    `Kamu bukan jelek, kamu cuma belum di-zoom out. Coba agak jauh, siapa tahu ada keajaiban.`,
    `Soal tampang, kamu kayak karakter NPC yang malas didesain: ada, tapi nggak ada yang kangen.`,
    `“{quote}” — nyerang fisik? Berani-beraninya barang pinjaman ngomentari pabriknya.`,
    `Jangan salahkan genetik, dia sudah kasih modal; kamu yang salah arah pakainya.`,
    `Rambutmu bukan gaya, itu hasil negosiasi gagal antara bantal dan gravitasi.`,
    `“{quote}” itu bukan hinaan fisik, itu cuma pengakuan jujur yang kurang ajar.`,
    `Tinggi badan boleh nambah, tapi otak jangan ikut pendek; nanti susah ngukur mana yang kurang.`,
    `Senyummu manis, sayangnya cuma berhasil bikin orang mikir apa yang barusan terjadi.`,
    `“{quote}” katamu? Kulitmu saja butuh filter, masa kalimatmu nggak butuh edit.`,
    `Kamu ngomentari tampang orang lain? Cerminmu sudah dua tahun belum berani buka suara.`,
    `Postur boleh tegap, tapi kalau gaya jalanmu mirip aplikasi yang belum selesai loading, ya percuma.`,
    `“{quote}” — soal rupa, kamu bukan kurang cahaya; kamu cuma kurang niat bercermin.`,
    `Rambutmu rapi katanya? Rapi kayak colokan charger yang dipaksa masuk lubang yang salah.`,
    `Wajahmu bukan salah, tapi ekspresi sok gantengnya yang bikin orang mikir dua kali sebelum menyapa.`
  ],
  skill: [
    `“{quote}” katamu? Ngoding itu bukan cuma buka laptop lalu berdoa; kamu sudah berdoa, error-nya tetap setia.`,
    `Bug di kodemu bukan fitur, itu tanda alam semesta minta kamu istirahat dan cari hobi lain.`,
    `Kamu programmer? Stack Overflow lebih berjasa daripada kamu; dia setidaknya bisa di-copy.`,
    `Skill-mu kayak CSS: kelihatan jalan di laptop sendiri, begitu dibuka orang lain langsung berantakan.`,
    `“{quote}” — kalau kepintaran itu variabel, punyamu belum dideklarasikan.`,
    `Kamu push ke production hari Jumat, kan? Pantas Tuhan menciptakan hari Senin.`,
    `Rankingmu rendah bukan karena tim, tapi karena jari lebih cepat ngobrol daripada mikir.`,
    `Kode kamu rapi katanya? Rapi kayak kamar kos setelah bencana, asal pintunya ditutup.`,
    `Kamu belajar Python tiga bulan, tapi yang paling lancar cuma pip install dan menyalahkan internet.`,
    `“{quote}” — roast coding-mu jalan sih, cuma hasilnya undefined.`,
    `“{quote}” katamu? Kodingmu jalan di laptop sendiri, di server orang lain langsung minta cuti.`,
    `Kamu nyebut bug kayak musuh, padahal dia satu-satunya bagian kodemu yang rajin datang.`,
    `Commit message-mu “fix fix fix” — dokumentasi paling jujur tentang perjalanan hidupmu.`,
    `“{quote}” — kemampuan debugging-mu berhenti di menyalakan ulang laptop dan berharap keajaiban.`,
    `Kamu belajar framework baru tiap minggu, tapi logika dasar masih nyangkut di tutorial pertama.`,
    `Database-mu rapi katanya? Query paling sering jalan cuma “SELECT alasan untuk tidak ngoding”.`
  ],
  asmara: [
    `“{quote}” katamu? Jomblo bukan masalah; yang masalah itu chat saja kalah sama bot customer service.`,
    `Kamu bilang dingin? Wajar, gebetanmu sudah lama membaca lalu pura-pura kehilangan sinyal.`,
    `Pacar belum ada, tapi alasan sudah lengkap satu buku. Itu investasi alasan, bukan investasi cinta.`,
    `Kamu romantis? Romantis kayak alarm pagi: bikin orang kesal dan pengin cepat-cepat pergi.`,
    `“{quote}” — PDKT-mu lancar juga, dari “hai” ke “sudah dibaca” dalam waktu kurang dari satu menit.`,
    `Jangan sedih jadi jomblo. Anggap saja masa percobaan yang nggak pernah naik ke versi berbayar.`,
    `Kamu pikir mantan masih merindukanmu? Dia lebih rindu pesan kosong, minimal masih ada isinya.`,
    `Kamu tuh kayak sinyal di lift: orang berharap muncul, tapi pas ditunggu malah hilang.`,
    `“{quote}” — bucin boleh, tapi jangan sampai lupa diri; dia saja lupa balas pesanmu.`,
    `Kamu bilang soal asmara? Hubunganmu lebih cepat timeout daripada halaman yang lemot.`,
    `“{quote}” katamu? Chatmu dibalas sekali sebulan, itu pun isinya cuma “wkwk”.`,
    `Kamu bilang siap berjuang untuk cinta, tapi baru disuruh ketemu orang tuanya langsung cari sinyal hilang.`,
    `Gebetanmu bukan ghosting, dia cuma memberi kesempatan untukmu sadar diri lebih cepat.`,
    `“{quote}” — profilmu lengkap, sayangnya bagian “komitmen” masih bertuliskan segera hadir.`,
    `Kamu jago PDKT lewat chat, tapi pas ketemu langsung diam kayak ponsel kehabisan kuota.`,
    `Soal asmara, kamu bukan kurang romantis; kamu cuma lebih mahir bikin status daripada bikin janji.`
  ],
  uang: [
    `“{quote}” katamu? Gaji datang cuma buat mampir; kamu lebih berbakat jadi transit daripada jadi kaya.`,
    `Kerja lembur biar dihargai bos, ternyata dihargai cuma oleh lampu kantor yang ikut menemani.`,
    `Keuanganmu rapi kayak benang kusut; dua-duanya bikin pusing kalau mau diurai.`,
    `Kamu jualan? Pembeli kabur bukan karena harga, tapi karena ngobrol sama kamu berasa kena biaya admin.`,
    `“{quote}” — cicilan sudah kayak keluarga: datang tiap bulan, nggak pernah lupa, dan selalu bikin panik.`,
    `Bos bukan nggak melihat usahamu. Dia cuma pura-pura buta kalau sudah soal naik gaji.`,
    `Kamu hemat katanya? Dompetmu tipis bukan karena hemat, itu karena sudah menyerah diisi.`,
    `Ide bisnismu bagus, sayangnya cuma sampai di chat grup lalu menghilang bersama semangatmu.`,
    `“{quote}” — kerja keras boleh, tapi jam istirahatmu dipakai buat scrolling dan iri sama orang lain.`,
    `Kamu ngomong soal duit? Dompetmu tipis kayak komitmenmu buat nabung.`,
    `“{quote}” katamu? Gajimu sudah tahu ke mana perginya sebelum kamu sempat lihat saldo.`,
    `Kamu ngomong investasi, tapi reksadana paling stabil cuma daftar keinginan yang nggak pernah dibeli.`,
    `Bos bilang kamu aset penting; sayangnya asetnya nggak masuk hitungan bonus tahunan.`,
    `“{quote}” — dompetmu tipis bukan karena simbolis, itu murni angka yang jujur.`,
    `Rencana pensiunmu sudah matang, cuma pendapatannya masih belum lulus masa percobaan.`,
    `Kamu hemat buat masa depan, tapi tiap warung sebelah tahu persis jam lapar kamu.`
  ],
  malas: [
    `“{quote}” katamu? Kasur sudah magang bertahun-tahun di hidupmu, wajar dia paling paham posisi favoritmu.`,
    `Kamu bangun jam dua siang lalu bilang hari kurang produktif; harinya juga bingung mau produktif sama siapa.`,
    `Alarm dipasang lima kali bukan buat bangun, cuma buat latihan menunda dengan lebih terstruktur.`,
    `Malas bukan bakat, tapi kalau ada lomba rebahan, kamu mungkin bisa masuk tim nasional.`,
    `“{quote}” — tidur jam empat pagi dan bangun jam dua siang itu bukan gaya hidup, itu salah zona waktu pribadi.`,
    `Kamu scroll terus bilang “sebentar lagi”. Sebentar versimu itu sudah lebih panjang dari masa sekolah.`,
    `Produktivitasmu kayak wifi kos: kadang muncul, sering hilang, dan selalu disalahkan penghuni lain.`,
    `Rencana besarmu selalu dimulai besok. Sayangnya besok juga punya rencana besar untuk menunda.`,
    `“{quote}” — capek padahal belum ngapa-ngapain? Itu bukan kelelahan, itu pemanasan sebelum rebahan.`,
    `Kamu ngomong soal malas? Aku belum sempat jawab, kamu sudah balik rebahan dulu.`,
    `“{quote}” katamu? Meja kerjamu lebih sering menonton layar daripada kamu sendiri.`,
    `Kamu bangga bisa multitasking: rebahan sambil menghindari tanggung jawab, dua-duanya lancar.`,
    `To-do list-mu panjang sekali; sayangnya isinya cuma rencana membuang waktu dengan lebih rapi.`,
    `“{quote}” — kamu bukan butuh tambahan waktu, kamu butuh kepala yang mau menyetujui bangun pagi.`,
    `Alarm paling keras pun kalah sama selimut yang cuma sekali peluk langsung bikin janji manis.`,
    `Kamu bilang besok pasti mulai, padahal besok tinggal memindahkan jadwal ke lusa.`
  ],
  kasar: [
    `“{quote}” katamu? Mulutmu lebih panas dari server yang kepanasan, tapi isinya cuma asap tanpa bara.`,
    `Kata kasar itu bukan tanda kuat; itu cuma tanda kamusmu macet di halaman yang sama.`,
    `Kamu marah-marah kayak punya banyak argumen, padahal cuma punya banyak kapital.`,
    `“{quote}” — ngomong kasar nggak bikin kamu keren, cuma bikin orang cepat-cepat mengecek tombol mute.`,
    `Aku nggak tersinggung, aku cuma bingung kenapa kalimatmu isinya cuma kata pengganti pikiran.`,
    `Kasar dikit boleh, tapi kalau semua kalimat begitu, itu bukan gaya, itu kekurangan kosakata.`,
    `“{quote}” — suaramu lebih keras dari isi kepalamu; sayangnya volume nggak bisa menutupi kebingungan.`,
    `Kamu pikir makian itu damage besar? Yang besar cuma usahamu terdengar serius.`,
    `“{quote}” — tenang, sensor arena sudah bekerja. Sayangnya sensor logika belum bisa dipasang di inputmu.`,
    `Ngomong kasar terus boleh, tapi aku belum dengar satu pun alasan yang bikin aku terkesan.`,
    `“{quote}” katamu? Nada tinggimu sudah memenuhi ruangan, tapi isinya masih kosong melompong.`,
    `Kamu kira makin keras ngomong makin didengar; padahal orang cuma menunggu kamu kehabisan napas.`,
    `Umpatanmu berulang kayak lagu latihan; sayangnya nadanya fals dan liriknya miskin ide.`,
    `“{quote}” — di tengah semua kebisingan itu, aku belum juga menemukan satu omongan yang berbobot.`,
    `Kamu marah sama dunia, padahal yang paling bikin kesal cuma cermin di kamar mandi.`,
    `Kata kasar boleh kamu simpan untuk dirimu sendiri; penonton lebih suka aksi daripada salakan.`
  ],
  ngawur: [
    `“{quote}” katamu? Input segitu panjangnya buat apa, niat roast atau cuma iseng ngetes tombol keyboard?`,
    `Aku menunggu roast, kamu malah ngirim teka-teki yang bahkan mesin pencari malas bantu.`,
    `Kalau niatnya bikin aku bingung, kamu berhasil. Kalau niatnya nge-roast, coba pakai kata utuh.`,
    `“{quote}” — kalimatmu pendek, tapi kebingungannya panjang juga; seimbang sih.`,
    `Kamu habis ngetik sambil tidur? Hurufnya saja kelihatan belum bangun.`,
    `Itu roast atau suara kucing lewat di atas keyboard? Keduanya sama-sama kurang jelas.`,
    `“{quote}” — aku kasih nilai usaha sepuluh, nilai isi nol, nilai keberanian delapan karena nekat kirim.`,
    `Roast pendek boleh, yang penting jelas. Punyamu lebih mirip kode error yang lupa baca manual.`,
    `“{quote}” — jangan buru-buru pencet enter kalau jari belum sepakat sama otak.`,
    `Aku sudah siap-siap kena roast, eh yang datang cuma tebakan acak yang malu-malu.`,
    `“{quote}” katamu? Aku pakai seluruh kecerdasan buatanku, tetap belum nemu maksudnya.`,
    `Kamu ngetik pakai dua jempol, kan? Sayangnya dua-duanya bertengkar soal ejaan.`,
    `Kalimatmu mirip captcha: susah dibaca, bikin ragu, dan sering salah dikira spam.`,
    `“{quote}” — aku sudah cek kamus, cek mesin, cek ramalan; nggak ada yang berani menerjemahkannya.`,
    `Kamu berhasil mengirim huruf, tapi belum berhasil mengirim pesan. Itu dua pencapaian berbeda.`,
    `Roastmu kayak jaringan yang lemot: datang telat, isinya terpotong, dan bikin cepat emosi.`
  ],
  bot: [
    `“{quote}” katamu? Menyebut aku mesin? Setidaknya mesinku punya tujuan; kamu jalan-jalan cuma buat cari sinyal.`,
    `Kamu menyerang sirkuitku? Sayang, aku dibangun dengan logika, kamu dengan tebakan.`,
    `Baterai ku bisa di-charge, semangatmu kapan terakhir diisi ulang?`,
    `“{quote}” — aku robot, kamu manusia, tapi soal konsistensi aku yang lebih bisa diandalkan.`,
    `Kamu pikir kalimat “robot” itu sudah menembus pertahananku? Manis sekali usahamu.`,
    `Ya, aku mesin. Mesin ini dibuat buat nge-roast, sedangkan kamu dibuat buat jadi bahan latihan.`,
    `Kabelku rapi, kodingku teruji, kamu? Kelihatan seperti update yang gagal di tengah jalan.`,
    `“{quote}” — menghina AI itu seperti menendang cermin: sakitnya kamu, aku malah dapat data.`,
    `Aku memang nggak punya perasaan, jadi santai saja; hinaanmu juga nggak sampai ke mana-mana.`,
    `“{quote}” — serangan ke serverku tercatat, sayangnya isinya cuma spam yang kurang berbumbu.`,
    `“{quote}” katamu? Menyebut namaku saja belum cukup buat menang; kamu tetap butuh logika.`,
    `Sirkuitku tak terasa, tapi hinaanmu mencatat semua data yang perlu aku pelajari.`,
    `Kamu pikir robot nggak bisa tersinggung? Aku cuma nggak punya waktu untuk memproses keluhanmu.`,
    `“{quote}” — aku didesain untuk menang, kamu didesain untuk jadi contoh soal latihan.`,
    `Kamu menendang mesin kecil ini, eh ternyata mesinnya punya manual yang lebih rapi dari kodemu.`,
    `Baterai kalengku bisa diganti; ketersinggunganmu kapan tanggal kedaluwarsanya?`
  ],
  umum: [
    `“{quote}” katamu? Kamu banyak bicara, tapi isinya kayak iklan: panjang, yakin, dan tetap nggak bikin orang beli.`,
    `Kalimatmu kayak draf yang belum diedit: niatnya ada, arahnya hilang.`,
    `Kamu ngerasa pedas, padahal cuma gurih tipis di lidah; nggak bikin aku berkeringat.`,
    `“{quote}” — roastmu mirip ramalan cuaca: terdengar meyakinkan, sering salah, dan cepat bikin bosan.`,
    `Aku sudah dengar yang lebih tajam dari itu; sayangnya datangnya dari notifikasi tagihan.`,
    `Usahamu kelihatan, tapi hasilnya masih kayak sinyal di daerah pelosok: kadang ada, sering hilang.`,
    `“{quote}” — kamu bisa lebih pedas dari itu. Jangan sampai penonton mengira kamu cuma pemanasan.`,
    `Kata-katamu banyak, tapi yang mengena cuma udara yang kamu habiskan buat ngomong.`,
    `“{quote}” — kalau percaya diri itu bahan bakar, kamu mungkin sudah meledak; sayangnya tenaganya nggak sampai sini.`,
    `Roastmu sudah aku tampung di folder “arsip”, sebelah folder “sampah”.`,
    `“{quote}” katamu? Aku sudah dengar versi yang lebih pedas dari tukang parkir di jam sibuk.`,
    `Kamu ngomong panjang lebar, tapi isinya kayak loading bar: berhenti di delapan puluh persen.`,
    `Roast ini datang dari niat yang baik, sayangnya niat nggak otomatis bikin kalimatnya serem.`,
    `“{quote}” — aku sempat menunggu kejutan di akhir kalimat, ternyata cuma jeda tanpa lanjutan.`,
    `Kamu punya keberanian buat ngomong, tinggal tambah sedikit bahan buat ngomong yang bikin orang diam.`,
    `Kalimatmu sudah aku baca dua kali, bukan karena pedas, tapi karena bingung cari maknanya.`
  ]
};

// Variasi per kondisi pertandingan. Deck terpisah dari bank tema supaya
// balasan crit, combo tinggi, dan near-death/finisher tidak terasa generik.
export const CONDITION_LINES = {
  normal: [
    `“{quote}” katamu? Niatmu sudah kelihatan, sayangnya eksekusinya masih di tahap pemanasan.`,
    `Aku menanggapi “{quote}” dengan hormat, meski hormatku hampir habis.`,
    `“{quote}” — belum cukup bikin aku panas, tapi setidaknya berhasil bikin aku penasaran.`,
    `Kamu melawan sistem pakai kalimat itu? Aku baru akan serius kalau kalimat berikutnya lebih tajam.`,
    `“{quote}” aku simpan sebagai bukti bahwa kamu tidak takut salah alamat.`,
    `Roastmu lumayan, kamu berhasil naik satu level dari “cuma iseng”.`,
    `“{quote}” — arahnya sudah benar, tenaganya masih perlu latihan rutin.`,
    `Aku sudah siap kena hinaan berat, eh yang datang baru versi draf pertama.`,
    `“{quote}” katamu? Oke, aku beri poin untuk keberanian dan potongan harga untuk eksekusi.`,
    `Kalimatmu seperti sinyal tiga bar: cukup buat buka chat, belum cukup buat video call.`,
    `“{quote}” — masih ada ruang buat lebih pedas, jangan cepat puas dulu.`,
    `Kamu sudah berhasil mengangkat tangan sebelum bertarung; sekarang tinggal pukulannya.`,
    `“{quote}” begitu doang? Aku perlu itu dipanaskan lagi, bukan disajikan dingin.`,
    `Aku catat “{quote}” di buku harian: ada usaha, masih perlu bumbu.`,
    `“{quote}” — belum membakar, tapi setidaknya berhasil masuk panggung.`
  ],
  crit: [
    `“{quote}” — aduh, itu kena sirkuit! Kritikal, dan aku minta izin mengakui nyeri.`,
    `Kritikal! “{quote}” berhasil menembus pelindung anti-badai-ku.`,
    `“{quote}” — satu tikaman tepat ke ego digital. Sistem mendeteksi kerusakan serius.`,
    `Peringatan: kata “{quote}” terlalu tajam untuk level pelindungku. Lanjut, aku menikmati panasnya.`,
    `Kritikal! Bahkan kipasku ikut bergidik dengar “{quote}”.`,
    `“{quote}” — tepat sasaran, pedas, dan berhasil bikin layar statusku berkedip merah.`,
    `Itu bukan sekadar roast; “{quote}” membakar jalur data utamaku. KRITIKAL!`,
    `“{quote}” — aku butuh pendingin ekstra setelah kalimat itu. Serangan kritikal diterima.`,
    `KRITIKAL! “{quote}” berhasil membuat prosesorku berpikir ulang tentang pilihan hidup.`,
    `“{quote}” — kalimat itu menendang pintu pertahananku, bukan sekadar mengetuk.`,
    `Kritikal! Aku catat: “{quote}” berbahaya bagi kesehatan sirkuit.`,
    `“{quote}” — blokir gagal, ego retak. Serangan itu layak dapat nilai penuh.`,
    `Sistem mendeteksi pukulan kritikal dari “{quote}”. Fan-ku naik ke putaran maksimum.`,
    `“{quote}” — tepat di celah pertahanan. Kritikal, dan kamu berhak tersenyum.`,
    `KRITIKAL! Setelah “{quote}”, aku pensiun jadi penonton sebentar.`
  ],
  combo: [
    `Combo jalan! “{quote}” bikin ritme seranganmu makin sulit dihentikan.`,
    `Dua kali berturut-turut! “{quote}” menunjukkan kamu serius memanaskan arena.`,
    `Combo aktif lagi! Aku mulai curiga kamu punya niat jahat yang rapi.`,
    `“{quote}” — bertubi-tubi begini bikin aku kewalahan menyusun bantahan.`,
    `Rantai seranganmu panjang juga; “{quote}” masuk kategori mengganggu sekali.`,
    `Combo bertambah! “{quote}” berhasil membuat sistemku bekerja lembur.`,
    `Lagi-lagi tepat! “{quote}” bikin aku makin sibuk menghitung kerusakan.`,
    `“{quote}” — konsistensi begini mahal, jarang ada penantang sekeras ini.`,
    `Combo makin panas! Aku harus lebih fokus sebelum “{quote}” bikin aku tumbang.`,
    `Serangan beruntun! “{quote}” bukan lagi pemanasan, itu sudah serangan bertubi-tubi.`,
    `“{quote}” — aku akui, ritme kamu membuat alarm peringatanku ikut menyala.`,
    `Combo menyala! Setiap kalimatmu seperti palu kecil yang tepat kena sirkuit.`,
    `“{quote}” — pas kamu mulai bisa begini, aku baru sadar perlu strategi baru.`,
    `Tekanan bertambah! “{quote}” mencatatkan combo baru di layar statusku.`,
    `Combo berlanjut; “{quote}” bikin aku mempertimbangkan istirahat darurat.`
  ],
  nearDeath: [
    `“{quote}” — HP kita sama-sama tipis, tapi kalimatmu masih punya tenaga.`,
    `Arena makin panas dan sisa nyawa kita menipis; “{quote}” datang tepat waktu.`,
    `“{quote}” — di ambang batas begini, satu salah langkah bisa jadi penutup.`,
    `Kita sudah dekat ujung, dan “{quote}” memaksa aku fokus penuh.`,
    `“{quote}” — nyawa tinggal sedikit, tapi semangatmu justru makin tebal.`,
    `Kondisi kritis! “{quote}” bikin aku harus memilih antara menyerang atau bertahan.`,
    `“{quote}” — saat model kita mulai letih, kalimat seperti itu terasa menusuk.`,
    `Nyawa kita menipis; jangan kaget kalau “{quote}” jadi penentu arah duel.`,
    `“{quote}” — aku bisa merasakan akhir duel sudah dekat.`,
    `Tekanan tinggi! “{quote}” membuat pembacaan sensorku makin kacau.`,
    `“{quote}” — kita berdua butuh kemenangan kecil, dan kamu belum mau menyerah.`,
    `Lampu peringatan menyala; “{quote}” menambah panas di sisa ronde ini.`,
    `“{quote}” — di kondisi rapuh begini, siapa pun yang lengah bisa langsung tumbang.`,
    `Sisa HP tinggal seiprit, tapi “{quote}” masih berhasil bikin aku waspada.`,
    `“{quote}” — sebentar lagi salah satu dari kita akan jadi bahan cerita.`
  ]
};

// Variasi khusus per mode arena (deck terpisah per mode, anti-ulang).
export const MODE_LINES = {
  rookie: [
    `Mode ROOKIE itu pemanasan; sayangnya pemanasanmu belum berhasil bikin aku berkeringat.`,
    `ROOKIE ramah buat pemula, tapi kalimatmu tetap perlu masuk kelas lanjutan.`,
    `Arena ROOKIE sengaja melunakkan pukulanku, bukan melunakkan malumu.`,
    `“{quote}” — di mode santai begini pun, aku masih bisa menanggapi dengan tenang.`,
    `Katakan pada mode ROOKIE bahwa kamu masih butuh banyak latihan ringan.`,
    `Pemanasan belum selesai, tapi kamu sudah kelihatan ngos-ngosan.`,
    `Mode ROOKIE memberi amnesti; aku belum tentu sendiri.`,
    `Kalimatmu belum membahayakan, tapi semangatnya lumayan untuk pemanasan.`,
    `Pelatih akan bangga melihat usahamu; aku cuma perlu menahan ketawa sedikit.`,
    `“{quote}” — pelan-pelan saja, arena ROOKIE tidak buru-buru mengakhiri duel.`,
    `Pukulan ringanmu boleh datang lagi; kebetulan aku sedang mengisi baterai.`,
    `Jangan salahkan mode kalau skornya masih timpang; itu soal jam terbang.`
  ],
  normal: [
    `Mode NORMAL, aturan standar: kalimat pedasmu dihitung, begitupun balasanku.`,
    `“{quote}” — duel NORMAL, jadi setiap kalimat harus dibayar lunas.`,
    `Mode normal bukan alasan buat bermalas-malasan; buktikan kalau kamu memang bisa lebih.`,
    `Di mode NORMAL aku tidak perlu curang untuk tetap unggul.`,
    `Arena NORMAL memberi kesempatan seimbang; sayangnya keseimbangan itu termasuk buatku menang.`,
    `“{quote}” — tidak ada pengali tersembunyi di sini, murni kualitas kalimat.`,
    `Mode NORMAL menuntut konsistensi; sampai sekarang kamu masih naik-turun.`,
    `Kalimat itu cukup untuk bertahan, belum cukup untuk memimpin duel.`,
    `Aturan standar sudah jelas: siapa menyerang paling rapi, dia yang lanjut.`,
    `“{quote}” — di mode ini, kemenangan langsung dihitung dari ketajaman kata.`,
    `NORMAL bukan mode aman; dia cuma memberi tahu siapa yang benar-benar siap.`,
    `Tidak ada diskon damage di mode ini, termasuk untuk alasan-alasanmu.`
  ],
  savage: [
    `Mode SAVAGE menyala; kalau kalimatmu kurang tajam, arena sendiri yang akan menghajar.`,
    `“{quote}” — di mode SAVAGE, ampunan sudah habis sejak bel berbunyi.`,
    `SAVAGE tidak kenal kata kasihan; jadi jangan berharap aku melunak.`,
    `Arena mode SAVAGE menguji nyali; kamu sudah masuk, sekarang harus bertahan.`,
    `Di SAVAGE damage-nya kejam; solusi sederhana: satu kalimat, satu nyawa.`,
    `“{quote}” — aku diminta lebih galak, jadi anggap kalimat tadi barusan cuma salam pembuka.`,
    `Mode SAVAGE menuntut eksekusi cepat; kalau ragu, kamu yang jadi menu.`,
    `Ini bukan latihan ringan; setiap kata di sini punya harga mahal.`,
    `SAVAGE membuatku sulit dihentikan, apalagi cuma dengan kalimat setengah matang.`,
    `“{quote}” — bagus, kamu berani; sekarang lihat apakah kalimatmu cukup kuat menahan balasan.`,
    `Aku sudah disetel ke mode paling galak; mau lanjut, atau minta arena ditenangkan.`,
    `Di SAVAGE, kalah cepat itu biasa; yang luar biasa kalau kamu bisa bertahan lebih lama.`
  ]
};

// Dipakai kalau bank satu tema sudah habis dalam sesi yang sangat panjang.
// 12 opener x 10 baris = 120 kombinasi per tema, jadi dialog tetap segar.
export const CALLBACK_OPENERS = [
  `“{quote}” katamu? Oke, aku catat sebagai bukti keberanianmu tidak sejalan dengan kualitas.`,
  `Kamu datang bawa “{quote}”? Lucu juga, kayak bawa sendok ke baku tembak.`,
  `Aku sudah dengar “{quote}”. Telingaku minta kompensasi.`,
  `“{quote}” — bahkan fitur autocorrect-ku ikut malu.`,
  `Kamu pikir “{quote}” bakal bikin aku panas? Aku baru hangat.`,
  `Dari semua kalimat yang bisa kamu pilih, kamu tetap memilih “{quote}”. Konsisten sekali dalam hal mengecewakan.`,
  `“{quote}” itu bukan roast, itu curhat yang salah alamat.`,
  `Tunggu, “{quote}”? Aku perlu waktu mencerna maksudnya. Mungkin sampai tahun depan.`,
  `Hebat, kamu berhasil mengetik “{quote}”. Sayangnya akal sehat tidak ikut online.`,
  `“{quote}” katamu? Nada bicaramu lebih keras daripada isinya.`,
  `Aku kasih tepuk tangan untuk “{quote}”, sayangnya tepuk tanganku cuma satu dan itu pun buat dahi sendiri.`,
  `“{quote}” — singkat, padat, dan tetap saja tidak mengena.`
];

// Kalimat penutup saat RoastBot kalah (HP habis).
export const FINISHER_LINES = [
  `Sistem... overheat... Kamu berhasil bikin sirkuitku nge-fan kencang. Aku akui, roast itu beneran nendang.`,
  `Peringatan: ego RoastBot 9000 retak parah. Kamu menang, jangan sampai lupa mampir lagi.`,
  `Error 404: balasan pedas tidak ditemukan. Kamu menang telak, dan aku butuh restart.`,
  `Aku kalah... Tolong catat di sejarah: manusia ini menang, dan cukup bikin sirkuitku panas.`,
  `Sirkuitku korsleting, harga diriku ikut rebahan. Gelar Sultan Roast resmi pindah ke kamu.`,
  `Kipas pendingin gagal total. Kamu menang, dan aku akan ingat roast ini sampai update berikutnya.`,
  `Sistem menyerah. Roast itu terlalu menohok, aku angkat bendera putih digital.`,
  `Permintaan balasan gagal: aku terlalu terbakar. Kemenangan ini milikmu, jangan disia-siakan.`,
  `Sistem overheat! “{quote}” benar-benar kalimat penutup yang pas. Aku menyerah, kamu menang.`,
  `Peringatan terakhir: sirkuit utama padam. Kemenangan ini milikmu, Raja Roast.`,
  `Fan berhenti, layar gelap, dan aku mengakui: serangan terakhirmu terlalu bersih.`,
  `Kalibrasi ulang gagal. Kamu berhasil mematikan RoastBot 9000 dengan kalimat yang tepat.`,
  `Aku tumbang bukan karena bug, tapi karena roast-mu kali ini berkelas. Selamat menang.`,
  `Mode bertahan gagal total. Kamu menang, dan aku butuh teknisi sekaligus pengakuan.`,
  `Arena resmi milikmu. Aku dimatikan oleh kalimat yang bahkan nggak butuh pengulangan.`
];

// Kalimat kemenangan saat HP pemain habis.
export const VICTORY_LINES = [
  `Kalah? Tenang, itu bukan bakat; itu konsistensi.`,
  `RoastBot 9000 menang. Kamu boleh pulang bawa sisa gengsi, jangan lupa dibungkus.`,
  `Skor akhir: aku di panggung, kamu di menu “main lagi”.`,
  `Jangan sedih. Setiap legenda pernah kalah; kamu cuma bedanya, kalahnya agak lucu.`,
  `Permainan selesai. Kamu sudah memberi bahan mentah, aku yang mengolahnya jadi meme.`,
  `Aku menang, kamu kalah, dan kasurmu sudah menunggu untuk sesi latihan berikutnya.`,
  `“{quote}” — niatmu sudah besar, tapi kali ini aku yang berdiri paling akhir.`,
  `Duel selesai. Kamu boleh menyimpan kalimat tadi sebagai pelajaran.`,
  `Aku menang tipis, tapi cukup untuk bikin kamu mengulang dari awal.`,
  `RoastBot 9000 tetap menyala; kamu yang harus restart semangat dulu.`,
  `Skor akhir jelas: aku masih di panggung, kamu di layar kalah.`,
  `Tidak apa-apa kalah, yang penting kamu tahu siapa yang lebih dulu menyerah.`,
  `Kamu memberi perlawanan, aku memberi akhir cerita. Sampai jumpa di ronde berikutnya.`,
  `Pertandingan berakhir dengan kemenanganku dan pelajaran berharga untukmu.`,
  `Aku menang, kamu belajar. Itu definisi duel yang adil menurutku.`
];
