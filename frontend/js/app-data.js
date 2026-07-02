// Integrasi data dashboard, pendaftaran, status, dan admin

function statusLabel(status) {
    const map = {
        draft: ['Draft', 'badge-secondary'],
        submitted: ['Menunggu Review', 'badge-warning'],
        review: ['Sedang Direview', 'badge-info'],
        accepted: ['Diterima', 'badge-success'],
        rejected: ['Ditolak', 'badge-danger'],
    };
    return map[status] || [status, 'badge-secondary'];
}

function formatDate(value) {
    if (!value) return '-';
    return new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function ensureDashboardRole() {
    if (location.pathname.includes('/admin/')) return requireAuth('admin');
    if (location.pathname.includes('/mahasiswa/')) return requireAuth('applicant');
    return null;
}

async function loadPrograms(selectId = 'program_id') {
    const select = document.getElementById(selectId);
    if (!select) return [];
    const programs = await apiFetch('/programs');
    select.innerHTML = '<option value="">Pilih Program Studi</option>' + programs.map(p => (
        `<option value="${p.id}">${p.name} (${p.degree})</option>`
    )).join('');
    const pending = localStorage.getItem('pmb_pending_program_id');
    if (pending) select.value = pending;
    return programs;
}

async function initPendaftaranPage(user) {
    const form = document.getElementById('applicationForm');
    if (!form) return;
    await loadPrograms('program_id');
    document.getElementById('full_name').value = user.full_name || '';
    document.getElementById('phone').value = localStorage.getItem('pmb_pending_phone') || '';

    try {
        const app = await apiFetch('/applications/me');
        ['program_id','nik','full_name','birth_place','birth_date','gender','address','phone','school_origin','graduation_year'].forEach(key => {
            const el = document.getElementById(key);
            if (el && app[key] !== null && app[key] !== undefined) el.value = app[key];
        });
        const submitBtn = document.getElementById('submitApplicationBtn');
        if (app.status !== 'draft' && submitBtn) submitBtn.disabled = true;
    } catch (error) {
        // belum punya pendaftaran, biarkan form kosong
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const payload = {
            program_id: Number(document.getElementById('program_id').value),
            nik: document.getElementById('nik').value,
            full_name: document.getElementById('full_name').value,
            birth_place: document.getElementById('birth_place').value,
            birth_date: document.getElementById('birth_date').value,
            gender: document.getElementById('gender').value,
            address: document.getElementById('address').value,
            phone: document.getElementById('phone').value,
            school_origin: document.getElementById('school_origin').value,
            graduation_year: Number(document.getElementById('graduation_year').value),
        };
        const btn = document.getElementById('saveApplicationBtn');
        const old = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menyimpan...';
        btn.disabled = true;
        try {
            let method = 'POST';
            let path = '/applications';
            try { await apiFetch('/applications/me'); method = 'PUT'; path = '/applications/me'; } catch {}
            await apiFetch(path, { method, body: JSON.stringify(payload) });
            localStorage.removeItem('pmb_pending_program_id');
            toast('Formulir pendaftaran berhasil disimpan.', 'success');
        } catch (error) {
            toast(error.message, 'error');
        } finally {
            btn.innerHTML = old;
            btn.disabled = false;
        }
    });

    document.getElementById('submitApplicationBtn')?.addEventListener('click', async () => {
        try {
            await apiFetch('/applications/me/submit', { method: 'POST' });
            toast('Pendaftaran berhasil dikirim ke admin.', 'success');
            setTimeout(() => location.href = 'status.html', 700);
        } catch (error) {
            toast('Lengkapi dan upload dokumen KTP, ijazah, dan foto terlebih dahulu.', 'error');
        }
    });
}

async function initRegistrasiUlang() {
    const map = {
        uploadKTP: 'identity_card',
        uploadIjazah: 'diploma',
        uploadKK: 'photo',
        uploadSehat: 'photo',
        uploadBukti: 'photo',
    };
    for (const [id, type] of Object.entries(map)) {
        const area = document.getElementById(id);
        if (!area) continue;
        area.addEventListener('click', () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.pdf,.jpg,.jpeg,.png';
            input.addEventListener('change', async () => {
                if (!input.files.length) return;
                const formData = new FormData();
                formData.append('document_type', type);
                formData.append('file', input.files[0]);
                try {
                    await apiFetch('/applications/me/documents', { method: 'POST', body: formData });
                    area.classList.add('uploaded');
                    area.querySelector('h4').textContent = input.files[0].name;
                    area.querySelector('p').textContent = 'File berhasil diunggah ke server';
                    area.querySelector('.upload-icon i').className = 'fas fa-check-circle';
                    toast('Dokumen berhasil diunggah.', 'success');
                } catch (error) {
                    toast(error.message, 'error');
                }
            });
            input.click();
        });
    }

    document.getElementById('submitRegistrasi')?.addEventListener('click', async () => {
        try {
            await apiFetch('/applications/me/submit', { method: 'POST' });
            toast('Registrasi berhasil dikirim.', 'success');
            setTimeout(() => location.href = 'status.html', 700);
        } catch (error) {
            toast(error.message, 'error');
        }
    });
}

