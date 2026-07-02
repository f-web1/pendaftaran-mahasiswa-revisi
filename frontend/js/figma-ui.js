// Integrasi frontend dengan backend FastAPI untuk UI sesuai screenshot Figma
const Rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });

function fgStatusText(status) {
  return {
    draft: 'Draft',
    submitted: 'Menunggu Review',
    review: 'Sedang Diproses',
    accepted: 'Diterima',
    rejected: 'Ditolak'
  }[status] || 'Belum Mengisi';
}

function fgStatusBadge(status) {
  return {
    draft: 'fg-badge-gray',
    submitted: 'fg-badge-orange',
    review: 'fg-badge-blue',
    accepted: 'fg-badge-green',
    rejected: 'fg-badge-red'
  }[status] || 'fg-badge-gray';
}

function fmtDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('id-ID', { day:'2-digit', month:'long', year:'numeric' });
}

function setText(selector, value) {
  document.querySelectorAll(selector).forEach(el => el.textContent = value ?? '-');
}

function activeLink() {
  const name = location.pathname.split('/').pop() || 'dashboard.html';
  document.querySelectorAll('.fg-side-link').forEach(a => {
    if ((a.getAttribute('href') || '').endsWith(name)) a.classList.add('active');
  });
}

function bindSidebar() {
  document.querySelectorAll('[data-sidebar-toggle]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelector('.fg-app')?.classList.toggle('sidebar-open');
  }));
}

async function fgRequire(role) {
  const user = await requireAuth(role);
  if (!user) return null;
  const first = (user.full_name || 'Mahasiswa').split(' ')[0];
  setText('[data-user-fullname]', user.full_name);
  setText('[data-user-firstname]', first);
  setText('[data-user-email]', user.email);
  setText('[data-user-role]', user.role === 'admin' ? 'Administrator' : 'Mahasiswa');
  return user;
}

async function getMyAppSafe() {
  try { return await apiFetch('/applications/me'); } catch { return null; }
}

async function loadProgramsTo(selectId) {
  const select = document.getElementById(selectId);
  const programs = await apiFetch('/programs');
  if (select) {
    select.innerHTML = '<option value="">Pilih program studi</option>' + programs.map(p => `<option value="${p.id}">${p.name} (${p.degree})</option>`).join('');
  }
  return programs;
}

async function initAuthPages() {
  document.querySelectorAll('.fg-role-tab').forEach(tab => tab.addEventListener('click', () => {
    document.querySelectorAll('.fg-role-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
  }));
  document.querySelectorAll('[data-toggle-password]').forEach(icon => {
    icon.addEventListener('click', () => {
      const input = document.getElementById(icon.dataset.togglePassword);
      if (!input) return;
      input.type = input.type === 'password' ? 'text' : 'password';
      icon.classList.toggle('fa-eye');
      icon.classList.toggle('fa-eye-slash');
    });
  });
  if (document.getElementById('programStudi')) await loadProgramsTo('programStudi');

  const loginForm = document.getElementById('fgLoginForm');
  if (loginForm) loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = loginForm.querySelector('button[type="submit"]');
    const old = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memproses...';
    try {
      const emailInput = document.getElementById('email');
      const passwordInput = document.getElementById('password');
      const token = await apiFetch('/auth/login', {
        method:'POST',
        body: JSON.stringify({
          email: (emailInput?.value || '').trim(),
          password: passwordInput?.value || ''
        })
      });
      setToken(token.access_token);
      const user = await loadCurrentUser();
      window.location.href = user.role === 'admin' ? 'admin/dashboard.html' : 'mahasiswa/dashboard.html';
    } catch (err) {
      const message = err.message.includes('Failed to fetch')
        ? 'Koneksi ke backend gagal. Pastikan server lokal berjalan.'
        : err.message;
      toast(message, 'error');
    }
    finally { btn.disabled = false; btn.innerHTML = old; }
  });

  const registerForm = document.getElementById('fgRegisterForm');
  if (registerForm) registerForm.addEventListener('submit', async e => {
    e.preventDefault();
    const password = document.getElementById('regPassword').value;
    const confirm = document.getElementById('confirmPassword').value;
    if (password !== confirm) return toast('Konfirmasi password tidak sama.', 'error');
    const fullName = `${namaDepan.value} ${namaBelakang.value}`.trim();
    const btn = registerForm.querySelector('button[type="submit"]');
    const old = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Membuat Akun...';
    try {
      await apiFetch('/auth/register', { method:'POST', body: JSON.stringify({ email: regEmail.value, password, full_name: fullName }) });
      localStorage.setItem('pmb_pending_program_id', programStudi.value || '');
      localStorage.setItem('pmb_pending_phone', noTelepon.value || '');
      toast('Akun berhasil dibuat. Silakan login.', 'success');
      setTimeout(() => location.href = 'login.html', 900);
    } catch (err) { toast(err.message, 'error'); }
    finally { btn.disabled = false; btn.innerHTML = old; }
  });
}

