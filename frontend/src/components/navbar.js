import { logoutAccount } from '../services/authService.js';
import { escapeHtml } from '../utils/sanitize.js';
import { setButtonLoading } from '../utils/ui.js';

function linkClass(isActive, accent = 'indigo') {
  if (isActive) {
    return accent === 'pink'
      ? 'px-3.5 py-2 rounded-lg text-sm font-semibold bg-pink-500/20 text-pink-300 border border-pink-500/40'
      : 'px-3.5 py-2 rounded-lg text-sm font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/40';
  }
  return accent === 'pink'
    ? 'px-3.5 py-2 rounded-lg text-sm font-medium text-pink-300 hover:bg-pink-500/15 hover:text-pink-200 transition-colors'
    : 'px-3.5 py-2 rounded-lg text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white transition-colors';
}

function mobileLinkClass(isActive, accent = 'indigo') {
  if (isActive) {
    return accent === 'pink'
      ? 'block px-4 py-2.5 rounded-xl text-sm font-semibold bg-pink-500/20 text-pink-300'
      : 'block px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-500/20 text-indigo-300';
  }
  return accent === 'pink'
    ? 'block px-4 py-2.5 rounded-xl text-sm font-medium text-pink-300 hover:bg-pink-500/15 transition-colors'
    : 'block px-4 py-2.5 rounded-xl text-sm font-medium text-gray-300 hover:bg-gray-800 hover:text-white transition-colors';
}

/**
 * Render role-aware FlipPlay navigation bar.
 * Creator Studio link is ONLY rendered when user.role === 'creator'.
 */
export function renderNavbar({ activePage = 'home', user = null } = {}) {
  const mount = document.getElementById('navbar-mount');
  if (!mount) return;

  const isAuthenticated = Boolean(user);
  const isCreator = user?.role === 'creator';
  const safeName = escapeHtml(user?.name || user?.username || 'Pengguna');
  const safeRole = escapeHtml((user?.role || '').toUpperCase());
  const roleBadgeClass = isCreator
    ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
    : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';

  mount.innerHTML = `
    <header class="sticky top-0 z-50 bg-gray-900/90 backdrop-blur-md border-b border-gray-800">
      <nav class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 relative">
        <div class="flex items-center gap-6">
          <a href="index.html" class="text-2xl font-bold tracking-wider text-indigo-500 shrink-0">
            Flip<span class="text-white">Play</span><span class="text-pink-500">!</span>
          </a>

          <div class="hidden md:flex items-center gap-2">
            <a href="index.html" class="${linkClass(activePage === 'home')}">Katalog</a>
            <a href="vibe-grid.html" class="${linkClass(activePage === 'vibe-grid')}">Vibe Grid (Kitsu)</a>
            ${
              isAuthenticated
                ? `<a href="collection.html" class="${linkClass(activePage === 'collection')}">Koleksi Saya</a>
                   <a href="quiz.html" class="${linkClass(activePage === 'quiz')}">Quiz</a>`
                : ''
            }
            ${
              isCreator
                ? `<a href="creator-studio.html" class="${linkClass(activePage === 'creator', 'pink')}">Creator Studio</a>`
                : ''
            }
          </div>
        </div>

        <div class="hidden md:flex items-center gap-3">
          ${
            isAuthenticated
              ? `
                <div class="flex items-center gap-2.5 bg-gray-950/70 border border-gray-800 rounded-xl px-3 py-1.5">
                  <span class="text-sm text-gray-200 font-medium max-w-[160px] truncate" title="${safeName}">${safeName}</span>
                  <span class="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full border ${roleBadgeClass}">${safeRole}</span>
                </div>
                <button
                  type="button"
                  data-logout-btn
                  class="bg-gray-800 hover:bg-red-600/20 hover:text-red-300 hover:border-red-500/40 text-gray-200 text-sm font-semibold px-4 py-2 rounded-lg border border-gray-700 transition-colors"
                >
                  Logout
                </button>
              `
              : `
                <a href="login.html" class="${linkClass(activePage === 'login')}">Masuk</a>
                <a href="register.html" class="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-all shadow-lg shadow-indigo-500/20">
                  Daftar
                </a>
              `
          }
        </div>

        <button
          type="button"
          id="nav-mobile-btn"
          aria-label="Toggle Menu"
          class="md:hidden bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white p-2 rounded-lg border border-gray-700 transition-colors"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"></path>
          </svg>
        </button>

        <div
          id="nav-mobile-menu"
          class="hidden md:hidden absolute top-16 right-4 left-4 bg-gray-950/95 border border-gray-800 rounded-2xl shadow-2xl p-3 space-y-1 backdrop-blur-md z-50"
        >
          <a href="index.html" class="${mobileLinkClass(activePage === 'home')}">Katalog</a>
          <a href="vibe-grid.html" class="${mobileLinkClass(activePage === 'vibe-grid')}">Vibe Grid (Kitsu)</a>
          ${
            isAuthenticated
              ? `<a href="collection.html" class="${mobileLinkClass(activePage === 'collection')}">Koleksi Saya</a>
                 <a href="quiz.html" class="${mobileLinkClass(activePage === 'quiz')}">Quiz</a>`
              : ''
          }
          ${
            isCreator
              ? `<a href="creator-studio.html" class="${mobileLinkClass(activePage === 'creator', 'pink')}">Creator Studio</a>`
              : ''
          }
          <div class="pt-2 mt-2 border-t border-gray-800 space-y-2">
            ${
              isAuthenticated
                ? `
                  <div class="px-4 py-2 flex items-center justify-between gap-2">
                    <span class="text-sm text-gray-200 font-medium truncate">${safeName}</span>
                    <span class="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full border ${roleBadgeClass}">${safeRole}</span>
                  </div>
                  <button
                    type="button"
                    data-logout-btn
                    class="w-full text-center bg-gray-800 hover:bg-red-600/20 hover:text-red-300 text-gray-200 text-sm font-semibold px-4 py-2.5 rounded-xl border border-gray-700 transition-colors"
                  >
                    Logout
                  </button>
                `
                : `
                  <a href="login.html" class="${mobileLinkClass(activePage === 'login')}">Masuk</a>
                  <a href="register.html" class="block text-center bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors">
                    Daftar
                  </a>
                `
            }
          </div>
        </div>
      </nav>
    </header>
  `;

  const mobileBtn = document.getElementById('nav-mobile-btn');
  const mobileMenu = document.getElementById('nav-mobile-menu');

  if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      mobileMenu.classList.toggle('hidden');
    });

    document.addEventListener('click', (event) => {
      if (!mobileMenu.contains(event.target) && !mobileBtn.contains(event.target)) {
        mobileMenu.classList.add('hidden');
      }
    });
  }

  mount.querySelectorAll('[data-logout-btn]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      setButtonLoading(btn, true, 'Keluar...');
      await logoutAccount();
      window.location.href = 'login.html?logged_out=1';
    });
  });
}
