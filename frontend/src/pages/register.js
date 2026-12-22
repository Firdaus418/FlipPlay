import { renderNavbar } from '../components/navbar.js';
import { registerAccount, syncSession } from '../services/authService.js';
import {
  applyValidationErrors,
  clearFieldErrors,
  hideBanner,
  setButtonLoading,
  showBanner,
} from '../utils/ui.js';

const form = document.getElementById('register-form');
const banner = document.getElementById('register-banner');
const submitBtn = document.getElementById('register-submit-btn');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFieldErrors(form);
  hideBanner(banner);

  const formData = new FormData(form);
  const payload = {
    name: String(formData.get('name') || '').trim(),
    email: String(formData.get('email') || '').trim(),
    password: String(formData.get('password') || ''),
    subscription_plan: String(formData.get('subscription_plan') || 'Premium Vibe'),
    role: String(formData.get('role') || 'user'),
  };

  const username = String(formData.get('username') || '').trim();
  if (username) {
    payload.username = username;
  }

  setButtonLoading(submitBtn, true, 'Mendaftarkan...');

  try {
    await registerAccount(payload);
    showBanner(
      banner,
      'Registrasi berhasil! Mengarahkan ke halaman login...',
      'success'
    );
    setTimeout(() => {
      const encodedEmail = encodeURIComponent(payload.email);
      window.location.href = `login.html?registered=1&email=${encodedEmail}`;
    }, 900);
  } catch (error) {
    if (error.status === 422) {
      applyValidationErrors(form, error.errors);
      showBanner(
        banner,
        error.message || 'Data registrasi belum valid. Periksa pesan di bawah setiap kolom.',
        'error'
      );
    } else {
      showBanner(banner, error.message || 'Registrasi gagal. Silakan coba lagi.', 'error');
    }
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

async function init() {
  renderNavbar({ activePage: 'register', user: null });
  try {
    const user = await syncSession();
    if (user) {
      renderNavbar({ activePage: 'register', user });
      showBanner(banner, `Kamu sedang login sebagai ${user.name} (${user.role}).`, 'info');
    }
  } catch {
    // Ignore sync error on register page
  }
}

init();