async function initStudentDashboard() {
  if (!location.pathname.endsWith('/mahasiswa/dashboard.html')) return;
  const app = await getMyAppSafe();
  const summary = await apiFetch('/student/dashboard').catch(() => null);
  if (summary) {
    setText('[data-total-mk]', summary.academic.total_courses);
    setText('[data-total-sks]', summary.academic.total_credits);
    setText('[data-ipk]', summary.academic.gpa);
    setText('[data-sks-sisa]', summary.academic.remaining_credits);
  }
  if (app) {
    setText('[data-registration-number]', app.registration_number || 'Belum tersedia');
    setText('[data-program-name]', app.program?.name || '-');
    setText('[data-status-text]', fgStatusText(app.status));
    const badge = document.querySelector('[data-status-badge]');
    if (badge) badge.className = `fg-badge ${fgStatusBadge(app.status)}`;
  }
}

async function initPendaftaranForm() {
  if (!location.pathname.endsWith('/mahasiswa/pendaftaran.html')) return;
  const user = getCurrentUserCache();
  await loadProgramsTo('program_id');
  let app = await getMyAppSafe();
  if (user && document.getElementById('full_name')) full_name.value = user.full_name || '';
  if (localStorage.getItem('pmb_pending_phone') && document.getElementById('phone')) phone.value = localStorage.getItem('pmb_pending_phone');
  if (localStorage.getItem('pmb_pending_program_id') && document.getElementById('program_id')) program_id.value = localStorage.getItem('pmb_pending_program_id');
  if (app) {
    ['program_id','nik','full_name','birth_place','birth_date','gender','address','phone','school_origin','graduation_year'].forEach(k => {
      const el = document.getElementById(k); if (el && app[k] !== null && app[k] !== undefined) el.value = app[k];
    });
  }
  const steps = Array.from(document.querySelectorAll('.fg-form-step'));
  const stepItems = Array.from(document.querySelectorAll('.fg-step'));
  let current = 0;
  function showStep(index){
    current = index;
    steps.forEach((s,i)=>s.classList.toggle('hidden', i!==index));
    stepItems.forEach((s,i)=>{s.classList.toggle('active', i===index); s.classList.toggle('done', i<index);});
    document.getElementById('prevStep')?.classList.toggle('hidden', index===0);
    document.getElementById('nextStep')?.classList.toggle('hidden', index===steps.length-1);
    document.getElementById('saveDraft')?.classList.toggle('hidden', index!==steps.length-1);
    document.getElementById('submitFinal')?.classList.toggle('hidden', index!==steps.length-1);
    if (index===steps.length-1) renderPreview();
  }
  function formPayload(){
    return {
      program_id: Number(program_id.value), nik: nik.value, full_name: full_name.value, birth_place: birth_place.value,
      birth_date: birth_date.value, gender: gender.value, address: address.value, phone: phone.value,
      school_origin: school_origin.value, graduation_year: Number(graduation_year.value)
    };
  }
  function renderPreview(){
    const map = {
      'Nomor Induk Kependudukan': nik.value,
      'Nama Lengkap': full_name.value,
      'Tempat/Tanggal Lahir': `${birth_place.value}, ${birth_date.value}`,
      'Jenis Kelamin': gender.value === 'male' ? 'Laki-laki' : 'Perempuan',
      'Alamat': address.value,
      'Nomor Telepon': phone.value,
      'Asal Sekolah': school_origin.value,
      'Tahun Lulus': graduation_year.value,
      'Program Studi': program_id.options[program_id.selectedIndex]?.text || '-'
    };
    const box = document.getElementById('previewBox');
    if (box) box.innerHTML = Object.entries(map).map(([k,v]) => `<div class="fg-summary-row"><span>${k}</span><span>${v || '-'}</span></div>`).join('');
  }
  async function saveApplication(submit=false){
    const btn = submit ? document.getElementById('submitFinal') : document.getElementById('saveDraft');
    const old = btn?.innerHTML;
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menyimpan...'; }
    try {
      const payload = formPayload();
      app = await getMyAppSafe();
      await apiFetch(app ? '/applications/me' : '/applications', { method: app ? 'PUT':'POST', body: JSON.stringify(payload) });
      app = await getMyAppSafe();
      localStorage.removeItem('pmb_pending_program_id');
      if (submit) {
        await apiFetch('/applications/me/submit', { method:'POST' });
        toast('Formulir pendaftaran berhasil dikirim.', 'success');
        setTimeout(()=>location.href='status.html', 800);
      } else toast('Draft pendaftaran berhasil disimpan.', 'success');
    } catch(err) { toast(err.message, 'error'); }
    finally { if (btn) { btn.disabled = false; btn.innerHTML = old; } }
  }
  document.getElementById('nextStep')?.addEventListener('click', () => showStep(Math.min(current+1, steps.length-1)));
  document.getElementById('prevStep')?.addEventListener('click', () => showStep(Math.max(current-1, 0)));
  document.getElementById('saveDraft')?.addEventListener('click', () => saveApplication(false));
  document.getElementById('submitFinal')?.addEventListener('click', () => saveApplication(true));
  showStep(0);
}