async function initStatusPage() {
    if (!location.pathname.endsWith('/status.html')) return;
    try {
        const app = await apiFetch('/applications/me');
        const [label] = statusLabel(app.status);
        const banner = document.querySelector('.status-banner');
        if (banner) {
            banner.className = 'status-banner ' + (app.status === 'accepted' ? 'status-banner-approved' : app.status === 'rejected' ? 'status-banner-rejected' : 'status-banner-pending');
            banner.querySelector('h3').textContent = app.status === 'accepted' ? '🎉 Selamat! Anda Diterima' : app.status === 'rejected' ? 'Pendaftaran Belum Diterima' : label;
            banner.querySelector('p').textContent = `${app.full_name} - ${app.program?.name || 'Program Studi'} - Nomor: ${app.registration_number || 'Belum tersedia'}`;
        }
    } catch (error) {
        toast('Anda belum mengisi formulir pendaftaran.', 'info');
    }
}

async function initAdminApplications() {
    if (!location.pathname.includes('/admin/pendaftaran.html')) return;
    const tbody = document.querySelector('tbody');
    if (!tbody) return;
    async function render() {
        const status = document.getElementById('filterStatus')?.value;
        const query = status ? `?status=${status}` : '';
        const apps = await apiFetch(`/admin/applications${query}`);
        tbody.innerHTML = apps.map(app => {
            const [label, badge] = statusLabel(app.status);
            const docs = app.documents?.length >= 3 ? 'Lengkap' : `${app.documents?.length || 0}/3`;
            return `<tr>
                <td><input type="checkbox"></td>
                <td><div class="d-flex align-center gap-3"><div class="profile-avatar" style="width:32px;height:32px;font-size:12px;"><i class="fas fa-user"></i></div><div><strong>${app.full_name}</strong><div class="text-xs text-muted">${app.user?.email || '-'}</div></div></div></td>
                <td>${app.program?.name || '-'}</td>
                <td>${formatDate(app.created_at)}</td>
                <td><span class="badge ${app.documents?.length >= 3 ? 'badge-success' : 'badge-warning'}">${docs}</span></td>
                <td><span class="badge ${badge}">${label}</span></td>
                <td><div class="d-flex gap-2">
                    <button class="btn btn-success btn-sm" data-action="accepted" data-id="${app.id}" title="Terima"><i class="fas fa-check"></i></button>
                    <button class="btn btn-danger btn-sm" data-action="rejected" data-id="${app.id}" title="Tolak"><i class="fas fa-times"></i></button>
                </div></td>
            </tr>`;
        }).join('') || '<tr><td colspan="7" class="text-center text-muted">Belum ada data pendaftaran.</td></tr>';
    }
    await render();
    tbody.addEventListener('click', async (event) => {
        const btn = event.target.closest('button[data-action]');
        if (!btn) return;
        try {
            await apiFetch(`/admin/applications/${btn.dataset.id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status: btn.dataset.action, note: 'Diperbarui melalui dashboard admin' }),
            });
            toast('Status berhasil diperbarui.', 'success');
            await render();
        } catch (error) {
            toast(error.message, 'error');
        }
    });
    document.getElementById('filterStatus')?.addEventListener('change', render);
}

async function initAdminPrograms() {
    if (!location.pathname.includes('/admin/program-studi.html')) return;
    try {
        const programs = await apiFetch('/programs');
        const cards = document.querySelectorAll('.program-card, .prodi-card');
        programs.forEach((p, i) => {
            const card = cards[i];
            if (!card) return;
            const title = card.querySelector('h4, .prodi-name');
            const desc = card.querySelector('p');
            if (title) title.textContent = p.name;
            if (desc) desc.textContent = `${p.faculty} • ${p.degree} • Kuota ${p.quota}`;
        });
    } catch (error) {}
}

document.addEventListener('DOMContentLoaded', async () => {
    const user = await ensureDashboardRole();
    if (!user) return;
    await initPendaftaranPage(user);
    await initRegistrasiUlang();
    await initStatusPage();
    await initAdminApplications();
    await initAdminPrograms();
});
