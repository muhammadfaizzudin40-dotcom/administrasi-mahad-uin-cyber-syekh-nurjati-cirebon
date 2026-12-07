const STORAGE_KEY = 'simpp_mahad_cirebon_complete_v1';
    const APP_NAME = "Sistem Manajamen Administrasi Ma'had UIN Cyber Syekh Nurjati Cirebon";

    // Implementasi PWA 1-File: Manifest Data URI + Service Worker Blob
    (function setupPWA() {
      try {
        const manifest = {
          name: APP_NAME,
          short_name: "SIMPP Ma'had",
          start_url: ".",
          display: "standalone",
          background_color: "#eef3fb",
          theme_color: "#5b46e8",
          description: "Aplikasi manajemen asrama, absensi, akademik, log book, sertifikat, dan administrasi Ma'had."
        };
        const manifestUri = "data:application/manifest+json;charset=utf-8," + encodeURIComponent(JSON.stringify(manifest));
        const linkEl = document.getElementById('pwa-manifest-link');
        if (linkEl) linkEl.href = manifestUri;

        if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
          const swCode = `
            const CACHE_NAME = 'simpp-mahad-cache-v1';
            self.addEventListener('install', (event) => {
              event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(['./'])));
              self.skipWaiting();
            });
            self.addEventListener('fetch', (event) => {
              if (event.request.method !== 'GET') return;
              event.respondWith(
                caches.match(event.request).then((cached) => cached || fetch(event.request).catch(() => cached))
              );
            });
          `;
          const blob = new Blob([swCode], { type: 'application/javascript' });
          const swUrl = URL.createObjectURL(blob);
          navigator.serviceWorker.register(swUrl).catch(() => {});
        }
      } catch (_err) {}
    })();

    // =========================================================================
    // 1. UTILITAS PERAN & KEAMANAN HTML
    // =========================================================================
    function normalizeRole(role) {
      if (!role) return 'mahasantri';
      const r = String(role).toLowerCase().trim();
      if (r === 'mudabirah') return 'mudabir';
      if (r === 'musyrifah_non_mukim' || r === 'musyrifah non-mukim' || r === 'musyrif non-mukim') return 'musyrif_non_mukim';
      if (r === 'musyrifah_mukim' || r === 'musyrifah mukim' || r === 'musyrif mukim') return 'musyrif_mukim';
      return r;
    }

    function getRoleLabel(role) {
      const r = normalizeRole(role);
      const map = {
        admin: 'Admin',
        pengurus: 'Pengurus',
        musyrif_mukim: 'Musyrif/ah Mukim',
        musyrif_non_mukim: 'Musyrif/ah Non-Mukim',
        mudabir: 'Mudabir / Mudabirah',
        mahasantri: 'Mahasantri'
      };
      return map[r] || role;
    }

    function isAdminOrPengurusRole(role) {
      const r = normalizeRole(role);
      return r === 'admin' || r === 'pengurus';
    }

    function isMusyrifAnyRole(role) {
      const r = normalizeRole(role);
      return r === 'musyrif_mukim' || r === 'musyrif_non_mukim';
    }

    function isMudabirAnyRole(role) {
      return normalizeRole(role) === 'mudabir';
    }

    function escapeHtml(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    // =========================================================================
    // 2. DATA AWAL & SETUP DATABASE OTOMATIS (autoSetupDatabase)
    // =========================================================================
    function createInitialDatabase() {
      return {
        app_users: [
          { id: 'usr-admin', username: 'admin.mahad', password: '123', name: 'H. Muhammad Ridwan, M.Pd.I.', role: 'admin', kamar_binaan: '', kelompok_binaan: '', pembimbing: '' },
          { id: 'usr-pengurus', username: 'pengurus.mahad', password: '123', name: 'Ustz. Nabila Khairunnisa, M.Ag.', role: 'pengurus', kamar_binaan: '', kelompok_binaan: '', pembimbing: '' },
          { id: 'usr-musyrif-mukim', username: 'musyrif.mukim', password: '123', name: 'Nur Muhamad Faizzudin, S.H.', role: 'musyrif_mukim', kamar_binaan: "Ma'had Jadid Putra • Kamar 510, Ma'had Jadid Putra • Kamar 511", kelompok_binaan: 'Halaqah Tahfiz & Kitab 1', pembimbing: 'H. Muhammad Ridwan, M.Pd.I.' },
          { id: 'usr-musyrifah-nonmukim', username: 'musyrifah.nonmukim', password: '123', name: 'Ustz. Rahmawati, M.Pd.', role: 'musyrif_non_mukim', kamar_binaan: '', kelompok_binaan: 'Halaqah Tahsin Putri A', pembimbing: 'Ustz. Nabila Khairunnisa, M.Ag.' },
          { id: 'usr-mudabir', username: 'mudabir.510', password: '123', name: 'Bustanul Arifin', role: 'mudabir', kamar_binaan: "Ma'had Jadid Putra • Kamar 510", kelompok_binaan: 'Halaqah Tahfiz & Kitab 1', pembimbing: 'Nur Muhamad Faizzudin, S.H.' },
          { id: 'usr-mudabirah', username: 'mudabirah.201', password: '123', name: 'Aisyah Humaira', role: 'mudabirah', kamar_binaan: "Ma'had Al-Jami'ah Putri • Kamar 201", kelompok_binaan: 'Halaqah Tahsin Putri A', pembimbing: 'Ustz. Nabila Khairunnisa, M.Ag.' },
          { id: 'usr-santri-1', username: '2530412001', password: '123', name: 'Rheyhan Maulana Yusuf', role: 'mahasantri', nim: '2530412001', kamar_binaan: "Ma'had Jadid Putra • Kamar 510", kelompok_binaan: 'Halaqah Tahfiz & Kitab 1', pembimbing: 'Nur Muhamad Faizzudin, S.H.' }
        ],
        mahasantri: [
          { id: 'ms-1', nim: '2530412001', name: 'Rheyhan Maulana Yusuf', room: "Ma'had Jadid Putra • Kamar 510", group: 'Halaqah Tahfiz & Kitab 1', mudabir: 'Bustanul Arifin', musyrif: 'Nur Muhamad Faizzudin, S.H.', status: 'Aktif' },
          { id: 'ms-2', nim: '2530412002', name: 'Muhammad Rizqi Abdul Mughni', room: "Ma'had Jadid Putra • Kamar 510", group: 'Halaqah Tahfiz & Kitab 1', mudabir: 'Bustanul Arifin', musyrif: 'Nur Muhamad Faizzudin, S.H.', status: 'Aktif' },
          { id: 'ms-3', nim: '2530412003', name: 'Danish Wafiy Nowinsyah', room: "Ma'had Jadid Putra • Kamar 510", group: 'Halaqah Tahfiz & Kitab 1', mudabir: 'Bustanul Arifin', musyrif: 'Nur Muhamad Faizzudin, S.H.', status: 'Aktif' },
          { id: 'ms-4', nim: '2530412004', name: 'M. Al-Faridzi Firdaus', room: "Ma'had Jadid Putra • Kamar 511", group: 'Halaqah Tahfiz & Kitab 1', mudabir: 'Bustanul Arifin', musyrif: 'Nur Muhamad Faizzudin, S.H.', status: 'Aktif' },
          { id: 'ms-5', nim: '2530412005', name: 'Fatimah Az-Zahra', room: "Ma'had Al-Jami'ah Putri • Kamar 201", group: 'Halaqah Tahsin Putri A', mudabir: 'Aisyah Humaira', musyrif: 'Ustz. Rahmawati, M.Pd.', status: 'Aktif' },
          { id: 'ms-6', nim: '2530412006', name: 'Khadijah Al-Kubra', room: "Ma'had Al-Jami'ah Putri • Kamar 201", group: 'Halaqah Tahsin Putri A', mudabir: 'Aisyah Humaira', musyrif: 'Ustz. Rahmawati, M.Pd.', status: 'Aktif' },
          { id: 'ms-7', nim: '2530412007', name: 'Zainab Putri Salsabila', room: "Ma'had Al-Jami'ah Putri • Kamar 202", group: 'Halaqah Tahsin Putri A', mudabir: 'Aisyah Humaira', musyrif: 'Ustz. Rahmawati, M.Pd.', status: 'Aktif' }
        ],
        rooms: [
          { id: 'rm-510', name: "Ma'had Jadid Putra • Kamar 510", building: "Ma'had Jadid Putra", floor: 'Lantai 5', capacity: 8, wali_musyrif: 'Nur Muhamad Faizzudin, S.H.', mudabir: 'Bustanul Arifin' },
          { id: 'rm-511', name: "Ma'had Jadid Putra • Kamar 511", building: "Ma'had Jadid Putra", floor: 'Lantai 5', capacity: 8, wali_musyrif: 'Nur Muhamad Faizzudin, S.H.', mudabir: 'Bustanul Arifin' },
          { id: 'rm-201', name: "Ma'had Al-Jami'ah Putri • Kamar 201", building: "Ma'had Al-Jami'ah Putri", floor: 'Lantai 2', capacity: 8, wali_musyrif: 'Ustz. Rahmawati, M.Pd.', mudabir: 'Aisyah Humaira' },
          { id: 'rm-202', name: "Ma'had Al-Jami'ah Putri • Kamar 202", building: "Ma'had Al-Jami'ah Putri", floor: 'Lantai 2', capacity: 8, wali_musyrif: 'Ustz. Rahmawati, M.Pd.', mudabir: 'Aisyah Humaira' }
        ],
        room_mutations: [
          { id: 'mut-1', student_name: 'M. Al-Faridzi Firdaus', from_room: "Ma'had Jadid Putra • Kamar 511", to_room: "Ma'had Jadid Putra • Kamar 510", reason: 'Penyesuaian kelompok halaqah & pendampingan tahfiz malam', status: 'Menunggu' }
        ],
        halaqah_groups: [
          { id: 'grp-1', name: 'Halaqah Tahfiz & Kitab 1', teacher: 'Nur Muhamad Faizzudin, S.H.', schedule: 'Ba’da Subuh & Ba’da Maghrib', location: "Aula Jadid Lt. 1" },
          { id: 'grp-2', name: 'Halaqah Tahsin Putri A', teacher: 'Ustz. Rahmawati, M.Pd.', schedule: 'Ba’da Maghrib', location: "Hall Putri Lt. 2" }
        ],
        officer_attendance: [
          { id: 'off-1', date: '2026-12-07', duty: 'Imam Shalat', officer_name: 'Nur Muhamad Faizzudin, S.H.', session: 'Subuh', status: 'Hadir' },
          { id: 'off-2', date: '2026-12-07', duty: 'Adzan', officer_name: 'Bustanul Arifin', session: 'Subuh', status: 'Hadir' },
          { id: 'off-3', date: '2026-12-07', duty: 'Tadarus', officer_name: 'Ustz. Rahmawati, M.Pd.', session: 'Ba’da Subuh', status: 'Hadir' }
        ],
        santri_attendance: [
          { id: 'att-1', date: '2026-12-07', nim: '2530412001', name: 'Rheyhan Maulana Yusuf', room: "Ma'had Jadid Putra • Kamar 510", status: 'H' },
          { id: 'att-2', date: '2026-12-07', nim: '2530412002', name: 'Muhammad Rizqi Abdul Mughni', room: "Ma'had Jadid Putra • Kamar 510", status: 'H' },
          { id: 'att-3', date: '2026-12-07', nim: '2530412003', name: 'Danish Wafiy Nowinsyah', room: "Ma'had Jadid Putra • Kamar 510", status: 'I' },
          { id: 'att-4', date: '2026-12-07', nim: '2530412004', name: 'M. Al-Faridzi Firdaus', room: "Ma'had Jadid Putra • Kamar 511", status: 'H' }
        ],
        academic_grades: [
          { id: 'grd-1', nim: '2530412001', name: 'Rheyhan Maulana Yusuf', subject: 'Tahfidz Juz 30 & Tahsin Dasar', score: 91.5, grade: 'A', predicate: 'Mumtaz (Sangat Baik)' },
          { id: 'grd-2', nim: '2530412002', name: 'Muhammad Rizqi Abdul Mughni', subject: 'Tahfidz Juz 30 & Tahsin Dasar', score: 86.0, grade: 'A-', predicate: 'Jayyid Jiddan (Baik Sekali)' },
          { id: 'grd-3', nim: '2530412005', name: 'Fatimah Az-Zahra', subject: 'Tahsin & Qira’ah Dasar', score: 89.0, grade: 'A-', predicate: 'Jayyid Jiddan (Baik Sekali)' }
        ],
        academic_calendar: [
          { id: 'cal-1', date: '2026-12-01', title: 'Awal Perkuliahan & Pembinaan Semester Ganjil', category: 'Akademik' },
          { id: 'cal-2', date: '2026-12-18', title: 'Evaluasi Tengah Semester & Setoran Hafalan', category: 'Evaluasi' },
          { id: 'cal-3', date: '2026-12-28', title: 'Ujian Syahadah Tahsin & Tahfidz', category: 'Syahadah' }
        ],
        certificates: [
          {
            id: 'cert-1',
            nim: '2530412001',
            student_name: 'Rheyhan Maulana Yusuf',
            room: "Ma'had Jadid Putra • Kamar 510",
            title: 'Syahadah Hafalan Juz 30 & Tahsin Dasar',
            cert_type: "Syahadah Tahfiz Al-Qur'an",
            issued_date: '2026-12-05',
            score: 91.5,
            predicate: 'Mumtaz (Sangat Baik)'
          },
          {
            id: 'cert-2',
            nim: '2530412005',
            student_name: 'Fatimah Az-Zahra',
            room: "Ma'had Al-Jami'ah Putri • Kamar 201",
            title: 'Sertifikat Kelulusan Pembinaan Tahsin',
            cert_type: 'Sertifikat Pembinaan Ma’had',
            issued_date: '2026-12-05',
            score: 89.0,
            predicate: 'Jayyid Jiddan (Baik Sekali)'
          }
        ],
        certificate_design: {
          headerTitle: 'SYAHADAH & SERTIFIKAT KELULUSAN',
          subtitle: "Diberikan atas capaian pembinaan & evaluasi akademik Ma'had",
          accentColor: '#5b46e8',
          frameStyle: 'Bingkai Ganda',
          signerRole: "Mudir / Pimpinan Ma'had",
          signerName: "Dr. H. Ahmad Syafi'i, M.Ag.",
          templateImage: '',
          signatureImage: ''
        },
        reports_journals: [
          {
            id: 'rep-1',
            month: '2026-12',
            author_name: 'Bustanul Arifin',
            author_role: 'mudabir',
            pembimbing: 'Nur Muhamad Faizzudin, S.H.',
            building: "Ma'had Jadid Putra",
            room: "Ma'had Jadid Putra • Kamar 510",
            summary: 'Pendampingan jamaah, setoran hafalan, dan kebersihan kamar berjalan tertib.',
            musyrif_note: 'Teruskan pembinaan disiplin shalat berjamaah subuh.',
            musyrif_signed: true,
            musyrif_signer_name: 'Nur Muhamad Faizzudin, S.H.'
          },
          {
            id: 'rep-2',
            month: '2026-12',
            author_name: 'Aisyah Humaira',
            author_role: 'mudabirah',
            pembimbing: 'Ustz. Nabila Khairunnisa, M.Ag.',
            building: "Ma'had Al-Jami'ah Putri",
            room: "Ma'had Al-Jami'ah Putri • Kamar 201",
            summary: 'Pembinaan tahsin dan ketertiban asrama putri terpantau baik.',
            musyrif_note: 'Menunggu koreksi lanjutan.',
            musyrif_signed: false,
            musyrif_signer_name: ''
          }
        ],
        mudabir_daily_logs: [
          {
            id: 'mdl-1',
            month: '2026-12',
            date: '2026-12-07',
            time: '04.30 - 06.00',
            activity: 'Penggobregan jamaah subuh, pendampingan halaqah, dan pengecekan kerapian kamar.',
            author_name: 'Bustanul Arifin',
            room: "Ma'had Jadid Putra • Kamar 510",
            pembimbing: 'Nur Muhamad Faizzudin, S.H.',
            signed: true
          },
          {
            id: 'mdl-2',
            month: '2026-12',
            date: '2026-12-07',
            time: '04.30 - 06.00',
            activity: 'Pendampingan jamaah subuh, murojaah tahsin, dan absensi penghuni kamar.',
            author_name: 'Aisyah Humaira',
            room: "Ma'had Al-Jami'ah Putri • Kamar 201",
            pembimbing: 'Ustz. Nabila Khairunnisa, M.Ag.',
            signed: true
          }
        ],
        musyrif_evaluations: [
          { id: 'ev-1', mudabir_name: 'Bustanul Arifin', room: "Ma'had Jadid Putra • Kamar 510", discipline: 92, activeness: 'Sangat Baik', closeness: 'Sangat Dekat', note: 'Aktif mendampingi mahasantri dan konsisten.' },
          { id: 'ev-2', mudabir_name: 'Aisyah Humaira', room: "Ma'had Al-Jami'ah Putri • Kamar 201", discipline: 90, activeness: 'Baik', closeness: 'Dekat', note: 'Koordinasi kamar berjalan lancar.' }
        ],
        musyrif_daily_logs: [
          {
            id: 'msl-1',
            month: '2026-12',
            dayDate: 'Senin, 7 Desember 2026',
            time: '04.15 s/d Selesai',
            task: 'Jadwal Imam Subuh, pembinaan halaqah, dan evaluasi log book Mudabir.',
            author_name: 'Nur Muhamad Faizzudin, S.H.',
            signed: true
          },
          {
            id: 'msl-2',
            month: '2026-12',
            dayDate: 'Senin, 7 Desember 2026',
            time: '17.30 s/d Selesai',
            task: 'Pembelajaran kelompok & pendampingan kegiatan kesantrian.',
            author_name: 'Ustz. Rahmawati, M.Pd.',
            signed: true
          }
        ],
        musyrif_signoff: {
          muwajjihName: 'H. Muhammad Ridwan, M.Pd.I.',
          pembuatName: 'Nur Muhamad Faizzudin, S.H.',
          mudirName: "Dr. H. Ahmad Syafi'i, M.Ag.",
          muwajjihSigned: false,
          pembuatSigned: false,
          mudirSigned: false
        },
        finances: [
          { id: 'fin-1', date: '2026-12-02', title: 'Infaq Pembinaan Bulanan Mahasantri', type: 'Pemasukan', amount: 3500000, status: 'Terverifikasi' },
          { id: 'fin-2', date: '2026-12-05', title: 'Pengadaan Kitab & Perlengkapan Halaqah', type: 'Pengeluaran', amount: 1250000, status: 'Terverifikasi' }
        ],
        settings: {
          institutionName: APP_NAME,
          academicYear: 'Ganjil 2026/2027',
          locationCity: 'Cirebon'
        }
      };
    }

    let state = {
      db: null,
      currentUser: null,
      activeMenu: 'dashboard',
      selectedLogMonth: '2026-12',
      searchQuery: ''
    };

    async function autoSetupDatabase() {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          state.db = JSON.parse(saved);
          return state.db;
        } catch (_err) {}
      }
      const initial = createInitialDatabase();
      state.db = initial;
      if (IS_PREVIEW) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      } else if (SUPABASE_URL && !SUPABASE_URL.includes('YOUR_PROJECT_ID') && window.createSupabaseClient) {
        try {
          const sb = window.createSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY);
          const { data } = await sb.from('app_users').select('*').limit(1);
          if (data && data.length > 0) {
            state.db.app_users = data;
          }
        } catch (_err) {}
      }
      return state.db;
    }

    function saveDatabase() {
      if (IS_PREVIEW && state.db) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.db));
      }
    }

    // =========================================================================
    // 3. SHELL UTAMA, AUTENTIKASI & NAVIGASI
    // =========================================================================
    function renderApp() {
      const root = document.getElementById('app-root');
      if (!root) return;
      if (!state.currentUser) {
        root.innerHTML = renderLoginScreen();
      } else {
        root.innerHTML = renderMainShell();
      }
      if (window.lucide) window.lucide.createIcons();
    }

    function renderLoginScreen() {
      const quickAccounts = [
        { label: 'Admin', user: 'admin.mahad', pass: '123' },
        { label: 'Pengurus', user: 'pengurus.mahad', pass: '123' },
        { label: 'Musyrif/ah Mukim', user: 'musyrif.mukim', pass: '123' },
        { label: 'Musyrifah Non-Mukim', user: 'musyrifah.nonmukim', pass: '123' },
        { label: 'Mudabir', user: 'mudabir.510', pass: '123' },
        { label: 'Mudabirah', user: 'mudabirah.201', pass: '123' },
        { label: 'Mahasantri', user: '2530412001', pass: '123' }
      ];

      return `
        <div class="min-h-screen flex items-center justify-center p-4">
          <div class="glass-card w-full max-w-2xl rounded-2xl p-6 sm:p-8 space-y-6">
            <div class="space-y-2 text-center">
              <span class="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#ece8ff] text-[#5b46e8]">
                ${IS_PREVIEW ? 'MODE PRATINJAU (DATA DUMMY LOKAL)' : 'TERHUBUNG SUPABASE'}
              </span>
              <h1 class="text-xl sm:text-2xl font-bold text-[#1e293b] leading-snug">${escapeHtml(APP_NAME)}</h1>
              <p class="text-sm text-[#64748b]">Silakan masuk menggunakan username atau NIM serta kata sandi akun Anda</p>
            </div>

            <form onsubmit="handleLoginSubmit(event)" class="space-y-4">
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-[#64748b] mb-1">Username / NIM</label>
                <input id="login-username" type="text" required placeholder="Contoh: admin.mahad atau 2530412001"
                  class="w-full rounded-xl border border-[#e2e8f0] bg-white px-4 py-2.5 text-sm text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#5b46e8]" />
              </div>
              <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-[#64748b] mb-1">Kata Sandi</label>
                <input id="login-password" type="password" required placeholder="Masukkan kata sandi"
                  class="w-full rounded-xl border border-[#e2e8f0] bg-white px-4 py-2.5 text-sm text-[#1e293b] focus:outline-none focus:ring-2 focus:ring-[#5b46e8]" />
              </div>
              <button type="submit" class="btn-feedback w-full rounded-xl bg-[#5b46e8] hover:bg-[#4935d4] text-white font-semibold py-2.5 text-sm">
                Masuk ke Sistem
              </button>
            </form>

            <div class="pt-4 border-t border-[#e2e8f0] space-y-2">
              <p class="text-xs font-semibold text-[#64748b] uppercase tracking-wider">Akses Cepat Akun Uji Coba (Sandi: 123)</p>
              <div class="flex flex-wrap gap-2">
                ${quickAccounts.map(acc => `
                  <button type="button" onclick="quickLogin('${acc.user}', '${acc.pass}')"
                    class="btn-feedback px-3 py-1.5 rounded-lg text-xs font-medium bg-white hover:bg-[#ece8ff] text-[#334155] hover:text-[#5b46e8] border border-[#e2e8f0]">
                    ${escapeHtml(acc.label)}
                  </button>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function quickLogin(username, password) {
      const user = (state.db.app_users || []).find(u => u.username === username && u.password === password);
      if (user) {
        state.currentUser = user;
        state.activeMenu = 'dashboard';
        renderApp();
      }
    }

    function handleLoginSubmit(e) {
      e.preventDefault();
      const username = document.getElementById('login-username').value.trim();
      const password = document.getElementById('login-password').value.trim();
      const user = (state.db.app_users || []).find(
        u => (u.username.toLowerCase() === username.toLowerCase() || (u.nim && u.nim === username)) && u.password === password
      );
      if (!user) {
        document.getElementById('modal-root').innerHTML = `
          <div class="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
            <div class="bg-white rounded-2xl max-w-sm w-full p-5 space-y-3 shadow-xl">
              <h3 class="text-sm font-bold text-[#ef4444]">Gagal Masuk</h3>
              <p class="text-xs text-[#64748b]">Username / NIM atau kata sandi tidak sesuai.</p>
              <div class="flex justify-end">
                <button type="button" onclick="closeModal()" class="px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#5b46e8] text-white">Tutup</button>
              </div>
            </div>
          </div>
        `;
        return;
      }
      state.currentUser = user;
      state.activeMenu = 'dashboard';
      renderApp();
    }

    function handleLogout() {
      state.currentUser = null;
      renderApp();
    }

    function getMenuItemsForUser(user) {
      const role = normalizeRole(user.role);
      const isAdminPengurus = isAdminOrPengurusRole(role);
      const isMudabir = isMudabirAnyRole(role);
      const isMusyrifMukim = role === 'musyrif_mukim';

      const items = [
        { id: 'dashboard', label: 'Dashboard' },
        { id: 'santri', label: 'Data Santri' }
      ];
      if (isAdminPengurus || isMudabir || isMusyrifMukim) {
        items.push({ id: 'rooms', label: 'Manajemen Asrama & Kamar' });
      }
      items.push(
        { id: 'groups', label: 'Manajemen Kelompok' },
        { id: 'attendance', label: 'Absensi' },
        { id: 'grades', label: 'Dashboard Nilai' },
        { id: 'calendar', label: 'Kalender Akademik' },
        { id: 'certificates', label: 'Sertifikat & Syahadah' },
        { id: 'reports', label: 'Laporan & Log Book' },
        { id: 'finance', label: 'Keuangan' }
      );
      if (isAdminPengurus) {
        items.push({ id: 'users', label: 'Manajemen Pengguna' });
        items.push({ id: 'settings', label: 'Pengaturan Sistem' });
      }
      return items;
    }

    function setActiveMenu(menuId) {
      const allowedMenus = getMenuItemsForUser(state.currentUser);
      state.activeMenu = allowedMenus.some(m => m.id === menuId) ? menuId : 'dashboard';
      renderApp();
    }

    function renderMainShell() {
      const user = state.currentUser;
      const menus = getMenuItemsForUser(user);
      const currentMenuObj = menus.find(m => m.id === state.activeMenu) || menus[0];
      const sysName = (state.db.settings && state.db.settings.institutionName) || APP_NAME;

      return `
        <div class="min-h-screen flex">
          <!-- Sidebar Kiri Tetap (Desktop) -->
          <aside class="desktop-sidebar fixed inset-y-0 left-0 w-[17.5rem] bg-white border-r border-[#e2e8f0] flex-col justify-between p-4 z-30 no-print">
            <div class="space-y-5 overflow-y-auto">
              <div class="px-2 pt-1 flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-full bg-[#5b46e8] text-white flex items-center justify-center font-bold text-sm shrink-0">M</div>
                <div>
                  <p class="text-[11px] font-bold uppercase tracking-wider text-[#5b46e8]">SIMPP MA'HAD</p>
                  <h2 class="text-xs font-bold text-[#1e293b] leading-snug line-clamp-2">${escapeHtml(sysName)}</h2>
                </div>
              </div>
              <nav class="space-y-1">
                ${menus.map(m => {
                  const active = m.id === state.activeMenu;
                  return `
                    <button type="button" onclick="setActiveMenu('${m.id}')"
                      class="btn-feedback w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                        active
                          ? 'bg-[#5b46e8] text-white font-semibold'
                          : 'text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#1e293b]'
                      }">
                      ${escapeHtml(m.label)}
                    </button>
                  `;
                }).join('')}
              </nav>
            </div>

            <div class="pt-3 border-t border-[#e2e8f0] space-y-2.5">
              <div class="flex items-center gap-2.5 px-1.5">
                <div class="w-8 h-8 rounded-full bg-[#ece8ff] text-[#5b46e8] font-bold text-xs flex items-center justify-center shrink-0">
                  ${escapeHtml(user.name.slice(0, 1).toUpperCase())}
                </div>
                <div class="min-w-0">
                  <p class="text-xs font-bold text-[#1e293b] truncate">${escapeHtml(user.name)}</p>
                  <p class="text-[11px] text-[#64748b] truncate">${escapeHtml(getRoleLabel(user.role))}</p>
                </div>
              </div>
              <button type="button" onclick="handleLogout()"
                class="btn-feedback w-full px-3 py-2 rounded-xl text-xs font-semibold text-[#ef4444] bg-[#fee2e2] hover:bg-rose-200/80">
                Keluar Akun
              </button>
            </div>
          </aside>

          <!-- Konten Utama -->
          <div class="main-content-wrapper flex-1 w-full">
            <header class="sticky top-0 z-20 glass-card border-b border-[#e2e8f0] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 no-print">
              <div class="min-w-0">
                <h1 class="text-base sm:text-lg font-bold text-[#1e293b] truncate">${escapeHtml(currentMenuObj.label)}</h1>
                <p class="text-xs text-[#64748b] truncate">${escapeHtml(user.name)} • ${escapeHtml(getRoleLabel(user.role))}</p>
              </div>
              <div class="flex items-center gap-2.5 shrink-0">
                <span class="hidden sm:inline-block text-xs font-semibold px-3 py-1 rounded-full bg-[#ece8ff] text-[#5b46e8]">
                  ${escapeHtml(state.db.settings.academicYear)}
                </span>
                <button type="button" onclick="handleLogout()" class="md:hidden btn-feedback px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#fee2e2] text-[#ef4444]">
                  Keluar
                </button>
              </div>
            </header>

            <main class="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
              ${renderActiveModule(user)}
            </main>
          </div>

          <!-- Bottom Navigation Bar (Mobile) -->
          <nav class="mobile-bottom-nav fixed bottom-0 inset-x-0 z-30 glass-card border-t border-[#e2e8f0] px-2 py-1.5 items-center justify-around gap-1 overflow-x-auto no-print">
            ${menus.slice(0, 5).map(m => {
              const active = m.id === state.activeMenu;
              return `
                <button type="button" onclick="setActiveMenu('${m.id}')"
                  class="btn-feedback flex-1 py-2 px-2 rounded-xl text-[11px] font-semibold text-center truncate ${
                    active ? 'bg-[#5b46e8] text-white' : 'text-[#64748b]'
                  }">
                  ${escapeHtml(m.label.replace('Manajemen ', ''))}
                </button>
              `;
            }).join('')}
          </nav>
        </div>
      `;
    }

    function renderActiveModule(user) {
      switch (state.activeMenu) {
        case 'dashboard': return renderDashboardModule(user);
        case 'santri': return renderSantriModule(user);
        case 'rooms': return renderRoomsModule(user);
        case 'groups': return renderHalaqahGroupsModule(user);
        case 'attendance': return renderAttendanceModule(user);
        case 'grades': return renderGradesModule(user);
        case 'calendar': return renderCalendarModule(user);
        case 'certificates': return renderCertificatesModule(user);
        case 'reports': return renderReportsModule(user);
        case 'finance': return renderFinanceModule(user);
        case 'users': return renderUsersModule(user);
        case 'settings': return renderSettingsModule(user);
        default: return renderDashboardModule(user);
      }
    }

    function closeModal() {
      const root = document.getElementById('modal-root');
      if (root) root.innerHTML = '';
    }

    // =========================================================================
    // 4. MODUL DASHBOARD
    // =========================================================================
    function renderDashboardModule(user) {
      const db = state.db;
      const cards = [
        { title: 'Total Mahasantri', value: db.mahasantri.length, sub: 'Terdaftar aktif', bar: 'w-4/5' },
        { title: 'Kamar Asrama', value: db.rooms.length, sub: 'Terdata di sistem', bar: 'w-3/4' },
        { title: 'Kelompok / Halaqah', value: db.halaqah_groups.length, sub: 'Pembinaan rutin', bar: 'w-2/3' },
        { title: 'Sertifikat & Syahadah', value: db.certificates.length, sub: 'Terhubung Dashboard Nilai', bar: 'w-4/5' }
      ];

      return `
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          ${cards.map(c => `
            <div class="glass-card rounded-2xl p-5 space-y-3">
              <p class="text-xs font-semibold text-[#64748b]">${escapeHtml(c.title)}</p>
              <p class="text-2xl sm:text-3xl font-bold text-[#1e293b]">${escapeHtml(c.value)}</p>
              <div class="w-full h-1.5 rounded-full bg-[#e2e8f0] overflow-hidden">
                <div class="h-full ${c.bar} bg-[#5b46e8] rounded-full"></div>
              </div>
              <p class="text-xs text-[#64748b]">${escapeHtml(c.sub)}</p>
            </div>
          `).join('')}
        </div>

        <div class="glass-card rounded-2xl p-6 space-y-3">
          <h3 class="text-base font-bold text-[#1e293b]">Ringkasan Akses & Peran — ${escapeHtml(getRoleLabel(user.role))}</h3>
          <p class="text-sm text-[#64748b] leading-relaxed">
            Selamat datang di <strong>${escapeHtml(db.settings.institutionName || APP_NAME)}</strong>. Seluruh modul terintegrasi agar data absensi, nilai akademik, sertifikat, kamar/kelompok, dan log book pembinaan tetap sinkron tanpa mengubah struktur antarmuka.
          </p>
          ${user.kamar_binaan ? `<p class="text-xs text-[#334155]"><strong>Kamar Binaan:</strong> ${escapeHtml(user.kamar_binaan)}</p>` : ''}
          ${user.kelompok_binaan ? `<p class="text-xs text-[#334155]"><strong>Kelompok Binaan:</strong> ${escapeHtml(user.kelompok_binaan)}</p>` : ''}
          ${user.pembimbing ? `<p class="text-xs text-[#334155]"><strong>Pembimbing / Wali:</strong> ${escapeHtml(user.pembimbing)}</p>` : ''}
        </div>
      `;
    }

    // =========================================================================
    // 5. MODUL DATA SANTRI
    // =========================================================================
    function renderSantriModule(user) {
      const role = normalizeRole(user.role);
      let list = state.db.mahasantri || [];
      if (isMudabirAnyRole(role)) {
        list = list.filter(s => s.mudabir === user.name || (user.kamar_binaan && user.kamar_binaan.includes(s.room)));
      } else if (role === 'mahasantri') {
        list = list.filter(s => s.nim === user.nim || s.name === user.name);
      }

      return `
        <div class="glass-card rounded-2xl p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-[#1e293b]">Data Mahasantri</h3>
              <p class="text-xs text-[#64748b]">Menampilkan ${list.length} data mahasantri sesuai peran ${escapeHtml(getRoleLabel(role))}</p>
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left border-collapse">
              <thead>
                <tr class="border-b border-[#e2e8f0] text-xs font-semibold text-[#64748b]">
                  <th class="py-2.5 px-3">NIM</th>
                  <th class="py-2.5 px-3">Nama Mahasantri</th>
                  <th class="py-2.5 px-3">Kamar</th>
                  <th class="py-2.5 px-3">Kelompok</th>
                  <th class="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#e2e8f0]/70">
                ${list.map(s => `
                  <tr>
                    <td class="py-2.5 px-3 font-mono text-xs text-[#334155]">${escapeHtml(s.nim)}</td>
                    <td class="py-2.5 px-3 font-medium text-[#1e293b]">${escapeHtml(s.name)}</td>
                    <td class="py-2.5 px-3 text-[#64748b]">${escapeHtml(s.room)}</td>
                    <td class="py-2.5 px-3 text-[#64748b]">${escapeHtml(s.group)}</td>
                    <td class="py-2.5 px-3"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#dcfce7] text-[#16a34a]">${escapeHtml(s.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 6. MODUL ASRAMA & KAMAR
    // =========================================================================
    function renderRoomsModule(user) {
      const role = normalizeRole(user.role);
      const isAdminPengurus = isAdminOrPengurusRole(role);
      let rooms = state.db.rooms || [];

      if (!isAdminPengurus) {
        if (role === 'musyrif_mukim') {
          rooms = rooms.filter(r => r.wali_musyrif === user.name || (user.kamar_binaan && user.kamar_binaan.includes(r.name)));
        } else if (isMudabirAnyRole(role)) {
          rooms = rooms.filter(r => r.mudabir === user.name || (user.kamar_binaan && user.kamar_binaan.includes(r.name)));
        } else {
          const ownSantri = (state.db.mahasantri || []).find(s => s.nim === user.nim || s.name === user.name);
          rooms = ownSantri ? rooms.filter(r => r.name === ownSantri.room) : [];
        }
      }

      const roomNamesSet = new Set(rooms.map(r => r.name));
      const mutations = isAdminPengurus
        ? (state.db.room_mutations || [])
        : (state.db.room_mutations || []).filter(m => roomNamesSet.has(m.from_room) || roomNamesSet.has(m.to_room));

      return `
        <div class="space-y-6">
          <div class="glass-card rounded-2xl p-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 class="text-base font-bold text-[#1e293b]">Asrama & Kamar Mukim</h3>
                <p class="text-xs text-[#64748b]">
                  ${isAdminPengurus ? 'Pengelolaan penuh kamar asrama, kapasitas, penghuni, dan mutasi kamar.' : 'Menampilkan kamar wali binaan / anak kamar binaan Anda.'}
                </p>
              </div>
              ${isAdminPengurus ? `
                <button type="button" onclick="openAddRoomModal()" class="btn-feedback px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] hover:bg-[#4935d4] text-white">
                  + Tambah Kamar
                </button>
              ` : ''}
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              ${rooms.map(rm => {
                const occupants = (state.db.mahasantri || []).filter(m => m.room === rm.name);
                return `
                  <div class="rounded-xl border border-[#e2e8f0] bg-white p-4 space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <h4 class="font-bold text-[#1e293b] text-sm">${escapeHtml(rm.name)}</h4>
                      <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ece8ff] text-[#5b46e8]">${occupants.length}/${escapeHtml(rm.capacity)}</span>
                    </div>
                    <p class="text-xs text-[#64748b]">${escapeHtml(rm.floor)} • Wali Musyrif/ah: ${escapeHtml(rm.wali_musyrif)} • Mudabir/ah: ${escapeHtml(rm.mudabir)}</p>
                    <p class="text-xs text-[#334155]"><strong>Penghuni:</strong> ${occupants.length ? occupants.map(o => escapeHtml(o.name)).join(', ') : 'Belum ada penghuni'}</p>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="glass-card rounded-2xl p-6 space-y-3">
            <h3 class="text-base font-bold text-[#1e293b]">Pengajuan Mutasi Kamar</h3>
            <div class="space-y-2">
              ${mutations.map(mut => `
                <div class="rounded-xl border border-[#e2e8f0] bg-white p-3.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p class="text-sm font-semibold text-[#1e293b]">${escapeHtml(mut.student_name)} <span class="text-xs font-normal text-[#64748b]">(${escapeHtml(mut.from_room)} → ${escapeHtml(mut.to_room)})</span></p>
                    <p class="text-xs text-[#64748b]">${escapeHtml(mut.reason)}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="px-2.5 py-1 rounded-full text-xs font-semibold ${mut.status === 'Disetujui' ? 'bg-[#dcfce7] text-[#16a34a]' : 'bg-amber-100 text-amber-800'}">${escapeHtml(mut.status)}</span>
                    ${isAdminPengurus && mut.status !== 'Disetujui' ? `
                      <button type="button" onclick="approveMutation('${mut.id}')" class="btn-feedback px-3 py-1 rounded-lg text-xs font-semibold bg-[#16a34a] text-white">Setujui</button>
                    ` : ''}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    function openAddRoomModal() {
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      document.getElementById('modal-root').innerHTML = `
        <div class="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 class="text-base font-bold text-[#1e293b]">Tambah Kamar Asrama</h3>
            <form onsubmit="submitAddRoom(event)" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Nama Kamar</label>
                <input id="rm-name" type="text" required placeholder="Ma'had Jadid Putra • Kamar 512" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Gedung & Lantai</label>
                <input id="rm-floor" type="text" required value="Lantai 5" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Kapasitas</label>
                <input id="rm-cap" type="number" min="1" required value="8" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Wali Musyrif/ah</label>
                <input id="rm-musyrif" type="text" required value="Nur Muhamad Faizzudin, S.H." class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Mudabir / Mudabirah</label>
                <input id="rm-mudabir" type="text" required value="Bustanul Arifin" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#e2e8f0] text-[#64748b]">Batal</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] text-white">Simpan</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    function submitAddRoom(e) {
      e.preventDefault();
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      const nameVal = document.getElementById('rm-name').value.trim();
      state.db.rooms.push({
        id: 'rm-' + Date.now(),
        name: nameVal,
        building: nameVal.split('•')[0].trim() || "Ma'had",
        floor: document.getElementById('rm-floor').value.trim(),
        capacity: Number(document.getElementById('rm-cap').value) || 8,
        wali_musyrif: document.getElementById('rm-musyrif').value.trim(),
        mudabir: document.getElementById('rm-mudabir').value.trim()
      });
      saveDatabase();
      closeModal();
      renderApp();
    }

    function approveMutation(mutId) {
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      const mut = (state.db.room_mutations || []).find(m => m.id === mutId);
      if (mut) {
        mut.status = 'Disetujui';
        const santri = (state.db.mahasantri || []).find(s => s.name === mut.student_name);
        if (santri) santri.room = mut.to_room;
        saveDatabase();
        renderApp();
      }
    }

    // =========================================================================
    // 7. MODUL MANAJEMEN KELOMPOK / HALAQAH
    // =========================================================================
    function renderHalaqahGroupsModule(user) {
      const role = normalizeRole(user.role);
      const isAdminPengurus = isAdminOrPengurusRole(role);
      let groups = state.db.halaqah_groups || [];

      if (!isAdminPengurus) {
        if (isMusyrifAnyRole(role)) {
          groups = groups.filter(g => g.teacher === user.name || (user.kelompok_binaan && user.kelompok_binaan.includes(g.name)));
        } else {
          groups = groups.filter(g => user.kelompok_binaan && user.kelompok_binaan.includes(g.name));
        }
      }

      return `
        <div class="glass-card rounded-2xl p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-[#1e293b]">Manajemen Kelompok / Halaqah</h3>
              <p class="text-xs text-[#64748b]">
                ${isAdminPengurus ? 'Pengelolaan penuh seluruh kelompok halaqah.' : 'Kelas kelompok yang Anda ajar / bimbing.'}
              </p>
            </div>
            ${isAdminPengurus ? `
              <button type="button" onclick="openAddGroupModal()" class="btn-feedback px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] hover:bg-[#4935d4] text-white">
                + Tambah Kelompok
              </button>
            ` : ''}
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${groups.map(g => `
              <div class="rounded-xl border border-[#e2e8f0] bg-white p-4 space-y-1.5">
                <h4 class="font-bold text-[#1e293b] text-sm">${escapeHtml(g.name)}</h4>
                <p class="text-xs text-[#334155]">Pengajar: <strong>${escapeHtml(g.teacher)}</strong></p>
                <p class="text-xs text-[#64748b]">Jadwal: ${escapeHtml(g.schedule)} • Lokasi: ${escapeHtml(g.location)}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    function openAddGroupModal() {
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      document.getElementById('modal-root').innerHTML = `
        <div class="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 class="text-base font-bold text-[#1e293b]">Tambah Kelompok / Halaqah</h3>
            <form onsubmit="submitAddGroup(event)" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Nama Kelompok</label>
                <input id="grp-name" type="text" required class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Pengajar (Musyrif/ah)</label>
                <input id="grp-teacher" type="text" required class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Jadwal</label>
                <input id="grp-schedule" type="text" required placeholder="Ba'da Subuh" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Lokasi</label>
                <input id="grp-location" type="text" required placeholder="Aula Ma'had" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#e2e8f0] text-[#64748b]">Batal</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] text-white">Simpan</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    function submitAddGroup(e) {
      e.preventDefault();
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      state.db.halaqah_groups.push({
        id: 'grp-' + Date.now(),
        name: document.getElementById('grp-name').value.trim(),
        teacher: document.getElementById('grp-teacher').value.trim(),
        schedule: document.getElementById('grp-schedule').value.trim(),
        location: document.getElementById('grp-location').value.trim()
      });
      saveDatabase();
      closeModal();
      renderApp();
    }

    // =========================================================================
    // 8. MODUL ABSENSI PETUGAS & MAHASANTRI
    // =========================================================================
    function renderAttendanceModule(user) {
      const role = normalizeRole(user.role);
      const canEdit = role !== 'mahasantri';
      let rows = state.db.santri_attendance || [];
      if (isMudabirAnyRole(role)) {
        rows = rows.filter(r => user.kamar_binaan && user.kamar_binaan.includes(r.room));
      } else if (role === 'mahasantri') {
        rows = rows.filter(r => r.nim === user.nim || r.name === user.name);
      }

      return `
        <div class="space-y-6">
          <div class="glass-card rounded-2xl p-6 space-y-4">
            <h3 class="text-base font-bold text-[#1e293b]">Absensi Petugas (Imam Shalat, Adzan, Tadarus)</h3>
            <div class="overflow-x-auto">
              <table class="w-full text-sm text-left border-collapse">
                <thead>
                  <tr class="border-b border-[#e2e8f0] text-xs font-semibold text-[#64748b]">
                    <th class="py-2 px-3">Tanggal</th>
                    <th class="py-2 px-3">Tugas</th>
                    <th class="py-2 px-3">Petugas</th>
                    <th class="py-2 px-3">Sesi</th>
                    <th class="py-2 px-3">Status</th>
                    ${canEdit ? '<th class="py-2 px-3">Aksi</th>' : ''}
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#e2e8f0]/70">
                  ${(state.db.officer_attendance || []).map(o => `
                    <tr>
                      <td class="py-2 px-3 text-xs text-[#64748b]">${escapeHtml(o.date)}</td>
                      <td class="py-2 px-3 font-medium text-[#1e293b]">${escapeHtml(o.duty)}</td>
                      <td class="py-2 px-3 text-[#334155]">${escapeHtml(o.officer_name)}</td>
                      <td class="py-2 px-3 text-[#64748b]">${escapeHtml(o.session)}</td>
                      <td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-xs font-semibold ${o.status === 'Hadir' ? 'bg-[#dcfce7] text-[#16a34a]' : 'bg-amber-100 text-amber-800'}">${escapeHtml(o.status)}</span></td>
                      ${canEdit ? `
                        <td class="py-2 px-3">
                          <button type="button" onclick="toggleOfficerStatus('${o.id}')" class="btn-feedback px-2.5 py-1 rounded text-xs font-semibold border border-[#e2e8f0] bg-white hover:bg-slate-50">
                            Ubah Status
                          </button>
                        </td>
                      ` : ''}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="glass-card rounded-2xl p-6 space-y-4">
            <h3 class="text-base font-bold text-[#1e293b]">Absensi Mahasantri (H / I / S / A)</h3>
            <div class="overflow-x-auto">
              <table class="w-full text-sm text-left border-collapse">
                <thead>
                  <tr class="border-b border-[#e2e8f0] text-xs font-semibold text-[#64748b]">
                    <th class="py-2 px-3">NIM</th>
                    <th class="py-2 px-3">Nama Mahasantri</th>
                    <th class="py-2 px-3">Kamar</th>
                    <th class="py-2 px-3">Status</th>
                    ${canEdit ? '<th class="py-2 px-3">Aksi</th>' : ''}
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#e2e8f0]/70">
                  ${rows.map(att => `
                    <tr>
                      <td class="py-2 px-3 font-mono text-xs text-[#334155]">${escapeHtml(att.nim)}</td>
                      <td class="py-2 px-3 font-medium text-[#1e293b]">${escapeHtml(att.name)}</td>
                      <td class="py-2 px-3 text-xs text-[#64748b]">${escapeHtml(att.room)}</td>
                      <td class="py-2 px-3 font-bold text-[#5b46e8]">${escapeHtml(att.status)}</td>
                      ${canEdit ? `
                        <td class="py-2 px-3">
                          <div class="flex gap-1">
                            ${['H', 'I', 'S', 'A'].map(st => `
                              <button type="button" onclick="updateSantriAttendance('${att.id}', '${st}')"
                                class="btn-feedback px-2 py-1 rounded text-xs font-semibold border ${att.status === st ? 'bg-[#5b46e8] text-white border-[#5b46e8]' : 'bg-white text-[#334155] border-[#e2e8f0]'}">
                                ${st}
                              </button>
                            `).join('')}
                          </div>
                        </td>
                      ` : ''}
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    }

    function toggleOfficerStatus(id) {
      if (normalizeRole(state.currentUser.role) === 'mahasantri') return;
      const item = (state.db.officer_attendance || []).find(o => o.id === id);
      if (item) {
        item.status = item.status === 'Hadir' ? 'Izin / Digantikan' : 'Hadir';
        saveDatabase();
        renderApp();
      }
    }

    function updateSantriAttendance(id, status) {
      if (normalizeRole(state.currentUser.role) === 'mahasantri') return;
      const item = (state.db.santri_attendance || []).find(a => a.id === id);
      if (item) {
        item.status = status;
        saveDatabase();
        renderApp();
      }
    }

    // =========================================================================
    // 9. MODUL DASHBOARD NILAI & KALENDER AKADEMIK
    // =========================================================================
    function renderGradesModule(user) {
      const role = normalizeRole(user.role);
      let grades = state.db.academic_grades || [];
      if (role === 'mahasantri') {
        grades = grades.filter(g => g.nim === user.nim || g.name === user.name);
      }

      return `
        <div class="glass-card rounded-2xl p-6 space-y-4">
          <div>
            <h3 class="text-base font-bold text-[#1e293b]">Dashboard Nilai</h3>
            <p class="text-xs text-[#64748b]">Nilai dan predikat kelulusan menjadi rujukan otomatis nilai kelulusan Sertifikat & Syahadah.</p>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left border-collapse">
              <thead>
                <tr class="border-b border-[#e2e8f0] text-xs font-semibold text-[#64748b]">
                  <th class="py-2 px-3">NIM</th>
                  <th class="py-2 px-3">Nama Mahasantri</th>
                  <th class="py-2 px-3">Mata Pembinaan</th>
                  <th class="py-2 px-3">Nilai</th>
                  <th class="py-2 px-3">Predikat</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#e2e8f0]/70">
                ${grades.map(g => `
                  <tr>
                    <td class="py-2 px-3 font-mono text-xs text-[#334155]">${escapeHtml(g.nim)}</td>
                    <td class="py-2 px-3 font-medium text-[#1e293b]">${escapeHtml(g.name)}</td>
                    <td class="py-2 px-3 text-[#64748b]">${escapeHtml(g.subject)}</td>
                    <td class="py-2 px-3 font-bold text-[#1e293b]">${escapeHtml(g.score)} (${escapeHtml(g.grade)})</td>
                    <td class="py-2 px-3"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ece8ff] text-[#5b46e8]">${escapeHtml(g.predicate)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function renderCalendarModule() {
      return `
        <div class="glass-card rounded-2xl p-6 space-y-4">
          <h3 class="text-base font-bold text-[#1e293b]">Kalender Akademik Ma'had</h3>
          <div class="space-y-2.5">
            ${(state.db.academic_calendar || []).map(ev => `
              <div class="rounded-xl border border-[#e2e8f0] bg-white p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="text-sm font-semibold text-[#1e293b]">${escapeHtml(ev.title)}</p>
                  <p class="text-xs text-[#64748b]">Tanggal: ${escapeHtml(ev.date)}</p>
                </div>
                <span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#ece8ff] text-[#5b46e8]">${escapeHtml(ev.category)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 10. MODUL SERTIFIKAT & SYAHADAH
    // =========================================================================
    function renderCertificatesModule(user) {
      const role = normalizeRole(user.role);
      const isAdminPengurus = isAdminOrPengurusRole(role);
      const isMudabir = isMudabirAnyRole(role);
      let certs = state.db.certificates || [];

      if (role === 'mahasantri') {
        certs = certs.filter(c => c.nim === user.nim || c.student_name === user.name);
      } else if (isMudabir) {
        certs = certs.filter(c => user.kamar_binaan && user.kamar_binaan.includes(c.room));
      }

      if (isMudabir) {
        const groupedByRoom = {};
        certs.forEach(c => {
          const rmKey = c.room || (user.kamar_binaan || 'Kamar Wali Binaan');
          if (!groupedByRoom[rmKey]) groupedByRoom[rmKey] = [];
          groupedByRoom[rmKey].push(c);
        });

        return `
          <div class="glass-card rounded-2xl p-6 space-y-4">
            <div>
              <h3 class="text-base font-bold text-[#1e293b]">Sertifikat & Syahadah — Arsip Kamar Wali Binaan</h3>
              <p class="text-xs text-[#64748b]">Arsip sertifikat penghuni dikumpulkan jadi satu per kamar wali binaan dengan nilai kelulusan dari Dashboard Nilai.</p>
            </div>

            ${Object.keys(groupedByRoom).length === 0 ? `
              <p class="text-sm text-[#64748b]">Belum ada arsip sertifikat untuk kamar wali binaan Anda.</p>
            ` : Object.entries(groupedByRoom).map(([roomName, items]) => `
              <div class="rounded-2xl border border-[#e2e8f0] bg-white p-4 space-y-3">
                <div class="flex items-center justify-between border-b border-[#e2e8f0] pb-2">
                  <h4 class="font-bold text-sm text-[#1e293b]">Arsip Kamar: ${escapeHtml(roomName)}</h4>
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ece8ff] text-[#5b46e8]">${items.length} Sertifikat</span>
                </div>
                <div class="space-y-2">
                  ${items.map(item => {
                    const gradeRef = (state.db.academic_grades || []).find(g => g.nim === item.nim);
                    const predikat = gradeRef ? `${gradeRef.predicate} — Nilai ${gradeRef.score}` : `${item.predicate || 'Lulus'} — Nilai ${item.score || '-'}`;
                    return `
                      <div class="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p class="text-sm font-bold text-[#1e293b]">${escapeHtml(item.title)}</p>
                          <p class="text-xs text-[#64748b]">${escapeHtml(item.student_name)} • ${escapeHtml(item.cert_type)} • ${escapeHtml(item.issued_date)}</p>
                        </div>
                        <div class="flex items-center gap-2">
                          <span class="px-3 py-1 rounded-full text-xs font-semibold bg-[#ece8ff] text-[#5b46e8]">${escapeHtml(predikat)}</span>
                          <button type="button" onclick="previewCertificateDesign('${item.id}')" class="btn-feedback px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#e2e8f0] bg-white hover:bg-slate-50 text-[#334155]">
                            Pratinjau / Cetak
                          </button>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }

      return `
        <div class="glass-card rounded-2xl p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-bold text-[#1e293b]">Sertifikat & Syahadah</h3>
              <p class="text-xs text-[#64748b]">Nilai kelulusan otomatis diambil dari Dashboard Nilai; custom desain & edit judul khusus Admin dan Pengurus.</p>
            </div>
            ${isAdminPengurus ? `
              <div class="flex flex-wrap gap-2">
                <button type="button" onclick="openCustomCertificateDesignModal()" class="btn-feedback px-3.5 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-[#ece8ff] text-[#5b46e8] border border-[#e2e8f0]">
                  Custom Desain Sertifikat
                </button>
                <button type="button" onclick="openIssueCertificateModal()" class="btn-feedback px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] hover:bg-[#4935d4] text-white">
                  + Terbitkan Sertifikat
                </button>
              </div>
            ` : ''}
          </div>

          <div class="space-y-3">
            ${certs.map(c => {
              const gradeRef = (state.db.academic_grades || []).find(g => g.nim === c.nim);
              const scoreText = gradeRef ? `${gradeRef.predicate} — Nilai ${gradeRef.score}` : `${c.predicate || 'Lulus'} — Nilai ${c.score || '-'}`;
              return `
                <div class="rounded-xl border border-[#e2e8f0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 class="text-sm font-bold text-[#1e293b]">${escapeHtml(c.title)}</h4>
                    <p class="text-xs text-[#64748b]">${escapeHtml(c.student_name)} • ${escapeHtml(c.cert_type)} • ${escapeHtml(c.issued_date)}</p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="px-3 py-1 rounded-full text-xs font-semibold bg-[#ece8ff] text-[#5b46e8]">${escapeHtml(scoreText)}</span>
                    <button type="button" onclick="previewCertificateDesign('${c.id}')" class="btn-feedback px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#e2e8f0] bg-white hover:bg-slate-50 text-[#334155]">
                      Pratinjau / Cetak
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    function openIssueCertificateModal() {
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      const students = state.db.mahasantri || [];
      const firstStudent = students[0] || {};
      const firstGrade = (state.db.academic_grades || []).find(g => g.nim === firstStudent.nim);
      const initialScoreText = firstGrade ? `${firstGrade.predicate} — Nilai ${firstGrade.score}` : 'Mumtaz (Sangat Baik) — Nilai 91.5';

      document.getElementById('modal-root').innerHTML = `
        <div class="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div class="flex items-center justify-between">
              <h3 class="text-base font-bold text-[#1e293b]">Terbitkan Sertifikat (Nilai dari Dashboard Nilai)</h3>
              <button type="button" onclick="closeModal()" class="text-[#64748b] hover:text-[#1e293b] text-lg font-bold">✕</button>
            </div>
            <form onsubmit="submitIssueCertificate(event)" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Mahasantri</label>
                <select id="cert-student" onchange="syncCertificateGradeFromDashboard()" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm">
                  ${students.map(s => `<option value="${escapeHtml(s.nim)}">${escapeHtml(s.name)} (${escapeHtml(s.nim)})</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Judul Sertifikat / Syahadah</label>
                <input id="cert-title" type="text" required value="Syahadah Kelulusan Pembinaan Ma'had" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm bg-white" />
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-[#64748b] mb-1">Jenis Sertifikat</label>
                  <input id="cert-type" type="text" required value="Syahadah Tahsin & Tahfiz" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[#5b46e8] mb-1">Nilai & Predikat (Dashboard Nilai)</label>
                  <input id="cert-grade-display" type="text" readonly value="${escapeHtml(initialScoreText)}"
                    class="w-full rounded-xl border border-[#ece8ff] bg-[#f5f3ff] px-3 py-2 text-sm font-semibold text-[#1e293b]" />
                </div>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#e2e8f0] text-[#64748b]">Batal</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] text-white">Simpan Sertifikat</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    function syncCertificateGradeFromDashboard() {
      const nim = document.getElementById('cert-student').value;
      const g = (state.db.academic_grades || []).find(item => item.nim === nim);
      const el = document.getElementById('cert-grade-display');
      if (el) {
        el.value = g ? `${g.predicate} — Nilai ${g.score}` : 'Belum ada nilai di Dashboard Nilai';
      }
    }

    function submitIssueCertificate(e) {
      e.preventDefault();
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      const nim = document.getElementById('cert-student').value;
      const student = (state.db.mahasantri || []).find(s => s.nim === nim) || {};
      const gradeRef = (state.db.academic_grades || []).find(g => g.nim === nim);

      state.db.certificates.unshift({
        id: 'cert-' + Date.now(),
        nim,
        student_name: student.name || nim,
        room: student.room || '',
        title: document.getElementById('cert-title').value.trim(),
        cert_type: document.getElementById('cert-type').value.trim(),
        issued_date: new Date().toISOString().slice(0, 10),
        score: gradeRef ? gradeRef.score : '-',
        predicate: gradeRef ? gradeRef.predicate : 'Lulus'
      });
      saveDatabase();
      closeModal();
      renderApp();
    }

    function openCustomCertificateDesignModal() {
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      const d = state.db.certificate_design || {};
      document.getElementById('modal-root').innerHTML = `
        <div class="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 overflow-y-auto">
          <div class="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-xl my-8">
            <div class="flex items-center justify-between">
              <h3 class="text-base font-bold text-[#1e293b]">Custom Desain Sertifikat (Admin & Pengurus)</h3>
              <button type="button" onclick="closeModal()" class="text-[#64748b] hover:text-[#1e293b] text-lg font-bold">✕</button>
            </div>
            <form onsubmit="submitCustomCertificateDesign(event)" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Judul Kepala Sertifikat</label>
                <input id="cd-title" type="text" required value="${escapeHtml(d.headerTitle || '')}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Keterangan / Subjudul Sertifikat</label>
                <input id="cd-subtitle" type="text" required value="${escapeHtml(d.subtitle || '')}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-[#64748b] mb-1">Warna Aksen</label>
                  <input id="cd-color" type="color" value="${escapeHtml(d.accentColor || '#5b46e8')}" class="w-full h-10 rounded-xl border border-[#e2e8f0] px-1 py-1" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[#64748b] mb-1">Gaya Bingkai</label>
                  <select id="cd-frame" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm">
                    <option ${d.frameStyle === 'Bingkai Ganda' ? 'selected' : ''}>Bingkai Ganda</option>
                    <option ${d.frameStyle === 'Bingkai Klasik' ? 'selected' : ''}>Bingkai Klasik</option>
                    <option ${d.frameStyle === 'Minimalis Modern' ? 'selected' : ''}>Minimalis Modern</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[#64748b] mb-1">Jabatan Penanda Tangan</label>
                  <input id="cd-signer-role" type="text" value="${escapeHtml(d.signerRole || '')}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Nama Penanda Tangan</label>
                <input id="cd-signer-name" type="text" value="${escapeHtml(d.signerName || '')}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-[#64748b] mb-1">Impor Template Desain Sendiri (Gambar)</label>
                  <input id="cd-template-file" type="file" accept="image/*" class="w-full text-xs text-[#64748b]" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[#64748b] mb-1">Impor Tanda Tangan Digital (Gambar)</label>
                  <input id="cd-sign-file" type="file" accept="image/*" class="w-full text-xs text-[#64748b]" />
                </div>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#e2e8f0] text-[#64748b]">Batal</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] text-white">Simpan Desain</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolve) => {
        if (!file) return resolve(null);
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      });
    }

    async function submitCustomCertificateDesign(e) {
      e.preventDefault();
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      const d = state.db.certificate_design || {};
      const tplFile = document.getElementById('cd-template-file').files[0];
      const signFile = document.getElementById('cd-sign-file').files[0];
      const tplData = await readFileAsDataUrl(tplFile);
      const signData = await readFileAsDataUrl(signFile);

      state.db.certificate_design = {
        ...d,
        headerTitle: document.getElementById('cd-title').value.trim(),
        subtitle: document.getElementById('cd-subtitle').value.trim(),
        accentColor: document.getElementById('cd-color').value,
        frameStyle: document.getElementById('cd-frame').value,
        signerRole: document.getElementById('cd-signer-role').value.trim(),
        signerName: document.getElementById('cd-signer-name').value.trim(),
        templateImage: tplData || d.templateImage || '',
        signatureImage: signData || d.signatureImage || ''
      };
      saveDatabase();
      closeModal();
      renderApp();
    }

    function previewCertificateDesign(certId) {
      const cert = (state.db.certificates || []).find(c => c.id === certId);
      if (!cert) return;
      const d = state.db.certificate_design || {};
      const gradeRef = (state.db.academic_grades || []).find(g => g.nim === cert.nim);
      const nilaiInfo = gradeRef ? `${gradeRef.predicate} (Nilai: ${gradeRef.score})` : `${cert.predicate} (Nilai: ${cert.score})`;

      document.getElementById('modal-root').innerHTML = `
        <div class="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto">
          <div class="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div class="flex items-center justify-between no-print">
              <h3 class="text-base font-bold text-[#1e293b]">Pratinjau Sertifikat / Syahadah</h3>
              <div class="flex gap-2">
                <button type="button" onclick="window.print()" class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#5b46e8] text-white">Cetak</button>
                <button type="button" onclick="closeModal()" class="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#e2e8f0]">Tutup</button>
              </div>
            </div>
            <div class="rounded-xl p-6 text-center space-y-3 border-4" style="border-color: ${d.accentColor || '#5b46e8'}; background-image: ${d.templateImage ? `url(${d.templateImage})` : 'none'}; background-size: cover; background-position: center;">
              <p class="text-xs font-bold uppercase tracking-widest" style="color: ${d.accentColor || '#5b46e8'}">${escapeHtml(APP_NAME)}</p>
              <h2 class="text-xl font-extrabold text-[#1e293b]">${escapeHtml(d.headerTitle || 'SYAHADAH & SERTIFIKAT KELULUSAN')}</h2>
              <p class="text-xs text-[#64748b]">${escapeHtml(d.subtitle || '')}</p>
              <div class="py-2">
                <p class="text-lg font-bold text-[#1e293b]">${escapeHtml(cert.student_name)}</p>
                <p class="text-xs text-[#64748b]">NIM: ${escapeHtml(cert.nim)}</p>
                <p class="text-sm font-semibold text-[#334155] mt-1">${escapeHtml(cert.title)}</p>
                <p class="text-xs font-bold mt-1" style="color: ${d.accentColor || '#5b46e8'}">Capaian: ${escapeHtml(nilaiInfo)}</p>
              </div>
              <div class="pt-3 flex flex-col items-center">
                <p class="text-xs font-semibold text-[#334155]">${escapeHtml(d.signerRole || "Mudir / Pimpinan Ma'had")}</p>
                ${d.signatureImage ? `<img src="${d.signatureImage}" alt="TTD Digital" class="h-14 object-contain my-1" />` : '<div class="h-10"></div>'}
                <p class="text-xs font-bold text-[#1e293b] underline">${escapeHtml(d.signerName || "Dr. H. Ahmad Syafi'i, M.Ag.")}</p>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    // =========================================================================
    // 11. MODUL LAPORAN & LOG BOOK
    // =========================================================================
    function renderReportsModule(user) {
      const role = normalizeRole(user.role);
      const isAdminPengurus = isAdminOrPengurusRole(role);
      const isMudabir = isMudabirAnyRole(role);
      const isMusyrifMukim = role === 'musyrif_mukim';
      const isMusyrifAny = isMusyrifAnyRole(role);
      const activeMonth = state.selectedLogMonth || '2026-12';

      let mudabirReports = state.db.reports_journals || [];
      let mudabirDailyLogs = state.db.mudabir_daily_logs || [];
      if (isMudabir) {
        mudabirReports = mudabirReports.filter(r => r.author_name === user.name || (user.kamar_binaan && user.kamar_binaan.includes(r.room)));
        mudabirDailyLogs = mudabirDailyLogs.filter(l => l.author_name === user.name || (user.kamar_binaan && user.kamar_binaan.includes(l.room)));
      } else if (isMusyrifAny) {
        mudabirReports = mudabirReports.filter(r => r.pembimbing === user.name || (user.kamar_binaan && user.kamar_binaan.includes(r.room)));
        mudabirDailyLogs = mudabirDailyLogs.filter(l => l.pembimbing === user.name || (user.kamar_binaan && user.kamar_binaan.includes(l.room)));
      }

      const activeMudabirReport = mudabirReports[0] || {
        id: 'rep-default',
        month: activeMonth,
        author_name: user.name,
        author_role: role,
        pembimbing: user.pembimbing || 'Nur Muhamad Faizzudin, S.H.',
        building: "Ma'had Jadid Putra",
        room: user.kamar_binaan || "Ma'had Jadid Putra • Kamar 510",
        summary: 'Pendampingan kegiatan harian berjalan.',
        musyrif_note: 'Menunggu koreksi.',
        musyrif_signed: false,
        musyrif_signer_name: ''
      };

      const canDownloadMonthlyLog = isAdminPengurus || isMudabir || isMusyrifMukim;
      const signoff = state.db.musyrif_signoff || {};

      return `
        <div class="space-y-6">
          <div class="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-2">
              <label class="text-xs font-semibold text-[#64748b]">Periode Bulan:</label>
              <input type="month" value="${escapeHtml(activeMonth)}" onchange="changeLogMonth(this.value)"
                class="rounded-xl border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b]" />
            </div>
            ${canDownloadMonthlyLog ? `
              <button type="button" onclick="downloadMonthlyLogBook('${escapeHtml(activeMonth)}')"
                class="btn-feedback shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold bg-[#ece8ff] hover:bg-indigo-100 text-[#5b46e8]">
                ↓ Download Log Book (1 Bulan)
              </button>
            ` : ''}
          </div>

          ${(isMudabir || isMusyrifAny || isAdminPengurus) ? `
            <div class="glass-card rounded-2xl p-6 space-y-5">
              <div class="flex flex-wrap items-start justify-between gap-4 border-b border-[#e2e8f0] pb-4">
                <div class="space-y-1">
                  <span class="inline-block px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#ece8ff] text-[#5b46e8]">
                    ${isAdminPengurus ? 'MONITORING LOG BOOK MUDABIR / MUDABIRAH' : 'LAPORAN & LOG BOOK MUDABIR / MUDABIRAH'}
                  </span>
                  <h3 class="text-base sm:text-lg font-bold text-[#1e293b]">LOG BOOK KEGIATAN HARIAN — ${escapeHtml(activeMudabirReport.author_name.toUpperCase())}</h3>
                  <p class="text-xs text-[#64748b]">
                    Nama: <strong>${escapeHtml(activeMudabirReport.author_name)}</strong> • Jabatan: <strong>${escapeHtml(getRoleLabel(activeMudabirReport.author_role))}</strong> • Pembimbing: <strong>${escapeHtml(activeMudabirReport.pembimbing)}</strong> • ${escapeHtml(activeMudabirReport.building)} • ${escapeHtml(activeMudabirReport.room)}
                  </p>
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  ${isMudabir ? `
                    <button type="button" onclick="openAddMudabirLogModal()"
                      class="btn-feedback shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#5b46e8] hover:bg-[#4935d4] text-white">
                      + Tambah Log Book Harian
                    </button>
                  ` : ''}
                  ${canDownloadMonthlyLog ? `
                    <button type="button" onclick="downloadMonthlyLogBook('${escapeHtml(activeMonth)}')"
                      class="btn-feedback shrink-0 whitespace-nowrap px-4 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-[#ece8ff] text-[#5b46e8] border border-[#e2e8f0]">
                      ↓ Download Log Book (1 Bulan)
                    </button>
                  ` : ''}
                </div>
              </div>

              <div class="overflow-x-auto">
                <table class="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr class="border-b border-[#e2e8f0] text-xs font-semibold text-[#64748b]">
                      <th class="py-2 px-3">No</th>
                      <th class="py-2 px-3">Hari / Tanggal</th>
                      <th class="py-2 px-3">Waktu</th>
                      <th class="py-2 px-3">Kegiatan / Tugas</th>
                      <th class="py-2 px-3">TTD</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[#e2e8f0]/70">
                    ${mudabirDailyLogs.filter(l => !l.month || l.month === activeMonth).map((log, idx) => `
                      <tr>
                        <td class="py-2.5 px-3 text-xs text-[#64748b]">${idx + 1}</td>
                        <td class="py-2.5 px-3 text-xs font-medium text-[#1e293b]">${escapeHtml(log.date)}</td>
                        <td class="py-2.5 px-3 text-xs text-[#64748b]">${escapeHtml(log.time)}</td>
                        <td class="py-2.5 px-3 text-[#334155]">${escapeHtml(log.activity)}</td>
                        <td class="py-2.5 px-3 text-xs font-semibold ${log.signed ? 'text-[#16a34a]' : 'text-[#64748b]'}">
                          ${log.signed ? `✓ ${escapeHtml(log.author_name)}` : 'Belum TTD'}
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>

              <div class="rounded-xl border border-[#e2e8f0] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div class="space-y-0.5">
                  <p class="text-xs font-bold text-[#1e293b]">Koreksi & Paraf Wali Binaan (${escapeHtml(activeMudabirReport.pembimbing)})</p>
                  <p class="text-xs text-[#64748b]">Catatan: ${escapeHtml(activeMudabirReport.musyrif_note || '-')}</p>
                  <p class="text-xs font-semibold ${activeMudabirReport.musyrif_signed ? 'text-[#16a34a]' : 'text-amber-700'}">
                    ${activeMudabirReport.musyrif_signed ? `Telah dikoreksi & diparaf oleh ${escapeHtml(activeMudabirReport.musyrif_signer_name || activeMudabirReport.pembimbing)}` : 'Menunggu paraf wali binaan'}
                  </p>
                </div>
                ${isMusyrifAny ? `
                  <button type="button" onclick="openMusyrifCorrectionModal('${activeMudabirReport.id}')"
                    class="btn-feedback shrink-0 whitespace-nowrap px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] hover:bg-[#4935d4] text-white">
                    Koreksi & Paraf Binaan
                  </button>
                ` : ''}
              </div>
            </div>
          ` : ''}

          ${(isMusyrifAny || isAdminPengurus) ? `
            <div class="glass-card rounded-2xl p-6 space-y-5">
              <div class="flex flex-wrap items-start justify-between gap-4 border-b border-[#e2e8f0] pb-4">
                <div>
                  <span class="inline-block px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#ece8ff] text-[#5b46e8]">
                    ${isAdminPengurus ? 'MONITORING LOG BOOK MUSYRIF / MUSYRIFAH' : 'LOG BOOK & PEMBINAAN MUSYRIF / MUSYRIFAH'}
                  </span>
                  <h3 class="text-base sm:text-lg font-bold text-[#1e293b] mt-1">LOG BOOK KEGIATAN HARIAN — ${escapeHtml(user.name.toUpperCase())}</h3>
                  <p class="text-xs text-[#64748b]">
                    Nama Lengkap: <strong>${escapeHtml(user.name)}</strong> • Jabatan: <strong>${escapeHtml(getRoleLabel(role))}</strong> • Kamar/Kelompok Binaan: <strong>${escapeHtml(user.kamar_binaan || user.kelompok_binaan || '-')}</strong>
                  </p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  ${isMusyrifAny ? `
                    <button type="button" onclick="openAddMusyrifLogModal()"
                      class="btn-feedback shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] hover:bg-[#4935d4] text-white">
                      + Tambah Log Book Musyrif
                    </button>
                  ` : ''}
                  ${canDownloadMonthlyLog ? `
                    <button type="button" onclick="downloadMonthlyLogBook('${escapeHtml(activeMonth)}')"
                      class="btn-feedback shrink-0 whitespace-nowrap px-4 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-[#ece8ff] text-[#5b46e8] border border-[#e2e8f0]">
                      ↓ Download Log Book (1 Bulan)
                    </button>
                  ` : ''}
                </div>
              </div>

              <div class="space-y-2">
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#64748b]">B. Evaluasi Kinerja Mudabir / Mudabirah Binaan</h4>
                <div class="overflow-x-auto">
                  <table class="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr class="border-b border-[#e2e8f0] text-xs font-semibold text-[#64748b]">
                        <th class="py-2 px-3">No</th>
                        <th class="py-2 px-3">Nama Mudabir/ah</th>
                        <th class="py-2 px-3">Kamar Binaan</th>
                        <th class="py-2 px-3">Kedisiplinan (1-100)</th>
                        <th class="py-2 px-3">Keaktifan</th>
                        <th class="py-2 px-3">Catatan Evaluasi</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-[#e2e8f0]/70">
                      ${(state.db.musyrif_evaluations || []).map((ev, i) => `
                        <tr>
                          <td class="py-2 px-3 text-xs text-[#64748b]">${i + 1}</td>
                          <td class="py-2 px-3 font-medium text-[#1e293b]">${escapeHtml(ev.mudabir_name)}</td>
                          <td class="py-2 px-3 text-xs text-[#64748b]">${escapeHtml(ev.room)}</td>
                          <td class="py-2 px-3 font-bold text-[#5b46e8]">${escapeHtml(ev.discipline)}</td>
                          <td class="py-2 px-3 text-xs text-[#334155]">${escapeHtml(ev.activeness)}</td>
                          <td class="py-2 px-3 text-xs text-[#64748b]">${escapeHtml(ev.note)}</td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="space-y-2">
                <h4 class="text-xs font-bold uppercase tracking-wider text-[#64748b]">Log Book Kegiatan Harian</h4>
                <div class="overflow-x-auto">
                  <table class="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr class="border-b border-[#e2e8f0] text-xs font-semibold text-[#64748b]">
                        <th class="py-2 px-3">No</th>
                        <th class="py-2 px-3">Hari / Tanggal</th>
                        <th class="py-2 px-3">Waktu</th>
                        <th class="py-2 px-3">Kegiatan / Tugas</th>
                        <th class="py-2 px-3">TTD</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-[#e2e8f0]/70">
                      ${(state.db.musyrif_daily_logs || []).filter(m => !m.month || m.month === activeMonth).map((ml, i) => `
                        <tr>
                          <td class="py-2 px-3 text-xs text-[#64748b]">${i + 1}</td>
                          <td class="py-2 px-3 text-xs font-medium text-[#1e293b]">${escapeHtml(ml.dayDate)}</td>
                          <td class="py-2 px-3 text-xs text-[#64748b]">${escapeHtml(ml.time)}</td>
                          <td class="py-2 px-3 text-[#334155]">${escapeHtml(ml.task)}</td>
                          <td class="py-2 px-3 text-xs font-semibold ${ml.signed ? 'text-[#16a34a]' : 'text-[#64748b]'}">
                            ${ml.signed ? `✓ ${escapeHtml(ml.author_name)}` : 'Belum TTD'}
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>

              <div class="rounded-2xl border border-[#e2e8f0] bg-white p-5 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h4 class="text-sm font-bold uppercase tracking-wide text-[#1e293b]">E. LEMBAR PENGESAHAN LOG BOOK MUSYRIF / MUSYRIFAH</h4>
                  <button type="button" onclick="openEditSignoffNamesModal()"
                    class="btn-feedback shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#ece8ff] hover:bg-indigo-100 text-[#5b46e8]">
                    ✎ Edit Nama
                  </button>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                  <div class="rounded-xl border border-[#e2e8f0] p-4 space-y-2">
                    <p class="text-xs font-semibold text-[#64748b]">Menyetujui, Muwajjih Bidang Kesantrian</p>
                    <p class="text-xs italic ${signoff.muwajjihSigned ? 'text-[#16a34a] font-semibold' : 'text-[#64748b]'}">
                      ${signoff.muwajjihSigned ? 'Telah disetujui' : 'Menunggu pengesahan'}
                    </p>
                    <p class="text-xs font-bold text-[#1e293b] pt-2">( ${escapeHtml(signoff.muwajjihName || 'H. Muhammad Ridwan, M.Pd.I.')} )</p>
                    ${isMusyrifAny ? `<button type="button" onclick="toggleSignoff('muwajjihSigned')" class="btn-feedback px-3 py-1 rounded-lg text-[11px] font-semibold border border-[#e2e8f0]">Tandai Pengesahan</button>` : ''}
                  </div>

                  <div class="rounded-xl border border-[#e2e8f0] p-4 space-y-2">
                    <p class="text-xs font-semibold text-[#64748b]">Pembuat Laporan, Musyrif / Musyrifah</p>
                    <p class="text-xs italic ${signoff.pembuatSigned ? 'text-[#16a34a] font-semibold' : 'text-[#64748b]'}">
                      ${signoff.pembuatSigned ? 'Telah ditandatangani' : 'Belum ditandatangani'}
                    </p>
                    <p class="text-xs font-bold text-[#1e293b] pt-2">( ${escapeHtml(signoff.pembuatName || user.name)} )</p>
                    ${isMusyrifAny ? `<button type="button" onclick="toggleSignoff('pembuatSigned')" class="btn-feedback px-3 py-1 rounded-lg text-[11px] font-semibold border border-[#e2e8f0]">Bubuhkan TTD</button>` : ''}
                  </div>

                  <div class="rounded-xl border border-[#e2e8f0] p-4 space-y-2">
                    <p class="text-xs font-semibold text-[#64748b]">Mengetahui, Mudir Ma'had</p>
                    <p class="text-xs italic ${signoff.mudirSigned ? 'text-[#16a34a] font-semibold' : 'text-[#64748b]'}">
                      ${signoff.mudirSigned ? 'Diketahui Pimpinan' : 'Mengetahui Pimpinan'}
                    </p>
                    <p class="text-xs font-bold text-[#1e293b] pt-2">( ${escapeHtml(signoff.mudirName || "Dr. H. Ahmad Syafi'i, M.Ag.")} )</p>
                    ${isMusyrifAny ? `<button type="button" onclick="toggleSignoff('mudirSigned')" class="btn-feedback px-3 py-1 rounded-lg text-[11px] font-semibold border border-[#e2e8f0]">Tandai Diketahui</button>` : ''}
                  </div>
                </div>
              </div>
            </div>
          ` : ''}

          ${role === 'mahasantri' ? `
            <div class="glass-card rounded-2xl p-6 space-y-2">
              <h3 class="text-base font-bold text-[#1e293b]">Informasi Pembinaan & Jurnal</h3>
              <p class="text-xs text-[#64748b]">Laporan dan log book pembinaan dikelola oleh Mudabir/ah serta Musyrif/ah dan dimonitoring oleh Admin & Pengurus.</p>
            </div>
          ` : ''}
        </div>
      `;
    }

    function changeLogMonth(val) {
      state.selectedLogMonth = val;
      renderApp();
    }

    function openAddMudabirLogModal() {
      if (!isMudabirAnyRole(state.currentUser.role)) return;
      document.getElementById('modal-root').innerHTML = `
        <div class="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 class="text-base font-bold text-[#1e293b]">Tambah Log Book Harian Mudabir / Mudabirah</h3>
            <form onsubmit="submitAddMudabirLog(event)" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Tanggal</label>
                <input id="mdl-date" type="date" required value="${new Date().toISOString().slice(0, 10)}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Waktu</label>
                <input id="mdl-time" type="text" required value="04.30 - 06.00" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Kegiatan / Tugas</label>
                <textarea id="mdl-activity" rows="3" required class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm"></textarea>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#e2e8f0] text-[#64748b]">Batal</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] text-white">Simpan & TTD</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    function submitAddMudabirLog(e) {
      e.preventDefault();
      if (!isMudabirAnyRole(state.currentUser.role)) return;
      const user = state.currentUser;
      const dateVal = document.getElementById('mdl-date').value;
      state.db.mudabir_daily_logs.unshift({
        id: 'mdl-' + Date.now(),
        month: dateVal.slice(0, 7) || state.selectedLogMonth,
        date: dateVal,
        time: document.getElementById('mdl-time').value.trim(),
        activity: document.getElementById('mdl-activity').value.trim(),
        author_name: user.name,
        room: user.kamar_binaan || '',
        pembimbing: user.pembimbing || 'Nur Muhamad Faizzudin, S.H.',
        signed: true
      });
      saveDatabase();
      closeModal();
      renderApp();
    }

    function openMusyrifCorrectionModal(reportId) {
      if (!isMusyrifAnyRole(state.currentUser.role)) return;
      const rep = (state.db.reports_journals || []).find(r => r.id === reportId);
      if (!rep) return;
      document.getElementById('modal-root').innerHTML = `
        <div class="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 class="text-base font-bold text-[#1e293b]">Koreksi & Paraf Wali Binaan</h3>
            <form onsubmit="submitMusyrifCorrection(event, '${reportId}')" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Catatan Pembimbing</label>
                <textarea id="corr-note" rows="3" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm">${escapeHtml(rep.musyrif_note || '')}</textarea>
              </div>
              <label class="flex items-center gap-2 text-xs font-semibold text-[#334155]">
                <input id="corr-signed" type="checkbox" ${rep.musyrif_signed ? 'checked' : ''} />
                Bubuhkan Paraf / Tanda Tangan Wali Binaan (${escapeHtml(state.currentUser.name)})
              </label>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#e2e8f0] text-[#64748b]">Batal</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] text-white">Simpan Koreksi</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    function submitMusyrifCorrection(e, reportId) {
      e.preventDefault();
      if (!isMusyrifAnyRole(state.currentUser.role)) return;
      const rep = (state.db.reports_journals || []).find(r => r.id === reportId);
      if (!rep) return;
      rep.musyrif_note = document.getElementById('corr-note').value.trim();
      rep.musyrif_signed = document.getElementById('corr-signed').checked;
      rep.musyrif_signer_name = rep.musyrif_signed ? state.currentUser.name : '';
      saveDatabase();
      closeModal();
      renderApp();
    }

    function openAddMusyrifLogModal() {
      if (!isMusyrifAnyRole(state.currentUser.role)) return;
      document.getElementById('modal-root').innerHTML = `
        <div class="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 class="text-base font-bold text-[#1e293b]">Tambah Log Book Kegiatan Harian Musyrif / Musyrifah</h3>
            <form onsubmit="submitAddMusyrifLog(event)" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Hari / Tanggal</label>
                <input id="msl-day" type="text" required value="Senin, 7 Desember 2026" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Waktu</label>
                <input id="msl-time" type="text" required value="04.15 s/d Selesai" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Kegiatan / Tugas</label>
                <textarea id="msl-task" rows="3" required class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm"></textarea>
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#e2e8f0] text-[#64748b]">Batal</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] text-white">Simpan & TTD</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    function submitAddMusyrifLog(e) {
      e.preventDefault();
      if (!isMusyrifAnyRole(state.currentUser.role)) return;
      state.db.musyrif_daily_logs.unshift({
        id: 'msl-' + Date.now(),
        month: state.selectedLogMonth || '2026-12',
        dayDate: document.getElementById('msl-day').value.trim(),
        time: document.getElementById('msl-time').value.trim(),
        task: document.getElementById('msl-task').value.trim(),
        author_name: state.currentUser.name,
        signed: true
      });
      saveDatabase();
      closeModal();
      renderApp();
    }

    function openEditSignoffNamesModal() {
      const s = state.db.musyrif_signoff || {};
      document.getElementById('modal-root').innerHTML = `
        <div class="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div class="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 class="text-base font-bold text-[#1e293b]">Edit Nama Lembar Pengesahan</h3>
            <form onsubmit="submitEditSignoffNames(event)" class="space-y-3">
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Nama Muwajjih Bidang Kesantrian</label>
                <input id="so-muwajjih" type="text" required value="${escapeHtml(s.muwajjihName || '')}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Nama Pembuat Laporan (Musyrif / Musyrifah)</label>
                <input id="so-pembuat" type="text" required value="${escapeHtml(s.pembuatName || '')}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-[#64748b] mb-1">Nama Mudir Ma'had</label>
                <input id="so-mudir" type="text" required value="${escapeHtml(s.mudirName || '')}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
              </div>
              <div class="flex justify-end gap-2 pt-2">
                <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-semibold border border-[#e2e8f0] text-[#64748b]">Batal</button>
                <button type="submit" class="px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] text-white">Simpan Nama</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    function submitEditSignoffNames(e) {
      e.preventDefault();
      state.db.musyrif_signoff = {
        ...(state.db.musyrif_signoff || {}),
        muwajjihName: document.getElementById('so-muwajjih').value.trim(),
        pembuatName: document.getElementById('so-pembuat').value.trim(),
        mudirName: document.getElementById('so-mudir').value.trim()
      };
      saveDatabase();
      closeModal();
      renderApp();
    }

    function toggleSignoff(field) {
      if (!isMusyrifAnyRole(state.currentUser.role)) return;
      const s = state.db.musyrif_signoff || {};
      s[field] = !s[field];
      state.db.musyrif_signoff = s;
      saveDatabase();
      renderApp();
    }

    function downloadMonthlyLogBook(monthStr) {
      const role = normalizeRole(state.currentUser.role);
      const allowed = isAdminOrPengurusRole(role) || isMudabirAnyRole(role) || role === 'musyrif_mukim';
      if (!allowed) return;

      const mLogs = (state.db.mudabir_daily_logs || []).filter(l => !l.month || l.month === monthStr);
      const sLogs = (state.db.musyrif_daily_logs || []).filter(l => !l.month || l.month === monthStr);
      const signoff = state.db.musyrif_signoff || {};

      const lines = [
        `${state.db.settings.institutionName || APP_NAME}`,
        `REKAP LOG BOOK KEGIATAN HARIAN (PERIODE 1 BULAN: ${monthStr})`,
        `Diunduh oleh: ${state.currentUser.name} (${getRoleLabel(role)})`,
        `====================================================================`,
        ``,
        `[LOG BOOK HARIAN MUDABIR / MUDABIRAH]`,
        ...mLogs.map((l, i) => `${i + 1}. ${l.date} | ${l.time} | ${l.author_name} | ${l.activity} | TTD: ${l.signed ? 'Ya' : 'Belum'}`),
        ``,
        `[LOG BOOK HARIAN MUSYRIF / MUSYRIFAH]`,
        ...sLogs.map((l, i) => `${i + 1}. ${l.dayDate} | ${l.time} | ${l.author_name} | ${l.task} | TTD: ${l.signed ? 'Ya' : 'Belum'}`),
        ``,
        `LEMBAR PENGESAHAN:`,
        `Muwajjih Bidang Kesantrian : ${signoff.muwajjihName || '-'}`,
        `Pembuat Laporan          : ${signoff.pembuatName || '-'}`,
        `Mudir Ma'had             : ${signoff.mudirName || '-'}`
      ];

      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `LogBook-Mahad-${monthStr}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    // =========================================================================
    // 12. MODUL KEUANGAN, MANAJEMEN PENGGUNA & PENGATURAN SISTEM
    // =========================================================================
    function renderFinanceModule() {
      return `
        <div class="glass-card rounded-2xl p-6 space-y-4">
          <h3 class="text-base font-bold text-[#1e293b]">Keuangan Ma'had</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left border-collapse">
              <thead>
                <tr class="border-b border-[#e2e8f0] text-xs font-semibold text-[#64748b]">
                  <th class="py-2 px-3">Tanggal</th>
                  <th class="py-2 px-3">Uraian</th>
                  <th class="py-2 px-3">Jenis</th>
                  <th class="py-2 px-3">Nominal</th>
                  <th class="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#e2e8f0]/70">
                ${(state.db.finances || []).map(f => `
                  <tr>
                    <td class="py-2 px-3 text-xs text-[#64748b]">${escapeHtml(f.date)}</td>
                    <td class="py-2 px-3 font-medium text-[#1e293b]">${escapeHtml(f.title)}</td>
                    <td class="py-2 px-3 text-xs text-[#334155]">${escapeHtml(f.type)}</td>
                    <td class="py-2 px-3 font-semibold text-[#1e293b]">Rp ${Number(f.amount || 0).toLocaleString('id-ID')}</td>
                    <td class="py-2 px-3"><span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#dcfce7] text-[#16a34a]">${escapeHtml(f.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function renderUsersModule() {
      return `
        <div class="glass-card rounded-2xl p-6 space-y-4">
          <h3 class="text-base font-bold text-[#1e293b]">Manajemen Pengguna & Peran</h3>
          <div class="overflow-x-auto">
            <table class="w-full text-sm text-left border-collapse">
              <thead>
                <tr class="border-b border-[#e2e8f0] text-xs font-semibold text-[#64748b]">
                  <th class="py-2 px-3">Nama</th>
                  <th class="py-2 px-3">Username / ID</th>
                  <th class="py-2 px-3">Role</th>
                  <th class="py-2 px-3">Wilayah Binaan</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#e2e8f0]/70">
                ${(state.db.app_users || []).map(u => `
                  <tr>
                    <td class="py-2 px-3 font-medium text-[#1e293b]">${escapeHtml(u.name)}</td>
                    <td class="py-2 px-3 font-mono text-xs text-[#64748b]">${escapeHtml(u.username)}</td>
                    <td class="py-2 px-3"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#ece8ff] text-[#5b46e8]">${escapeHtml(getRoleLabel(u.role))}</span></td>
                    <td class="py-2 px-3 text-xs text-[#64748b]">${escapeHtml(u.kamar_binaan || u.kelompok_binaan || '-')}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    function renderSettingsModule() {
      const s = state.db.settings || {};
      return `
        <div class="glass-card rounded-2xl p-6 space-y-4">
          <h3 class="text-base font-bold text-[#1e293b]">Pengaturan Sistem</h3>
          <form onsubmit="submitSettingsUpdate(event)" class="space-y-3 max-w-xl">
            <div>
              <label class="block text-xs font-semibold text-[#64748b] mb-1">Nama Sistem / Lembaga</label>
              <input id="set-name" type="text" value="${escapeHtml(s.institutionName || APP_NAME)}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-[#64748b] mb-1">Tahun Akademik Aktif</label>
              <input id="set-year" type="text" value="${escapeHtml(s.academicYear || 'Ganjil 2026/2027')}" class="w-full rounded-xl border border-[#e2e8f0] px-3 py-2 text-sm" />
            </div>
            <button type="submit" class="btn-feedback px-4 py-2 rounded-xl text-xs font-semibold bg-[#5b46e8] text-white">Simpan Pengaturan</button>
          </form>
        </div>
      `;
    }

    function submitSettingsUpdate(e) {
      e.preventDefault();
      if (!isAdminOrPengurusRole(state.currentUser.role)) return;
      state.db.settings = {
        ...(state.db.settings || {}),
        institutionName: document.getElementById('set-name').value.trim() || APP_NAME,
        academicYear: document.getElementById('set-year').value.trim()
      };
      saveDatabase();
      renderApp();
    }

    (async function init() {
      await autoSetupDatabase();
      renderApp();
    })();