// Auth page JavaScript + integrasi FastAPI

document.addEventListener('DOMContentLoaded', () => {
    const tabMahasiswa = document.getElementById('tabMahasiswa');
    const tabAdmin = document.getElementById('tabAdmin');
    const authTabs = document.querySelectorAll('.auth-tab');

    authTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            authTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
        });
    });

    function togglePassword(inputId, iconId) {
        const input = document.getElementById(inputId);
        const icon = document.getElementById(iconId);
        if (!input || !icon) return;
        icon.addEventListener('click', () => {
            input.type = input.type === 'password' ? 'text' : 'password';
            icon.classList.toggle('fa-eye');
            icon.classList.toggle('fa-eye-slash');
        });
    }
    togglePassword('password', 'togglePassword');
    togglePassword('regPassword', 'toggleRegPassword');

    const regPassword = document.getElementById('regPassword');
    const strengthFill = document.getElementById('strengthFill');
    const strengthText = document.getElementById('strengthText');
    if (regPassword && strengthFill && strengthText) {
        regPassword.addEventListener('input', () => {
            const val = regPassword.value;
            let score = 0;
            if (val.length >= 8) score++;
            if (/[A-Z]/.test(val)) score++;
            if (/[a-z]/.test(val)) score++;
            if (/[0-9]/.test(val)) score++;
            if (/[^A-Za-z0-9]/.test(val)) score++;
            const labels = ['Ketik password...', 'Sangat Lemah', 'Lemah', 'Cukup', 'Kuat', 'Sangat Kuat'];
            const colors = ['transparent', '#ef4444', '#f97316', '#f59e0b', '#22c55e', '#16a34a'];
            strengthFill.style.width = `${(score / 5) * 100}%`;
            strengthFill.style.background = colors[score];
            strengthText.textContent = val.length ? labels[score] : labels[0];
            strengthText.style.color = val.length ? colors[score] : 'var(--gray-400)';
        });
    }

    async function loadProgramsToRegister() {
        const select = document.getElementById('programStudi');
        if (!select) return;
        try {
            const programs = await apiFetch('/programs');
            select.innerHTML = '<option value="">Pilih program studi</option>' + programs.map(program => (
                `<option value="${program.id}">${program.name}</option>`
            )).join('');
        } catch (error) {
            console.warn(error.message);
        }
    }
    loadProgramsToRegister();

    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const activeTab = document.querySelector('.auth-tab.active');
            const expectedRole = activeTab?.dataset.role === 'admin' ? 'admin' : 'applicant';
            const btn = document.getElementById('loginBtn');
            const oldText = btn.innerHTML;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Memproses...';
            btn.disabled = true;
            try {
                const token = await apiFetch('/auth/login', {
                    method: 'POST',
                    body: JSON.stringify({
                        email: document.getElementById('email').value,
                        password: document.getElementById('password').value,
                    }),
                });
                setToken(token.access_token);
                const user = await loadCurrentUser();
                if (user.role !== expectedRole) {
                    toast(`Akun ini terdaftar sebagai ${user.role === 'admin' ? 'Admin' : 'Mahasiswa'}.`, 'info');
                }
                window.location.href = user.role === 'admin' ? 'admin/dashboard.html' : 'mahasiswa/dashboard.html';
            } catch (error) {
                toast(error.message, 'error');
            } finally {
                btn.innerHTML = oldText;
                btn.disabled = false;
            }
        });
    }

    const registerForm = document.getElementById('registerForm');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const password = document.getElementById('regPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            if (password !== confirmPassword) {
                toast('Password tidak cocok!', 'error');
                return;
            }
            const btn = document.getElementById('registerBtn');
            const oldText = btn.innerHTML;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Mendaftar...';
            btn.disabled = true;
            const fullName = `${document.getElementById('namaDepan').value} ${document.getElementById('namaBelakang').value}`.trim();
            try {
                await apiFetch('/auth/register', {
                    method: 'POST',
                    body: JSON.stringify({
                        email: document.getElementById('regEmail').value,
                        password,
                        full_name: fullName,
                    }),
                });
                localStorage.setItem('pmb_pending_program_id', document.getElementById('programStudi').value || '');
                localStorage.setItem('pmb_pending_phone', document.getElementById('noTelepon').value || '');
                toast('Akun berhasil dibuat. Silakan login untuk melengkapi formulir.', 'success');
                setTimeout(() => { window.location.href = 'login.html'; }, 900);
            } catch (error) {
                toast(error.message, 'error');
            } finally {
                btn.innerHTML = oldText;
                btn.disabled = false;
            }
        });
    }
});
