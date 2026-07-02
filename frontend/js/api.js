// API helper untuk frontend Portal Pendaftaran Mahasiswa
const PMB_API_BASE = '/api';

function getToken() {
    return localStorage.getItem('pmb_token');
}

function setToken(token) {
    localStorage.setItem('pmb_token', token);
}

function clearSession() {
    localStorage.removeItem('pmb_token');
    localStorage.removeItem('pmb_user');
}

function getCurrentUserCache() {
    try { return JSON.parse(localStorage.getItem('pmb_user') || 'null'); }
    catch { return null; }
}

function saveUser(user) {
    localStorage.setItem('pmb_user', JSON.stringify(user));
}

async function apiFetch(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    const isFormData = options.body instanceof FormData;
    if (!isFormData && options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`${PMB_API_BASE}${path}`, { ...options, headers });
    let data = null;
    const text = await response.text();
    if (text) {
        try { data = JSON.parse(text); } catch { data = text; }
    }
    if (!response.ok) {
        const message = data?.detail || data?.message || 'Terjadi kesalahan pada server';
        throw new Error(typeof message === 'string' ? message : JSON.stringify(message));
    }
    return data;
}

async function loadCurrentUser() {
    const user = await apiFetch('/me');
    saveUser(user);
    return user;
}

function toast(message, type = 'info') {
    let el = document.getElementById('pmbToast');
    if (!el) {
        el = document.createElement('div');
        el.id = 'pmbToast';
        el.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:9999;max-width:360px;padding:14px 18px;border-radius:14px;box-shadow:0 20px 45px rgba(15,23,42,.18);font:500 14px Inter,system-ui;background:#0f172a;color:#fff;opacity:0;transform:translateY(12px);transition:.25s ease;';
        document.body.appendChild(el);
    }
    const bg = type === 'success' ? '#16a34a' : type === 'error' ? '#dc2626' : '#2563eb';
    el.style.background = bg;
    el.textContent = message;
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(12px)'; }, 3200);
}

async function requireAuth(role) {
    try {
        const user = getCurrentUserCache() || await loadCurrentUser();
        if (role && user.role !== role) {
            window.location.href = user.role === 'admin' ? '../admin/dashboard.html' : '../mahasiswa/dashboard.html';
            return null;
        }
        document.querySelectorAll('.profile-name').forEach(el => el.textContent = user.full_name || 'Pengguna');
        document.querySelectorAll('.profile-role').forEach(el => el.textContent = user.email || user.role);
        return user;
    } catch (error) {
        clearSession();
        const prefix = location.pathname.includes('/admin/') || location.pathname.includes('/mahasiswa/') ? '../' : '';
        window.location.href = `${prefix}login.html`;
        return null;
    }
}

function bindLogout() {
    document.querySelectorAll('.logout-link').forEach(link => {
        link.addEventListener('click', (event) => {
            event.preventDefault();
            clearSession();
            const prefix = location.pathname.includes('/admin/') || location.pathname.includes('/mahasiswa/') ? '../' : '';
            window.location.href = `${prefix}login.html`;
        });
    });
}

document.addEventListener('DOMContentLoaded', bindLogout);
