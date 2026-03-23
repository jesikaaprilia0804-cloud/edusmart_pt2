/* 1. GLOBAL VARIABLES & CONFIG */
let selectedRole = 'siswa';
let registerRole = 'siswa';
let editId = null; 

const firebaseConfig = {
  apiKey: "AIzaSyC8-ugSgkGk37dNP-htNVlB8FG5NkE2p4U",
  authDomain: "edusmart-8696e.firebaseapp.com",
  projectId: "edusmart-8696e",
  storageBucket: "edusmart-8696e.firebasestorage.app",
  messagingSenderId: "600335013389",
  appId: "1:600335013389:web:2ca195b7593cd76455e744",
  measurementId: "G-MGY3W2SJ5X"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

/* 2. DASHBOARD DATA (COPY) */
const roleCopy = {
  siswa: {
    roleLabel: 'Siswa',
    roleHint: 'Akses dashboard pembelajaran siswa.',
    registerHint: 'Akun siswa cocok untuk belajar mandiri.',
    welcome: 'Dashboard siswa aktif',
    heroBadge: 'EduSmart • Portal Siswa',
    heroTitle: 'Belajar lebih fokus dengan menu yang rapi.',
    heroDesc: 'Akses materi, quiz, dan kelas aktif dari satu dashboard.',
    quick: [
      { icon: '📚', title: 'Materi', desc: 'Baca modul pembelajaran.', link: 'materi.html', linkText: 'Buka materi' },
      { icon: '📝', title: 'Quiz', desc: 'Kerjakan quiz harian.', link: 'quiz.html', linkText: 'Lihat quiz' },
      { icon: '🏫', title: 'Kelas', desc: 'Lihat kelas aktif.', link: 'kelas.html', linkText: 'Masuk kelas' }
    ]
  },
  guru: {
    roleLabel: 'Guru',
    roleHint: 'Akses dashboard pengelolaan kelas guru.',
    registerHint: 'Akun guru untuk mengelola kelas dan materi.',
    welcome: 'Dashboard guru aktif',
    heroBadge: 'EduSmart • Portal Guru',
    heroTitle: 'Kelola pembelajaran kelas lebih informatif.',
    heroDesc: 'Unggah materi, buat quiz, dan pantau aktivitas.',
    quick: [
      { icon: '📘', title: 'Materi', desc: 'Susun modul pembelajaran.', link: 'materi.html', linkText: 'Kelola materi' },
      { icon: '🧾', title: 'Quiz', desc: 'Buat soal dan timer.', link: 'quiz.html', linkText: 'Atur quiz' },
      { icon: '🏫', title: 'Kelas', desc: 'Pantau jadwal mengajar.', link: 'kelas.html', linkText: 'Lihat kelas' }
    ]
  }
};

/* 3. AUTH FUNCTIONS (LOGIN & REGISTER) */
async function register() {
  const fullName = document.getElementById('fullName')?.value.trim();
  const email = document.getElementById('registerEmail')?.value.trim();
  const pass = document.getElementById('regPass')?.value;
  
  if (!fullName || !email || !pass) return alert('Data wajib lengkap.');
  if (!/^(?=.*[A-Z])(?=.*[0-9]).{8,}$/.test(pass)) return alert("Pass wajib 8+ karakter, Angka, & Huruf Besar.");

  try {
    await db.collection("users").add({
      nama_lengkap: fullName,
      email: email,
      password: pass, 
      role: registerRole,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    alert("Pendaftaran Berhasil!");
    showLogin();
  } catch (e) { alert("Gagal simpan data."); }
}

async function login() {
  const email = document.getElementById('loginEmail')?.value.trim();
  const pass = document.getElementById('loginPass')?.value;
  if (!email || !pass) return alert("Email/Password kosong.");

  try {
    const snapshot = await db.collection("users")
      .where("email", "==", email)
      .where("password", "==", pass)
      .where("role", "==", selectedRole)
      .get();

    if (snapshot.empty) return alert("Login Gagal: Akun tidak ditemukan/Role salah.");

    snapshot.forEach(doc => {
      localStorage.setItem('edusmartUser', JSON.stringify({
        name: doc.data().nama_lengkap,
        email: doc.data().email,
        role: doc.data().role
      }));
    });
    window.location.href = 'dashboard.html';
  } catch (e) { alert("Error koneksi."); }
}

/* 4. CRUD MATERI (DIPERBAIKI) */
async function muatMateri() {
  const grid = document.getElementById('materiGrid');
  if (!grid) return;
  const user = JSON.parse(localStorage.getItem('edusmartUser') || '{}');

  try {
    const snapshot = await db.collection("materi").orderBy("createdAt", "desc").get();
    grid.innerHTML = "";
    snapshot.forEach((doc) => {
      const data = doc.data();
      const id = doc.id;
      const tgl = data.createdAt ? data.createdAt.toDate().toLocaleDateString('id-ID') : 'Baru';
      const isOwner = user.role === 'guru' && user.email === data.email_pengunggah;

      grid.innerHTML += `
        <article class="card-subject">
          <div class="subject-tag">${data.kategori}</div>
          <h3>${data.judul}</h3>
          <p>${data.deskripsi}</p>
          <small>📅 ${tgl} • 👤 ${data.pengunggah}</small>
          <div class="card-footer-row" style="margin-top:10px; display:flex; justify-content:space-between;">
            <a href="${data.link_sumber}" target="_blank" class="btn-buka">Buka</a>
            ${isOwner ? `
              <div style="display:flex; gap:5px;">
                <button onclick='prepareEdit(${JSON.stringify({id, ...data})})' style="cursor:pointer">✏️</button>
                <button onclick="hapusMateri('${id}')" style="cursor:pointer">🗑️</button>
              </div>` : ''}
          </div>
        </article>`;
    });
  } catch (e) { console.error(e); }
}

async function tambahMateri() {
  const user = JSON.parse(localStorage.getItem('edusmartUser'));
  const judul = document.getElementById('materiTitle').value;
  const kategori = document.getElementById('materiCategory').value;
  const deskripsi = document.getElementById('materiDesc').value;
  const link = document.getElementById('materiLink').value;

  try {
    await db.collection("materi").add({
      judul, kategori, deskripsi, link_sumber: link,
      pengunggah: user.name, email_pengunggah: user.email,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    toggleModal('modalMateri');
    muatMateri();
  } catch (e) { alert("Gagal unggah."); }
}

async function hapusMateri(id) {
  if (confirm("Hapus materi?")) {
    await db.collection("materi").doc(id).delete();
    muatMateri();
  }
}

async function simpanEditMateri() {
  await db.collection("materi").doc(editId).update({
    judul: document.getElementById('materiTitle').value,
    kategori: document.getElementById('materiCategory').value,
    deskripsi: document.getElementById('materiDesc').value,
    link_sumber: document.getElementById('materiLink').value
  });
  toggleModal('modalMateri');
  muatMateri();
}

function prepareEdit(data) { toggleModal('modalMateri', data); }

/* 5. UI CONTROLS */
function setRole(role) { 
  selectedRole = role; 
  document.querySelectorAll('#roleSwitch .role-btn').forEach(b => b.classList.toggle('active', b.dataset.role === role));
}

function setRegisterRole(role) { 
  registerRole = role; 
  document.querySelectorAll('#registerRoleSwitch .role-btn').forEach(b => b.classList.toggle('active', b.dataset.role === role));
}

function toggleModal(id, data = null) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.toggle('hidden');
  
  if (data && !modal.classList.contains('hidden')) {
    editId = data.id;
    document.getElementById('materiTitle').value = data.judul;
    document.getElementById('materiCategory').value = data.kategori;
    document.getElementById('materiDesc').value = data.deskripsi;
    document.getElementById('materiLink').value = data.link_sumber;
    modal.querySelector('.btn-primary').onclick = simpanEditMateri;
  } else {
    editId = null;
    modal.querySelector('.btn-primary').onclick = tambahMateri;
  }
}

function showRegister() { document.getElementById('loginForm').classList.add('hidden'); document.getElementById('registerForm').classList.remove('hidden'); }
function showLogin() { document.getElementById('registerForm').classList.add('hidden'); document.getElementById('loginForm').classList.remove('hidden'); }

/* 6. INITIALIZATION */
document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('dashboard.html')) {
    const user = JSON.parse(localStorage.getItem('edusmartUser') || '{}');
    if (!user.email) return window.location.href = 'index.html';
    
    muatMateri();
    const copy = roleCopy[user.role];
    document.getElementById('welcomeLabel').textContent = `${copy.welcome} • ${user.name}`;
    document.getElementById('heroTitle').textContent = copy.heroTitle;
    
    const quickGrid = document.getElementById('quickGrid');
    if(quickGrid) quickGrid.innerHTML = copy.quick.map(item => `
      <div class="quick-card"><h3>${item.icon} ${item.title}</h3><p>${item.desc}</p></div>
    `).join('');

    if (user.role === 'guru') {
        const btn = document.getElementById('materiAction');
        if(btn) btn.onclick = () => toggleModal('modalMateri');
    }
  }
});