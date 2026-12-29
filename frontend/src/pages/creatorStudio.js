import { renderNavbar } from '../components/navbar.js';
import { syncSession } from '../services/authService.js';
import {
  createCreatorMedia,
  deleteCreatorMedia,
  getCreatorMedia,
  updateCreatorMedia,
  uploadMediaCover,
} from '../services/creatorService.js';
import { escapeHtml, safeUrl } from '../utils/sanitize.js';
import {
  applyValidationErrors,
  attachImageFallback,
  buildNoCoverMarkup,
  clearFieldErrors,
  formatFileSize,
  getApiCoverUrl,
  hideBanner,
  setButtonLoading,
  showBanner,
  showToast,
} from '../utils/ui.js';

const studioLoading = document.getElementById('studio-loading');
const accessDeniedPanel = document.getElementById('access-denied-panel');
const deniedStatusBadge = document.getElementById('denied-status-badge');
const deniedTitle = document.getElementById('denied-title');
const deniedMessage = document.getElementById('denied-message');
const deniedPrimaryCta = document.getElementById('denied-primary-cta');
const deniedSecondaryCta = document.getElementById('denied-secondary-cta');
const studioWorkspace = document.getElementById('studio-workspace');

const statTotal = document.getElementById('stat-total');
const statVideo = document.getElementById('stat-video');
const statReading = document.getElementById('stat-reading');
const statCovers = document.getElementById('stat-covers');

const form = document.getElementById('media-form');
const formHeading = document.getElementById('form-heading');
const formSubtitle = document.getElementById('form-subtitle');
const formBanner = document.getElementById('form-banner');
const cancelEditBtn = document.getElementById('cancel-edit-btn');
const submitBtn = document.getElementById('media-submit-btn');

const mediaTypeSelect = document.getElementById('media_type');
const videoFields = document.getElementById('video-fields');
const readingFields = document.getElementById('reading-fields');
const availableCheckbox = document.getElementById('available');

const coverInput = document.getElementById('cover');
const clearCoverBtn = document.getElementById('clear-cover-btn');
const coverHelper = document.getElementById('cover-helper');
const coverPreviewWrap = document.getElementById('cover-preview-wrap');
const coverPreviewImg = document.getElementById('cover-preview-img');
const coverPreviewName = document.getElementById('cover-preview-name');
const coverPreviewMeta = document.getElementById('cover-preview-meta');

const studioSearch = document.getElementById('studio-search');
const studioRefreshBtn = document.getElementById('studio-refresh-btn');
const listBanner = document.getElementById('list-banner');
const listLoading = document.getElementById('list-loading');
const listError = document.getElementById('list-error');
const listErrorMessage = document.getElementById('list-error-message');
const listRetryBtn = document.getElementById('list-retry-btn');
const listEmpty = document.getElementById('list-empty');
const mediaListContainer = document.getElementById('creator-media-list');

let creatorItems = [];
let editingMediaId = null;
let previewObjectUrl = null;
let searchDebounce = null;

function showAccessDenied({ status, title, message, primaryHref, primaryLabel, showLoginAgain }) {
  studioLoading.classList.add('hidden');
  studioWorkspace.classList.add('hidden');
  accessDeniedPanel.classList.remove('hidden');

  deniedStatusBadge.textContent = status ? `HTTP ${status}` : 'AKSES DITOLAK';
  deniedTitle.textContent = title;
  deniedMessage.textContent = message;
  deniedPrimaryCta.setAttribute('href', primaryHref);
  deniedPrimaryCta.textContent = primaryLabel;
  deniedSecondaryCta.classList.toggle('hidden', !showLoginAgain);
}

function toggleMediaTypeFields() {
  const isVideo = mediaTypeSelect.value === 'video';
  videoFields.classList.toggle('hidden', !isVideo);
  readingFields.classList.toggle('hidden', isVideo);
}

function revokePreviewUrl() {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
}

function resetCoverPreview() {
  revokePreviewUrl();
  coverInput.value = '';
  coverPreviewWrap.classList.add('hidden');
  coverPreviewWrap.classList.remove('flex');
  clearCoverBtn.classList.add('hidden');
  coverPreviewImg.removeAttribute('src');
  coverPreviewName.textContent = '';
  coverPreviewMeta.textContent = '';
}

