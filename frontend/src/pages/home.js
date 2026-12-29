import { renderNavbar } from '../components/navbar.js';
import { fetchProfile, syncSession } from '../services/authService.js';
import { addToCollection } from '../services/collectionService.js';
import { getMediaDetail, getPublicMedia } from '../services/mediaService.js';
import { escapeHtml, safeUrl } from '../utils/sanitize.js';
import {
  attachImageFallback,
  buildNoCoverMarkup,
  getApiCoverUrl,
  hideBanner,
  setButtonLoading,
  showBanner,
  showToast,
} from '../utils/ui.js';

const sessionStrip = document.getElementById('session-strip');
const catalogCount = document.getElementById('catalog-count');
const catalogBanner = document.getElementById('catalog-banner');
const searchInput = document.getElementById('search-input');
const filterType = document.getElementById('filter-type');
const filterAvailable = document.getElementById('filter-available');
const refreshBtn = document.getElementById('refresh-btn');
const retryBtn = document.getElementById('retry-btn');

const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const emptyState = document.getElementById('empty-state');
const mediaGrid = document.getElementById('media-grid');

const detailModal = document.getElementById('detail-modal');
const modalBody = document.getElementById('modal-body');
const closeModalBtn = document.getElementById('close-modal-btn');

let currentUser = null;
let searchDebounceTimer = null;

function renderSessionStrip(user) {
  if (!sessionStrip) return;

  if (!user) {
    sessionStrip.innerHTML = `
      <div class="inline-flex flex-wrap items-center justify-center gap-3 bg-gray-950/75 border border-gray-800 rounded-2xl px-5 py-3 text-sm text-gray-300">
        <span>Login untuk menyimpan konten ke koleksi pribadimu.</span>
        <a href="login.html" class="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors">Masuk</a>
        <a href="register.html" class="bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors">Daftar Akun</a>
      </div>
    `;
    return;
  }

  const safeName = escapeHtml(user.name || user.username);
  const safeRole = escapeHtml((user.role || '').toUpperCase());
  const isCreator = user.role === 'creator';

  // Creator Studio CTA is strictly hidden from regular users.
  sessionStrip.innerHTML = `
    <div class="inline-flex flex-wrap items-center justify-center gap-3 bg-gray-950/80 border border-gray-800 rounded-2xl px-5 py-3 text-sm text-gray-200">
      <span>Halo, <strong>${safeName}</strong></span>
      <span class="text-[10px] font-bold tracking-wider px-2.5 py-0.5 rounded-full border ${
        isCreator
          ? 'bg-pink-500/20 text-pink-300 border-pink-500/40'
          : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
      }">${safeRole}</span>
      <a href="collection.html" class="bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors">
        Koleksi Saya
      </a>
      ${
        isCreator
          ? `<a href="creator-studio.html" class="bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors shadow-lg shadow-pink-500/20">
              Buka Creator Studio
            </a>`
          : ''
      }
    </div>
  `;
}

function showCatalogState(state) {
  loadingState.classList.toggle('hidden', state !== 'loading');
  errorState.classList.toggle('hidden', state !== 'error');
  emptyState.classList.toggle('hidden', state !== 'empty');
  mediaGrid.classList.toggle('hidden', state !== 'ready');
}

function buildMediaCard(media) {
  const coverUrl = getApiCoverUrl(media);
  const title = escapeHtml(media.title);
  const category = escapeHtml(media.category);
  const genre = escapeHtml(media.genre);
  const typeLabel = escapeHtml(media.media_type_label || media.media_type);
  const year = escapeHtml(media.release_year);
  const rating = Number.isFinite(Number(media.rating)) ? Number(media.rating).toFixed(1) : '0.0';
  const creatorName = escapeHtml(media.creator?.name || '-');
  const available = Boolean(media.available);

  const card = document.createElement('article');
  card.className =
    'bg-gray-950 border border-gray-800 rounded-2xl overflow-hidden shadow-lg hover:border-indigo-500/50 transition-all flex flex-col justify-between group';

  card.innerHTML = `
    <div class="relative bg-gray-900 overflow-hidden h-64">
      ${
        coverUrl
          ? `<img
              src="${escapeHtml(coverUrl)}"
              alt="${title}"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />`
          : buildNoCoverMarkup('Belum ada cover')
      }
      <div class="absolute inset-0 bg-gradient-to-t from-gray-950 via-transparent to-transparent opacity-80 pointer-events-none"></div>
      <span class="absolute top-3 right-3 bg-indigo-600/95 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow">
        &#9733; ${escapeHtml(rating)}
      </span>
      <span class="absolute top-3 left-3 text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full border ${
        available
          ? 'bg-emerald-950/90 text-emerald-300 border-emerald-500/40'
          : 'bg-gray-900/90 text-gray-400 border-gray-700'
      }">
        ${available ? 'Tersedia' : 'Nonaktif'}
      </span>
      <span class="absolute bottom-3 left-3 bg-gray-900/85 text-gray-200 text-[10px] font-semibold px-2 py-0.5 rounded border border-gray-700">
        ${typeLabel}
      </span>
    </div>

    <div class="p-5 flex-grow flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 text-[11px] text-indigo-300 font-semibold uppercase tracking-wider mb-1">
          <span class="truncate">${category}</span>
          <span class="text-gray-500 shrink-0">${year}</span>
        </div>
        <h3 class="text-base font-bold text-white line-clamp-1 group-hover:text-indigo-300 transition-colors" title="${title}">
          ${title}
        </h3>
        <p class="text-xs text-gray-400 mt-1 line-clamp-1">${genre}</p>
        <p class="text-[11px] text-gray-500 mt-2 truncate">Oleh: ${creatorName}</p>
      </div>

      <div class="mt-4 pt-3 border-t border-gray-800 flex items-center gap-2">
        <button
          type="button"
          data-action="detail"
          data-id="${escapeHtml(media.id)}"
          class="flex-1 bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-200 text-xs font-semibold py-2 px-3 rounded-xl transition-colors"
        >
          Detail
        </button>
        <button
          type="button"
          data-action="collect"
          data-id="${escapeHtml(media.id)}"
          class="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold py-2 px-3 rounded-xl transition-colors"
        >
          + Koleksi
        </button>
      </div>
    </div>
  `;

  const img = card.querySelector('img');
  if (img) {
    attachImageFallback(img, 'Cover tidak dapat dimuat');
  }

  return card;
}

