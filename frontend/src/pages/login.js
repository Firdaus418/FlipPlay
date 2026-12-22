import { renderNavbar } from '../components/navbar.js';
import { fetchProfile, loginAccount, syncSession } from '../services/authService.js';
import {
  applyValidationErrors,
  clearFieldErrors,
  hideBanner,
  setButtonLoading,
  showBanner,
} from '../utils/ui.js';

const form = document.getElementById('login-form');
const emailInput = document.getElementById('email');
const banner = document.getElementById('login-banner');
const submitBtn = document.getElementById('login-submit-btn');
const checkProtectedBtn = document.getElementById('check-protected-btn');
const protectedResult = document.getElementById('protected-result');

function applyQueryNotices() {
  const params = new URLSearchParams(window.location.search);
  const prefillEmail = params.get('email');
  if (prefillEmail) {
    emailInput.value = prefillEmail;
  }

  if (params.get('registered') === '1') {
    showBanner(banner, 'Registrasi berhasil! Silakan masuk dengan akun barumu.', 'success');
  } else if (params.get('logged_out') === '1') {
    showBanner(
      banner,
      'Kamu telah logout. Token JWT telah dinonaktifkan di server dan dihapus dari browser.',
      'info'
    );
  } else if (params.get('reason') === 'session_expired') {
    showBanner(banner, 'Sesi login telah berakhir. Silakan login kembali.', 'warning');
  } else if (params.get('reason') === 'auth_required') {
    showBanner(banner, 'Halaman tersebut membutuhkan autentikasi. Silakan login terlebih dahulu.', 'warning');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFieldErrors(form);
  hideBanner(banner);

  const formData = new FormData(form);
  const email = String(formData.get('email') || '').trim();
  const password = String(formData.get('password') || '');

  setButtonLoading(submitBtn, true, 'Memverifikasi...');

  try {
    const result = await loginAccount({ email, password });
    const role = result?.user?.role || 'user';
    showBanner(
      banner,
      `Login berhasil sebagai ${result?.user?.name || email} (${role}). Mengarahkan ke halaman utama...`,
      'success'
    );
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 600);
  } catch (error) {
    if (error.status === 422) {
      applyValidationErrors(form, error.errors);
      showBanner(
        banner,
        error.message || 'Validasi gagal. Periksa format email dan password.',
        'error'
      );
    } else if (error.status === 401) {
      showBanner(banner, error.message || 'Email atau password salah.', 'error');
    } else {
      showBanner(banner, error.message || 'Login gagal. Silakan coba lagi.', 'error');
    }
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

checkProtectedBtn.addEventListener('click', async () => {
  setButtonLoading(checkProtectedBtn, true, 'Menguji...');
  hideBanner(protectedResult);

  try {
    const user = await fetchProfile();
    showBanner(
      protectedResult,
      `HTTP 200 OK — Token valid untuk ${user?.name || ''} (${user?.email || ''}, role: ${user?.role || ''}).`,
      'success'
    );
  } catch (error) {
    const statusLabel = error.status ? `HTTP ${error.status}` : 'Network Error';
    showBanner(
      protectedResult,
      `${statusLabel} — Request ditolak: ${error.message}`,
      'error'
    );
  } finally {
    setButtonLoading(checkProtectedBtn, false);
  }
});

async function init() {
  renderNavbar({ activePage: 'login', user: null });
  applyQueryNotices();

  try {
    const user = await syncSession();
    if (user) {
      renderNavbar({ activePage: 'login', user });
    }
  } catch {
    // Ignore sync error on login page
  }
}

init();