function showCoverPreviewFromFile(file) {
  revokePreviewUrl();
  if (!file) {
    resetCoverPreview();
    return;
  }
  previewObjectUrl = URL.createObjectURL(file);
  coverPreviewImg.src = previewObjectUrl;
  coverPreviewName.textContent = file.name;
  coverPreviewMeta.textContent = `${formatFileSize(file.size)} • siap diunggah`;
  coverPreviewWrap.classList.remove('hidden');
  coverPreviewWrap.classList.add('flex');
  clearCoverBtn.classList.remove('hidden');
}

function showExistingCoverPreview(media) {
  revokePreviewUrl();
  const coverUrl = safeUrl(media?.cover_url || '');
  if (!coverUrl) {
    resetCoverPreview();
    return;
  }
  coverPreviewImg.src = coverUrl;
  coverPreviewName.textContent = 'Cover saat ini (tersimpan di server)';
  coverPreviewMeta.textContent = 'Biarkan kosong jika tidak ingin mengganti cover.';
  coverPreviewWrap.classList.remove('hidden');
  coverPreviewWrap.classList.add('flex');
  clearCoverBtn.classList.add('hidden');
}

function enterCreateMode() {
  editingMediaId = null;
  form.reset();
  availableCheckbox.checked = true;
  mediaTypeSelect.value = 'video';
  toggleMediaTypeFields();
  clearFieldErrors(form);
  resetCoverPreview();

  formHeading.textContent = 'Tambah Konten Baru';
  formSubtitle.innerHTML = 'Mengirim <code class="text-indigo-300">POST /api/creator/media</code>';
  submitBtn.textContent = 'Simpan Konten Baru';
  cancelEditBtn.classList.add('hidden');
  coverHelper.innerHTML = 'Opsional. Dikirim sebagai <code class="text-pink-300">multipart/form-data</code>.';
}

