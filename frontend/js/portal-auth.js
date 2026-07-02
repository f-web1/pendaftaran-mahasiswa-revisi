const API_BASE = "/api";

const fallbackPrograms = [
  { id: 1, name: "Teknik Informatika" },
  { id: 2, name: "Sistem Informasi" },
  { id: 3, name: "Manajemen Informatika" }
];

function showToast(message, type = "info") {
  let toast = document.querySelector(".portal-toast");

  if (!toast) {
    toast = document.createElement("div");
    toast.className = "portal-toast";
    document.body.appendChild(toast);
  }

  toast.className = `portal-toast ${type}`;
  toast.textContent = message;

  requestAnimationFrame(() => toast.classList.add("show"));

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3200);
}

async function apiRequest(path, options = {}) {
  const headers = options.headers || {};

  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const token = localStorage.getItem("pmb_token");

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers
    });
  } catch (error) {
    throw new Error("Koneksi ke backend gagal. Pastikan server lokal berjalan.");
  }

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message = data?.detail || data?.message || "Terjadi kesalahan pada server";
    throw new Error(message);
  }

  return data;
}

function saveSession(token, user) {
  localStorage.setItem("pmb_token", token);
  localStorage.setItem("pmb_user", JSON.stringify(user));
}

function setupTabs() {
  const tabs = document.querySelectorAll(".auth-tab");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((item) => item.classList.remove("active"));
      tab.classList.add("active");
    });
  });
}

function setupPasswordToggle() {
  const buttons = document.querySelectorAll(".toggle-password");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.dataset.target;
      const input = document.getElementById(targetId);
      const icon = button.querySelector("i");

      if (!input) return;

      const isPassword = input.type === "password";
      input.type = isPassword ? "text" : "password";

      icon.classList.toggle("fa-eye", isPassword);
      icon.classList.toggle("fa-eye-slash", !isPassword);
    });
  });
}

async function loadPrograms() {
  const select = document.getElementById("programStudi");

  if (!select) return;

  try {
    const programs = await apiRequest("/programs");
    renderProgramOptions(select, programs);
  } catch (error) {
    renderProgramOptions(select, fallbackPrograms);
    showToast("Backend belum aktif, program studi ditampilkan dari data sementara.", "error");
  }
}

function renderProgramOptions(select, programs) {
  select.innerHTML = `<option value="">Pilih Program Studi</option>`;

  programs.forEach((program) => {
    const option = document.createElement("option");
    option.value = program.id;
    option.textContent = program.name;
    select.appendChild(option);
  });
}

function setupLogin() {
  const form = document.getElementById("loginForm");

  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = document.getElementById("loginBtn");
    const activeTab = document.querySelector(".auth-tab.active");
    const selectedRole = activeTab?.dataset.role || "applicant";

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    button.disabled = true;
    button.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Memproses...`;

    try {
      const tokenData = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });

      localStorage.setItem("pmb_token", tokenData.access_token);

      const user = await apiRequest("/me");

      saveSession(tokenData.access_token, user);

      if (selectedRole === "admin" && user.role !== "admin") {
        showToast("Akun ini bukan akun admin.", "error");
        return;
      }

      if (user.role === "admin") {
        window.location.href = "admin/dashboard.html";
      } else {
        window.location.href = "mahasiswa/dashboard.html";
      }
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      button.disabled = false;
      button.innerHTML = `Masuk <i class="fa-solid fa-arrow-right"></i>`;
    }
  });
}

function setupRegister() {
  const form = document.getElementById("registerForm");

  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const button = document.getElementById("registerBtn");

    const namaDepan = document.getElementById("namaDepan").value.trim();
    const namaBelakang = document.getElementById("namaBelakang").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const phone = document.getElementById("noTelepon").value.trim();
    const programId = document.getElementById("programStudi").value;
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!programId) {
      showToast("Pilih program studi terlebih dahulu.", "error");
      return;
    }

    if (password !== confirmPassword) {
      showToast("Password dan konfirmasi password tidak sama.", "error");
      return;
    }

    button.disabled = true;
    button.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Mendaftar...`;

    try {
      await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          full_name: `${namaDepan} ${namaBelakang}`,
          email,
          password,
          program_id: programId,
          phone: phone
        })
      });

      localStorage.setItem("pmb_pending_phone", phone);
      localStorage.setItem("pmb_pending_program_id", programId);

      showToast("Akun berhasil dibuat. Silakan login.", "success");

      setTimeout(() => {
        window.location.href = "login.html";
      }, 1200);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      button.disabled = false;
      button.innerHTML = "Buat Akun Mahasiswa";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  setupTabs();
  setupPasswordToggle();
  setupLogin();
  setupRegister();
  loadPrograms();
});