async function loadCatalog() {
  showCatalogState('loading');
  catalogCount.textContent = 'Memuat...';
  hideBanner(catalogBanner);

  try {
    const mediaList = await getPublicMedia({
      search: searchInput.value,
      media_type: filterType.value,
      available: filterAvailable.value,
    });

    catalogCount.textContent = `${mediaList.length} Judul`;

    if (mediaList.length === 0) {
      mediaGrid.innerHTML = '';
      showCatalogState('empty');
      return;
    }

    mediaGrid.innerHTML = '';
    mediaList.forEach((media) => {
      mediaGrid.appendChild(buildMediaCard(media));
    });
    showCatalogState('ready');
  } catch (error) {
    catalogCount.textContent = 'Gagal memuat';
    errorMessage.textContent = error.message || 'Gagal memuat katalog dari server API.';
    showCatalogState('error');
  }
}

async function handleAddToCollection(mediaId, button) {
  setButtonLoading(button, true, 'Menyimpan...');
  hideBanner(catalogBanner);

  try {
    if (!currentUser) {
      // Trigger a real protected request so post-logout / guest rejection (401) is visible in Network & UI.
      await fetchProfile();
    }

    const result = await addToCollection(currentUser.id, mediaId);
    showToast(result?.message || 'Media berhasil ditambahkan ke koleksi.', 'success');
  } catch (error) {
    if (error.status === 401) {
      currentUser = null;
      renderNavbar({ activePage: 'home', user: null });
      renderSessionStrip(null);
      showBanner(
        catalogBanner,
        'Akses ditolak (HTTP 401): Anda belum login atau sesi telah berakhir setelah logout. Silakan login kembali.',
        'error'
      );
      showToast('Akses ditolak (401). Silakan login terlebih dahulu.', 'error');
      return;
    }

    showToast(error.message || 'Gagal menambahkan ke koleksi.', error.status === 409 ? 'warning' : 'error');
  } finally {
    setButtonLoading(button, false);
  }
}