function enterEditMode(media) {
  editingMediaId = media.id;
  clearFieldErrors(form);
  hideBanner(formBanner);

  form.querySelector('[name="code"]').value = media.code || '';
  form.querySelector('[name="title"]').value = media.title || '';
  form.querySelector('[name="media_type"]').value = media.media_type || 'video';
  form.querySelector('[name="category"]').value = media.category || '';
  form.querySelector('[name="genre"]').value = media.genre || '';
  form.querySelector('[name="synopsis"]').value = media.synopsis || '';
  form.querySelector('[name="release_year"]').value = media.release_year ?? '';
  form.querySelector('[name="rating"]').value = media.rating ?? '';
  availableCheckbox.checked = Boolean(media.available);

  toggleMediaTypeFields();

  const details = media.details || {};
  form.querySelector('[name="studio"]').value = details.studio || '';
  form.querySelector('[name="total_episodes"]').value = details.total_episodes ?? '';
  form.querySelector('[name="duration_per_episode"]').value = details.duration_per_episode ?? '';
  form.querySelector('[name="author"]').value = details.author || '';
  form.querySelector('[name="total_chapters"]').value = details.total_chapters ?? '';
  form.querySelector('[name="total_volumes"]').value = details.total_volumes ?? '';

  coverInput.value = '';
  showExistingCoverPreview(media);

  formHeading.textContent = `Edit Konten #${media.id}`;
  formSubtitle.innerHTML =
    `Mengirim <code class="text-indigo-300">POST /api/creator/media/${escapeHtml(media.id)}</code> dengan <code class="text-pink-300">_method=PATCH</code>`;
  submitBtn.textContent = 'Simpan Perubahan';
  cancelEditBtn.classList.remove('hidden');
  coverHelper.textContent = 'Pilih file baru jika ingin mengganti cover. Jika kosong, cover lama dipertahankan.';

  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function buildMediaFormData() {
  const fd = new FormData();
  const type = mediaTypeSelect.value;

  const code = form.querySelector('[name="code"]').value.trim();
  if (code) fd.append('code', code);

  fd.append('title', form.querySelector('[name="title"]').value.trim());
  fd.append('media_type', type);
  fd.append('category', form.querySelector('[name="category"]').value.trim());
  fd.append('genre', form.querySelector('[name="genre"]').value.trim());
  const synopsis = form.querySelector('[name="synopsis"]').value.trim();
  if (synopsis || editingMediaId !== null) {
    fd.append('synopsis', synopsis);
  }
  fd.append('release_year', form.querySelector('[name="release_year"]').value.trim());
  fd.append('rating', form.querySelector('[name="rating"]').value.trim());
  fd.append('available', availableCheckbox.checked ? 'true' : 'false');

  if (type === 'video') {
    const studio = form.querySelector('[name="studio"]').value.trim();
    const totalEpisodes = form.querySelector('[name="total_episodes"]').value.trim();
    const duration = form.querySelector('[name="duration_per_episode"]').value.trim();
    if (studio) fd.append('studio', studio);
    if (totalEpisodes) fd.append('total_episodes', totalEpisodes);
    if (duration) fd.append('duration_per_episode', duration);
  } else {
    const author = form.querySelector('[name="author"]').value.trim();
    const totalChapters = form.querySelector('[name="total_chapters"]').value.trim();
    const totalVolumes = form.querySelector('[name="total_volumes"]').value.trim();
    if (author) fd.append('author', author);
    if (totalChapters) fd.append('total_chapters', totalChapters);
    if (totalVolumes) fd.append('total_volumes', totalVolumes);
  }

  // Only append cover when a file is actually selected.
  if (coverInput.files && coverInput.files.length > 0) {
    fd.append('cover', coverInput.files[0]);
  }

  return fd;
}

function updateStats(items) {
  statTotal.textContent = String(items.length);
  statVideo.textContent = String(items.filter((m) => m.media_type === 'video').length);
  statReading.textContent = String(items.filter((m) => m.media_type === 'reading').length);
  statCovers.textContent = String(items.filter((m) => Boolean(m.cover_url)).length);
}

function showListState(state) {
  listLoading.classList.toggle('hidden', state !== 'loading');
  listError.classList.toggle('hidden', state !== 'error');
  listEmpty.classList.toggle('hidden', state !== 'empty');
  mediaListContainer.classList.toggle('hidden', state !== 'ready');
}

function buildCreatorItemCard(media) {
  const coverUrl = getApiCoverUrl(media);
  const title = escapeHtml(media.title);
  const category = escapeHtml(media.category);
  const genre = escapeHtml(media.genre);
  const code = escapeHtml(media.code || '-');
  const year = escapeHtml(media.release_year);
  const rating = Number.isFinite(Number(media.rating)) ? Number(media.rating).toFixed(1) : '0.0';

  const card = document.createElement('article');
  card.className = 'bg-gray-950 border border-gray-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 shadow-lg hover:border-gray-700 transition-colors';

  card.innerHTML = `
    <div class="w-full sm:w-28 h-44 sm:h-36 shrink-0 rounded-xl overflow-hidden bg-gray-900 border border-gray-800 relative">
      ${
        coverUrl
          ? `<img src="${escapeHtml(coverUrl)}" alt="${title}" class="w-full h-full object-cover" loading="lazy" />`
          : buildNoCoverMarkup('Tanpa Cover')
      }
    </div>

    <div class="flex-grow min-w-0 flex flex-col justify-between gap-3">
      <div>
        <div class="flex flex-wrap items-center gap-2 mb-1">
          <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            ${escapeHtml(media.media_type_label || media.media_type)}
          </span>
          <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
            media.available
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              : 'bg-gray-800 text-gray-400 border-gray-700'
          }">
            ${media.available ? 'Tersedia' : 'Nonaktif'}
          </span>
          <span class="text-[11px] text-amber-300 font-semibold">&#9733; ${escapeHtml(rating)}</span>
        </div>

        <h3 class="text-base font-bold text-white truncate" title="${title}">${title}</h3>
        <p class="text-xs text-gray-400 mt-0.5">${category} &bull; ${genre} &bull; ${year} &bull; Kode: <code class="text-gray-300">${code}</code></p>

        ${
          coverUrl
            ? `<a href="${escapeHtml(coverUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 mt-2 text-[11px] font-semibold text-pink-300 hover:text-pink-200 underline underline-offset-2 break-all">
                Buka URL Cover &nearr;
              </a>`
            : '<p class="mt-2 text-[11px] text-gray-500">Belum ada cover yang diunggah.</p>'
        }
      </div>

      <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-800">
        <button
          type="button"
          data-action="edit"
          data-id="${escapeHtml(media.id)}"
          class="bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
        >
          Edit
        </button>

        <label class="bg-pink-600/20 hover:bg-pink-600/30 border border-pink-500/40 text-pink-200 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
          <span>Ganti Cover</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="hidden"
            data-action="replace-cover"
            data-id="${escapeHtml(media.id)}"
          />
        </label>

        <button
          type="button"
          data-action="delete"
          data-id="${escapeHtml(media.id)}"
          class="bg-red-500/10 hover:bg-red-600/25 border border-red-500/30 text-red-300 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ml-auto"
        >
          Hapus
        </button>
      </div>
    </div>
  `;

  const img = card.querySelector('img');
  if (img) {
    attachImageFallback(img, 'Cover gagal dimuat');
  }

  return card;
}

async function loadCreatorMedia() {
  showListState('loading');
  hideBanner(listBanner);

  try {
    creatorItems = await getCreatorMedia({ search: studioSearch.value });
    updateStats(creatorItems);

    if (creatorItems.length === 0) {
      mediaListContainer.innerHTML = '';
      showListState('empty');
      return;
    }

    mediaListContainer.innerHTML = '';
    creatorItems.forEach((media) => {
      mediaListContainer.appendChild(buildCreatorItemCard(media));
    });
    showListState('ready');
  } catch (error) {
    if (error.status === 401) {
      showAccessDenied({
        status: 401,
        title: 'Sesi Berakhir',
        message: error.message || 'Silakan login kembali untuk mengakses Creator Studio.',
        primaryHref: 'login.html?reason=session_expired',
        primaryLabel: 'Login Sekarang',
        showLoginAgain: false,
      });
      return;
    }
    if (error.status === 403) {
      showAccessDenied({
        status: 403,
        title: 'Akses Ditolak (Khusus Creator)',
        message: error.message || 'Anda tidak memiliki hak akses ke Creator Studio.',
        primaryHref: 'index.html',
        primaryLabel: 'Kembali ke Katalog',
        showLoginAgain: true,
      });
      return;
    }

    listErrorMessage.textContent = error.message || 'Gagal memuat daftar konten Creator Studio.';
    showListState('error');
  }
}

// Form submission (POST create or POST + _method=PATCH update)
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearFieldErrors(form);
  hideBanner(formBanner);

  const formData = buildMediaFormData();
  const isEditing = editingMediaId !== null;
  setButtonLoading(submitBtn, true, isEditing ? 'Memperbarui...' : 'Mengunggah...');

  try {
    const result = isEditing
      ? await updateCreatorMedia(editingMediaId, formData)
      : await createCreatorMedia(formData);

    const savedTitle = result?.data?.title || 'Konten';
    showBanner(
      formBanner,
      isEditing
        ? `"${savedTitle}" berhasil diperbarui!`
        : `"${savedTitle}" berhasil ditambahkan ke Creator Studio dan tampil di katalog utama!`,
      'success'
    );
    showToast(result?.message || 'Konten berhasil disimpan.', 'success');

    enterCreateMode();
    await loadCreatorMedia();
  } catch (error) {
    if (error.status === 422) {
      applyValidationErrors(form, error.errors);
      showBanner(
        formBanner,
        error.message || 'Validasi gagal. Periksa pesan error di bawah setiap kolom.',
        'error'
      );
    } else if (error.status === 401 || error.status === 403) {
      showAccessDenied({
        status: error.status,
        title: error.status === 401 ? 'Sesi Berakhir' : 'Akses Ditolak',
        message: error.message,
        primaryHref: error.status === 401 ? 'login.html?reason=session_expired' : 'index.html',
        primaryLabel: error.status === 401 ? 'Login Kembali' : 'Kembali ke Katalog',
        showLoginAgain: error.status === 403,
      });
    } else {
      showBanner(formBanner, error.message || 'Gagal menyimpan konten.', 'error');
    }
  } finally {
    setButtonLoading(submitBtn, false);
  }
});

