import { renderNavbar } from '../components/navbar.js';
import { fetchProfile, syncSession } from '../services/authService.js';
import { getUserCollection, removeFromCollection } from '../services/collectionService.js';
import { escapeHtml } from '../utils/sanitize.js';
import {
  attachImageFallback,
  buildNoCoverMarkup,
  getApiCoverUrl,
  hideBanner,
  setButtonLoading,
  showBanner,
  showToast,
} from '../utils/ui.js';

const loadingState = document.getElementById('collection-loading');
const unauthPanel = document.getElementById('collection-unauth');
const unauthMessage = document.getElementById('collection-unauth-message');
const workspace = document.getElementById('collection-workspace');
const subtitle = document.getElementById('collection-subtitle');
const banner = document.getElementById('collection-banner');
const errorPanel = document.getElementById('collection-error');
const errorMessage = document.getElementById('collection-error-message');
const emptyPanel = document.getElementById('collection-empty');
const grid = document.getElementById('collection-grid');
const refreshBtn = document.getElementById('collection-refresh-btn');
const retryBtn = document.getElementById('collection-retry-btn');

let currentUser = null;

function showUnauth(message) {
  loadingState.classList.add('hidden');
  workspace.classList.add('hidden');
  unauthMessage.textContent = message;
  unauthPanel.classList.remove('hidden');
}

function buildCollectionCard(media) {
  const coverUrl = getApiCoverUrl(media);
  const title = escapeHtml(media.title);
  const rating = Number.isFinite(Number(media.rating)) ? Number(media.rating).toFixed(1) : '0.0';

  const card = document.createElement('article');
  card.className = 'bg-gray-950 border border-gray-800 rounded-2xl overflow-hidden shadow-lg flex flex-col justify-between';

  card.innerHTML = `
    <div class="relative h-56 bg-gray-900 overflow-hidden">
      ${
        coverUrl
          ? `<img src="${escapeHtml(coverUrl)}" alt="${title}" class="w-full h-full object-cover" loading="lazy" />`
          : buildNoCoverMarkup('Belum ada cover')
      }
      <span class="absolute top-3 right-3 bg-indigo-600/95 text-white text-xs font-bold px-2.5 py-1 rounded-full">
        &#9733; ${escapeHtml(rating)}
      </span>
      <span class="absolute bottom-3 left-3 bg-gray-900/85 text-gray-200 text-[10px] font-semibold px-2 py-0.5 rounded border border-gray-700">
        ${escapeHtml(media.media_type_label || media.media_type)}
      </span>
    </div>

    <div class="p-4 flex flex-col justify-between flex-grow gap-3">
      <div>
        <p class="text-[11px] font-semibold text-indigo-300 uppercase tracking-wider">${escapeHtml(media.category)}</p>
        <h3 class="text-base font-bold text-white mt-0.5 line-clamp-1" title="${title}">${title}</h3>
        <p class="text-xs text-gray-400 mt-1">${escapeHtml(media.genre)} &bull; ${escapeHtml(media.release_year)}</p>
      </div>

      <button
        type="button"
        data-remove-id="${escapeHtml(media.id)}"
        class="w-full bg-red-500/10 hover:bg-red-600/25 border border-red-500/30 text-red-300 text-xs font-semibold py-2 px-3 rounded-xl transition-colors"
      >
        Hapus dari Koleksi
      </button>
    </div>
  `;

  const img = card.querySelector('img');
  if (img) {
    attachImageFallback(img, 'Cover tidak dapat dimuat');
  }

  return card;
}

async function loadCollection() {
  if (!currentUser) return;

  hideBanner(banner);
  errorPanel.classList.add('hidden');
  emptyPanel.classList.add('hidden');
  grid.classList.add('hidden');
  loadingState.classList.remove('hidden');

  try {
    const userData = await getUserCollection(currentUser.id);
    const items = userData?.collection || [];

    loadingState.classList.add('hidden');
    workspace.classList.remove('hidden');
    subtitle.textContent = `${items.length} media tersimpan pada akun ${currentUser.name} (${currentUser.subscription_plan || 'FlipPlay'}).`;

    if (items.length === 0) {
      grid.innerHTML = '';
      emptyPanel.classList.remove('hidden');
      return;
    }

    grid.innerHTML = '';
    items.forEach((media) => grid.appendChild(buildCollectionCard(media)));
    grid.classList.remove('hidden');
  } catch (error) {
    loadingState.classList.add('hidden');
    if (error.status === 401) {
      showUnauth(error.message || 'Sesi tidak valid. Silakan login kembali.');
      return;
    }
    workspace.classList.remove('hidden');
    errorMessage.textContent = error.message || 'Gagal memuat koleksi.';
    errorPanel.classList.remove('hidden');
  }
}

grid.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-remove-id]');
  if (!btn || !currentUser) return;

  const mediaId = btn.dataset.removeId;
  setButtonLoading(btn, true, 'Menghapus...');
  hideBanner(banner);

  try {
    const result = await removeFromCollection(currentUser.id, mediaId);
    showToast(result?.message || 'Media dihapus dari koleksi.', 'success');
    await loadCollection();
  } catch (error) {
    if (error.status === 401) {
      showUnauth(error.message || 'Sesi berakhir. Silakan login kembali.');
      return;
    }
    showBanner(banner, error.message || 'Gagal menghapus media dari koleksi.', 'error');
  } finally {
    setButtonLoading(btn, false);
  }
});

refreshBtn.addEventListener('click', loadCollection);
retryBtn.addEventListener('click', loadCollection);

async function init() {
  renderNavbar({ activePage: 'collection', user: null });

  try {
    currentUser = await syncSession();
  } catch (error) {
    showUnauth(error.message || 'Gagal memverifikasi sesi.');
    return;
  }

  renderNavbar({ activePage: 'collection', user: currentUser });

  if (!currentUser) {
    // Trigger protected call so HTTP 401 appears in DevTools Network.
    try {
      await fetchProfile();
    } catch {
      // Expected 401
    }

    showUnauth('Kamu belum login atau sesi telah berakhir setelah logout. Silakan login untuk melihat koleksi pribadimu.');
    return;
  }

  await loadCollection();
}

init();