async function initStatusPage() {
  if (!location.pathname.endsWith('/mahasiswa/status.html')) return;
  const app = await getMyAppSafe();
  const card = document.getElementById('statusCard');
  if (!card) return;
  if (!app) {
    card.innerHTML = `<div class="fg-status-icon pending"><i class="fa-solid fa-file-circle-question"></i></div><h2>Belum Mengisi Formulir</h2><p>Silakan lengkapi formulir pendaftaran mahasiswa terlebih dahulu.</p><a class="fg-btn fg-btn-primary" href="pendaftaran.html">Isi Formulir</a>`;
    return;
  }
  const type = app.status === 'accepted' ? 'accepted' : app.status === 'rejected' ? 'rejected' : 'pending';
  const icon = app.status === 'accepted' ? 'fa-circle-check' : app.status === 'rejected' ? 'fa-circle-xmark' : 'fa-clock';
  const title = app.status === 'accepted' ? 'Selamat! Anda Dinyatakan Lulus (Keterima)' : app.status === 'rejected' ? 'Mohon Maaf, Anda Tidak Lulus (Ditolak)' : 'Sedang Diproses';
  const desc = app.status === 'accepted' ? 'Anda telah dinyatakan lulus seleksi dan diterima sebagai calon mahasiswa baru. Lanjutkan ke pembayaran dan registrasi ulang.' : app.status === 'rejected' ? 'Mohon maaf, Anda dinyatakan tidak lulus seleksi. Silakan periksa kembali data pendaftaran atau hubungi admin PMB.' : 'Berkas dan data pendaftaran Anda sedang diperiksa oleh admin.';
  card.innerHTML = `
    <div class="fg-status-icon ${type}"><i class="fa-solid ${icon}"></i></div>
    <h2>${title}</h2><p>${desc}</p>
    <div class="fg-status-detail">
      <div class="fg-summary-row"><span>Nama</span><span>${app.full_name}</span></div>
      <div class="fg-summary-row"><span>No. Pendaftaran</span><span>${app.registration_number || '-'}</span></div>
      <div class="fg-summary-row"><span>Program Studi</span><span>${app.program?.name || '-'}</span></div>
      <div class="fg-summary-row"><span>Status</span><span><span class="fg-badge ${fgStatusBadge(app.status)}">${fgStatusText(app.status)}</span></span></div>
    </div>
    <div class="fg-timeline">
      <div class="fg-timeline-item done"><span class="fg-timeline-bullet"></span><div><h4>Formulir dikirim</h4><p>${fmtDate(app.submitted_at || app.created_at)}</p></div></div>
      <div class="fg-timeline-item ${['review','accepted','rejected'].includes(app.status) ? 'done':'active'}"><span class="fg-timeline-bullet"></span><div><h4>Verifikasi berkas</h4><p>Admin memeriksa kelengkapan dokumen</p></div></div>
      <div class="fg-timeline-item ${['accepted','rejected'].includes(app.status) ? 'active':''}"><span class="fg-timeline-bullet"></span><div><h4>Pengumuman hasil</h4><p>Status akhir pendaftaran</p></div></div>
    </div>
    <div class="fg-form-actions"><a href="dashboard.html" class="fg-btn fg-btn-light">Kembali</a>${app.status === 'accepted' ? '<a href="registrasi-ulang.html" class="fg-btn fg-btn-success">Registrasi Ulang</a>' : '<a href="pendaftaran.html" class="fg-btn fg-btn-outline">Lihat Formulir</a>'}</div>`;
}