// Delegated click handler for Edit & Delete
mediaListContainer.addEventListener('click', async (event) => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;

  const { action, id } = btn.dataset;
  const media = creatorItems.find((item) => String(item.id) === String(id));
  if (!media) return;

  if (action === 'edit') {
    enterEditMode(media);
  } else if (action === 'delete') {
    const confirmed = window.confirm(`Hapus konten "${media.title}" beserta file cover-nya?`);
    if (!confirmed) return;

    setButtonLoading(btn, true, 'Menghapus...');
    hideBanner(listBanner);

    try {
      const result = await deleteCreatorMedia(media.id);
      if (editingMediaId === media.id) {
        enterCreateMode();
      }
      showToast(result?.message || 'Konten berhasil dihapus.', 'success');
      await loadCreatorMedia();
    } catch (error) {
      showBanner(listBanner, error.message || 'Gagal menghapus konten.', 'error');
    } finally {
      setButtonLoading(btn, false);
    }
  }
});

// Quick replace cover handler (POST /api/creator/media/{id}/cover)
mediaListContainer.addEventListener('change', async (event) => {
  const input = event.target.closest('input[data-action="replace-cover"]');
  if (!input || !input.files || input.files.length === 0) return;

  const mediaId = input.dataset.id;
  const label = input.closest('label');
  const labelText = label?.querySelector('span');
  const originalLabel = labelText?.textContent || 'Ganti Cover';

  if (labelText) labelText.textContent = 'Mengunggah...';
  input.disabled = true;
  hideBanner(listBanner);

  const fd = new FormData();
  fd.append('cover', input.files[0]);

  try {
    const result = await uploadMediaCover(mediaId, fd);
    showToast(result?.message || 'Cover berhasil diperbarui.', 'success');
    await loadCreatorMedia();
  } catch (error) {
    const detail = error.errors?.cover?.[0] || error.message || 'Gagal mengunggah cover baru.';
    showBanner(listBanner, `Upload cover gagal: ${detail}`, 'error');
    showToast(detail, 'error');
  } finally {
    input.value = '';
    input.disabled = false;
    if (labelText) labelText.textContent = originalLabel;
  }
});