async function openDetailModal(mediaId) {
  detailModal.classList.remove('hidden');
  modalBody.innerHTML = `
    <div class="flex flex-col items-center justify-center py-12">
      <div class="w-9 h-9 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3"></div>
      <p class="text-sm text-indigo-300">Memuat detail konten...</p>
    </div>
  `;

  try {
    const media = await getMediaDetail(mediaId);
    if (!media) {
      throw new Error('Data media tidak ditemukan.');
    }

    const coverUrl = getApiCoverUrl(media);
    const details = media.details || {};
    const specsHtml =
      media.media_type === 'video'
        ? `
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-3">
            <span class="block text-[11px] text-gray-500 uppercase">Studio</span>
            <span class="text-sm font-semibold text-white">${escapeHtml(details.studio || '-')}</span>
          </div>
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-3">
            <span class="block text-[11px] text-gray-500 uppercase">Total Episode</span>
            <span class="text-sm font-semibold text-white">${escapeHtml(details.total_episodes ?? '-')}</span>
          </div>
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-3">
            <span class="block text-[11px] text-gray-500 uppercase">Durasi / Ep</span>
            <span class="text-sm font-semibold text-white">${details.duration_per_episode ? `${escapeHtml(details.duration_per_episode)} menit` : '-'}</span>
          </div>
        `
        : `
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-3">
            <span class="block text-[11px] text-gray-500 uppercase">Author</span>
            <span class="text-sm font-semibold text-white">${escapeHtml(details.author || '-')}</span>
          </div>
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-3">
            <span class="block text-[11px] text-gray-500 uppercase">Total Chapter</span>
            <span class="text-sm font-semibold text-white">${escapeHtml(details.total_chapters ?? '-')}</span>
          </div>
          <div class="bg-gray-900 border border-gray-800 rounded-xl p-3">
            <span class="block text-[11px] text-gray-500 uppercase">Total Volume</span>
            <span class="text-sm font-semibold text-white">${escapeHtml(details.total_volumes ?? '-')}</span>
          </div>
        `;

    modalBody.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-6">
        <div class="sm:col-span-5">
          <div class="rounded-xl overflow-hidden border border-gray-800 bg-gray-900 h-72">
            ${
              coverUrl
                ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(media.title)}" class="w-full h-full object-cover" />`
                : buildNoCoverMarkup('Belum ada cover')
            }
          </div>
          ${
            coverUrl
              ? `<a href="${escapeHtml(coverUrl)}" target="_blank" rel="noopener noreferrer" class="mt-3 block text-center text-xs font-semibold text-pink-300 hover:text-pink-200 bg-pink-500/10 border border-pink-500/30 rounded-lg py-2 px-3 transition-colors">
                  Buka File Cover dari URL API &nearr;
                </a>`
              : ''
          }
        </div>

        <div class="sm:col-span-7 flex flex-col justify-between gap-4">
          <div class="space-y-3">
            <div class="flex flex-wrap items-center gap-2">
              <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                ${escapeHtml(media.media_type_label || media.media_type)}
              </span>
              <span class="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                &#9733; ${escapeHtml(Number(media.rating || 0).toFixed(1))}
              </span>
            </div>

            <div>
              <h4 class="text-2xl font-bold text-white leading-tight">${escapeHtml(media.title)}</h4>
              <p class="text-sm text-gray-400 mt-1">${escapeHtml(media.category)} &bull; ${escapeHtml(media.genre)} &bull; ${escapeHtml(media.release_year)}</p>
              ${
                media.synopsis
                  ? `<p class="text-sm text-gray-300 mt-3 leading-relaxed">${escapeHtml(media.synopsis)}</p>`
                  : ''
              }
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
              ${specsHtml}
            </div>

            <div class="text-xs text-gray-400 pt-1 space-y-1">
              <p>Kode Media: <span class="text-gray-200 font-medium">${escapeHtml(media.code || '-')}</span></p>
              <p>Creator: <span class="text-gray-200 font-medium">${escapeHtml(media.creator?.name || '-')}</span></p>
              <p>Status: <span class="${media.available ? 'text-emerald-300' : 'text-red-300'} font-medium">${media.available ? 'Tersedia' : 'Tidak Tersedia'}</span></p>
            </div>
          </div>

          <button
            type="button"
            id="modal-collect-btn"
            class="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2.5 px-4 rounded-xl transition-colors"
          >
            + Tambahkan ke Koleksi Saya
          </button>
        </div>
      </div>
    `;

    const modalImg = modalBody.querySelector('img');
    if (modalImg) {
      attachImageFallback(modalImg, 'Cover tidak dapat dimuat');
    }

    const modalCollectBtn = document.getElementById('modal-collect-btn');
    if (modalCollectBtn) {
      modalCollectBtn.addEventListener('click', () => handleAddToCollection(media.id, modalCollectBtn));
    }
  } catch (error) {
    modalBody.innerHTML = `
      <div class="bg-red-500/10 border border-red-500/40 rounded-xl p-5 text-center">
        <p class="text-sm text-red-300 font-medium">${escapeHtml(error.message || 'Gagal memuat detail media.')}</p>
      </div>
    `;
  }
}

function closeDetailModal() {
  detailModal.classList.add('hidden');
}

// Event listeners
mediaGrid.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const { action, id } = button.dataset;
  if (action === 'detail') {
    openDetailModal(id);
  } else if (action === 'collect') {
    handleAddToCollection(id, button);
  }
});

searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(loadCatalog, 300);
});

filterType.addEventListener('change', loadCatalog);
filterAvailable.addEventListener('change', loadCatalog);
refreshBtn.addEventListener('click', loadCatalog);
retryBtn.addEventListener('click', loadCatalog);

closeModalBtn.addEventListener('click', closeDetailModal);
detailModal.addEventListener('click', (event) => {
  if (event.target === detailModal) {
    closeDetailModal();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !detailModal.classList.contains('hidden')) {
    closeDetailModal();
  }
});

async function init() {
  // Render initial navbar immediately, then verify JWT session against /api/auth/me
  renderNavbar({ activePage: 'home', user: null });

  try {
    currentUser = await syncSession();
  } catch {
    currentUser = null;
  }

  renderNavbar({ activePage: 'home', user: currentUser });
  renderSessionStrip(currentUser);
  await loadCatalog();
}

init();