async function initProfilePage() {
  if (!location.pathname.endsWith('/mahasiswa/profil.html')) return;
  const app = await getMyAppSafe();
  const user = getCurrentUserCache();
  setText('[data-profile-name]', app?.full_name || user?.full_name || '-');
  setText('[data-profile-email]', user?.email || '-');
  setText('[data-profile-program]', app?.program?.name || '-');
  const box = document.getElementById('profileInfo');
  if (box) box.innerHTML = `
    <div class="fg-summary-row"><span>NIK</span><span>${app?.nik || '-'}</span></div>
    <div class="fg-summary-row"><span>Tempat, Tanggal Lahir</span><span>${app ? `${app.birth_place}, ${fmtDate(app.birth_date)}` : '-'}</span></div>
    <div class="fg-summary-row"><span>Jenis Kelamin</span><span>${app?.gender === 'male' ? 'Laki-laki' : app?.gender === 'female' ? 'Perempuan' : '-'}</span></div>
    <div class="fg-summary-row"><span>Alamat</span><span>${app?.address || '-'}</span></div>
    <div class="fg-summary-row"><span>No. Telepon</span><span>${app?.phone || '-'}</span></div>
    <div class="fg-summary-row"><span>Asal Sekolah</span><span>${app?.school_origin || '-'}</span></div>`;
}

async function initUploadPage() {
  if (!location.pathname.endsWith('/mahasiswa/registrasi-ulang.html')) return;
  const app = await getMyAppSafe();
  document.querySelectorAll('[data-doc-type]').forEach(card => {
    const type = card.dataset.docType;
    if (app?.documents?.some(d => d.document_type === type)) card.classList.add('uploaded');
    card.addEventListener('click', () => {
      const input = document.createElement('input'); input.type = 'file'; input.accept = '.pdf,.jpg,.jpeg,.png';
      input.onchange = async () => {
        if (!input.files.length) return;
        const fd = new FormData(); fd.append('document_type', type); fd.append('file', input.files[0]);
        try {
          await apiFetch('/applications/me/documents', { method:'POST', body: fd });
          card.classList.add('uploaded');
          card.querySelector('p').textContent = input.files[0].name;
          card.querySelector('i').className = 'fa-solid fa-circle-check';
          toast('Dokumen berhasil diunggah.', 'success');
        } catch(err) { toast(err.message, 'error'); }
      };
      input.click();
    });
  });
}

async function initBillingPage() {
  if (!location.pathname.endsWith('/mahasiswa/pembayaran.html')) return;
  const billing = await apiFetch('/student/billing').catch(()=>null);
  if (!billing) return;
  setText('[data-billing-total]', Rupiah.format(billing.total_due));
  setText('[data-billing-va]', billing.virtual_account);
  const list = document.getElementById('billingList');
  if (list) list.innerHTML = billing.items.map(item => `<div class="fg-bill-item"><div class="fg-bill-left"><div class="fg-bill-icon"><i class="fa-solid fa-receipt"></i></div><div><h4>${item.name}</h4><p>${item.due_date}</p></div></div><div class="fg-bill-amount">${Rupiah.format(item.amount)}</div></div>`).join('');
  document.getElementById('payNow')?.addEventListener('click', () => {
    document.body.insertAdjacentHTML('beforeend', `<div class="fg-modal-backdrop" id="payModal"><div class="fg-modal"><h3>Pilih Pembayaran</h3><p>Silakan pilih metode pembayaran yang tersedia.</p><div class="fg-payment-method active"><i class="fa-solid fa-building-columns"></i><div><strong>Virtual Account</strong><br><small>BRI / BNI / Mandiri / BCA</small></div></div><div class="fg-va-box"><span>${billing.virtual_account}</span><i class="fa-regular fa-copy"></i></div><div class="fg-form-actions"><button class="fg-btn fg-btn-light" onclick="payModal.remove()">Batal</button><button class="fg-btn fg-btn-primary" onclick="payModal.remove();toast('Simulasi pembayaran berhasil.', 'success')">Konfirmasi</button></div></div></div>`);
  });
}

async function initKrsPage() {
  if (!location.pathname.endsWith('/mahasiswa/krs.html')) return;
  const data = await apiFetch('/student/krs').catch(()=>null);
  if (!data) return;
  setText('[data-krs-total-sks]', `${data.selected_credits} / ${data.max_credits} SKS`);
  const progress = document.querySelector('[data-krs-progress]');
  if (progress) progress.style.width = `${Math.min(100, data.selected_credits / data.max_credits * 100)}%`;
  const tbody = document.getElementById('krsTable');
  if (tbody) tbody.innerHTML = data.courses.map(c => `<tr><td>${c.code}</td><td><strong>${c.name}</strong><br><small class="text-muted">${c.lecturer}</small></td><td>${c.credits}</td><td>${c.schedule}</td><td><span class="fg-badge fg-badge-green">Dipilih</span></td></tr>`).join('');
}