mediaTypeSelect.addEventListener('change', toggleMediaTypeFields);
coverInput.addEventListener('change', () => {
  const file = coverInput.files?.[0];
  showCoverPreviewFromFile(file);
});
clearCoverBtn.addEventListener('click', resetCoverPreview);
cancelEditBtn.addEventListener('click', enterCreateMode);
studioRefreshBtn.addEventListener('click', loadCreatorMedia);
listRetryBtn.addEventListener('click', loadCreatorMedia);
studioSearch.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(loadCreatorMedia, 300);
});

async function init() {
  renderNavbar({ activePage: 'creator', user: null });

  let user = null;
  try {
    user = await syncSession();
  } catch (error) {
    showAccessDenied({
      status: error.status || 0,
      title: 'Gagal Memverifikasi Sesi',
      message: error.message || 'Tidak dapat terhubung ke server API.',
      primaryHref: 'index.html',
      primaryLabel: 'Kembali ke Katalog',
      showLoginAgain: true,
    });
    return;
  }

  renderNavbar({ activePage: 'creator', user });

  if (!user) {
    // Also trigger a real request to /api/creator/media so HTTP 401 is observable in DevTools Network.
    try {
      await getCreatorMedia();
    } catch {
      // Expected 401
    }

    showAccessDenied({
      status: 401,
      title: 'Login Diperlukan',
      message: 'Kamu belum login atau sesi telah berakhir. Silakan masuk sebagai akun dengan role creator untuk membuka Creator Studio.',
      primaryHref: 'login.html?reason=auth_required',
      primaryLabel: 'Masuk ke Akun',
      showLoginAgain: false,
    });
    return;
  }

  // Enforce real backend role check (returns 403 for role === user).
  try {
    creatorItems = await getCreatorMedia();
  } catch (error) {
    if (error.status === 403) {
      showAccessDenied({
        status: 403,
        title: 'Akses Ditolak (Khusus Role Creator)',
        message: error.message || 'Akun kamu memiliki role user sehingga tidak memiliki akses ke Creator Studio.',
        primaryHref: 'index.html',
        primaryLabel: 'Kembali ke Katalog',
        showLoginAgain: true,
      });
      return;
    }

    if (error.status === 401) {
      showAccessDenied({
        status: 401,
        title: 'Sesi Tidak Valid',
        message: error.message || 'Silakan login kembali.',
        primaryHref: 'login.html?reason=session_expired',
        primaryLabel: 'Masuk Kembali',
        showLoginAgain: false,
      });
      return;
    }

    showAccessDenied({
      status: error.status || 0,
      title: 'Gagal Membuka Creator Studio',
      message: error.message || 'Terjadi masalah saat menghubungi API.',
      primaryHref: 'index.html',
      primaryLabel: 'Kembali ke Katalog',
      showLoginAgain: false,
    });
    return;
  }

  // Authorized creator — reveal workspace and render fetched content.
  studioLoading.classList.add('hidden');
  accessDeniedPanel.classList.add('hidden');
  studioWorkspace.classList.remove('hidden');

  enterCreateMode();
  updateStats(creatorItems);

  if (creatorItems.length === 0) {
    showListState('empty');
  } else {
    mediaListContainer.innerHTML = '';
    creatorItems.forEach((media) => {
      mediaListContainer.appendChild(buildCreatorItemCard(media));
    });
    showListState('ready');
  }
}

init();