async function initAcademicPage() {
  if (!location.pathname.endsWith('/mahasiswa/akademik.html')) return;
  const data = await apiFetch('/student/academic').catch(()=>null);
  if (!data) return;
  setText('[data-academic-gpa]', data.gpa);
  setText('[data-academic-credits]', data.total_credits);
  const courses = document.getElementById('academicCourses');
  if (courses) courses.innerHTML = data.current_courses.map(c => `<div class="fg-course-card"><div><h4>${c.name}</h4><p>${c.code} • ${c.credits} SKS</p></div><span class="fg-badge fg-badge-green">${c.grade || 'Aktif'}</span></div>`).join('');
  const schedule = document.getElementById('scheduleList');
  if (schedule) schedule.innerHTML = data.schedule.map(s => `<div class="fg-schedule-item"><h4>${s.course}</h4><p>${s.day}, ${s.time}<br>${s.room}</p></div>`).join('');
}

async function initAdminDashboard() {
  if (!location.pathname.endsWith('/admin/dashboard.html')) return;
  const stats = await apiFetch('/admin/stats').catch(()=>null);
  if (!stats) return;
  setText('[data-admin-total]', stats.total_applications);
  setText('[data-admin-accepted]', stats.accepted);
  setText('[data-admin-review]', stats.review);
  setText('[data-admin-rejected]', stats.rejected);
  const rows = document.getElementById('adminRecentRows');
  if (rows) rows.innerHTML = stats.recent_applications.map(app => `<tr><td><strong>${app.full_name}</strong><br><small class="text-muted">${app.email || '-'}</small></td><td>${app.program || '-'}</td><td><span class="fg-badge ${fgStatusBadge(app.status)}">${fgStatusText(app.status)}</span></td><td>${fmtDate(app.created_at)}</td></tr>`).join('') || '<tr><td colspan="4" class="text-muted">Belum ada data.</td></tr>';
}

async function initAdminApplications() {
  if (!location.pathname.endsWith('/admin/pendaftaran.html')) return;
  const tbody = document.getElementById('adminApplicationRows');
  async function render(){
    const status = document.getElementById('filterStatus')?.value || '';
    const apps = await apiFetch('/admin/applications' + (status ? `?status=${status}` : ''));
    tbody.innerHTML = apps.map(app => `<tr><td><strong>${app.full_name}</strong><br><small class="text-muted">${app.registration_number || 'Belum ada nomor'}</small></td><td>${app.program?.name || '-'}</td><td>${app.phone}</td><td><span class="fg-badge ${fgStatusBadge(app.status)}">${fgStatusText(app.status)}</span></td><td><button class="fg-btn fg-btn-success fg-btn-sm" data-id="${app.id}" data-status="accepted"><i class="fa-solid fa-check"></i></button> <button class="fg-btn fg-btn-danger fg-btn-sm" data-id="${app.id}" data-status="rejected"><i class="fa-solid fa-xmark"></i></button></td></tr>`).join('') || '<tr><td colspan="5" class="text-muted">Belum ada data.</td></tr>';
  }
  tbody?.addEventListener('click', async e => {
    const btn = e.target.closest('[data-id]'); if (!btn) return;
    try { await apiFetch(`/admin/applications/${btn.dataset.id}/status`, { method:'PATCH', body: JSON.stringify({ status:btn.dataset.status, note:'Diperbarui admin' }) }); toast('Status berhasil diperbarui.', 'success'); render(); } catch(err) { toast(err.message, 'error'); }
  });
  document.getElementById('filterStatus')?.addEventListener('change', render);
  await render();
}

async function initAll() {
  activeLink(); bindSidebar();
  if (location.pathname.endsWith('/login.html') || location.pathname.endsWith('/register.html')) return initAuthPages();
  const isAdmin = location.pathname.includes('/admin/');
  const isStudent = location.pathname.includes('/mahasiswa/');
  if (isAdmin && !(await fgRequire('admin'))) return;
  if (isStudent && !(await fgRequire('applicant'))) return;
  await Promise.all([
    initStudentDashboard(), initPendaftaranForm(), initStatusPage(), initProfilePage(), initUploadPage(),
    initBillingPage(), initKrsPage(), initAcademicPage(), initAdminDashboard(), initAdminApplications()
  ]);
}

document.addEventListener('DOMContentLoaded', initAll);
