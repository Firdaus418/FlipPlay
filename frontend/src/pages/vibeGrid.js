import { renderNavbar } from '../components/navbar.js';
import { syncSession } from '../services/authService.js';
import { escapeHtml, safeUrl } from '../utils/sanitize.js';
import { attachImageFallback, buildNoCoverMarkup } from '../utils/ui.js';

const KITSU_API_URL = 'https://kitsu.app/api/edge/anime?page[limit]=20';

const loadingState = document.getElementById('loading-state');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const emptyState = document.getElementById('empty-state');
const animeGrid = document.getElementById('anime-grid');
const searchInput = document.getElementById('search-input');
const retryBtn = document.getElementById('retry-btn');
const auraButtons = document.querySelectorAll('.aura-btn');

let masterAnimeList = [];
let activeAura = 'ALL';

function setViewState(state) {
  loadingState.classList.toggle('hidden', state !== 'loading');
  errorState.classList.toggle('hidden', state !== 'error');
  emptyState.classList.toggle('hidden', state !== 'empty');
  animeGrid.classList.toggle('hidden', state !== 'ready');
}

async function fetchAnimeGrid() {
  setViewState('loading');

  try {
    const response = await fetch(KITSU_API_URL, {
      headers: {
        Accept: 'application/vnd.api+json',
        'Content-Type': 'application/vnd.api+json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP Error Status: ${response.status}`);
    }

    const result = await response.json();
    masterAnimeList = Array.isArray(result?.data) ? result.data : [];
    applyFilters();
  } catch (error) {
    errorMessage.textContent = error?.message || 'Gagal terhubung ke REST API Kitsu.';
    setViewState('error');
  }
}

function applyFilters() {
  const keyword = searchInput.value.toLowerCase().trim();

  const filteredList = masterAnimeList.filter((anime) => {
    const attr = anime?.attributes || {};
    const canonicalTitle = (attr.canonicalTitle || '').toLowerCase();
    const englishTitle = (attr.titles?.en || '').toLowerCase();
    const titleMatch = canonicalTitle.includes(keyword) || englishTitle.includes(keyword);

    let auraMatch = true;
    const subtype = (attr.subtype || '').toLowerCase();
    const score = attr.averageRating ? parseFloat(attr.averageRating) / 10 : 0;

    if (activeAura === 'HIGH_ENERGY') {
      auraMatch = subtype === 'tv' || subtype === 'special';
    } else if (activeAura === 'MELANCHOLY') {
      auraMatch = subtype === 'movie' || subtype === 'ova';
    } else if (activeAura === 'BINGE_MODE') {
      auraMatch = score >= 8.0;
    }

    return titleMatch && auraMatch;
  });

  if (filteredList.length === 0) {
    animeGrid.innerHTML = '';
    setViewState('empty');
    return;
  }

  renderGridCards(filteredList);
  setViewState('ready');
}

function renderGridCards(animeList) {
  animeGrid.innerHTML = '';

  animeList.forEach((anime) => {
    const attr = anime?.attributes || {};
    const rawTitle = attr.canonicalTitle || 'Tanpa Judul';
    const title = escapeHtml(rawTitle);
    const posterUrl = safeUrl(attr.posterImage?.small || '');
    const score = attr.averageRating ? (parseFloat(attr.averageRating) / 10).toFixed(1) : 'N/A';
    const type = escapeHtml(attr.subtype ? attr.subtype.toUpperCase() : 'TV');
    const episodes = escapeHtml(attr.episodeCount ?? '?');
    const synopsis = escapeHtml(attr.synopsis || 'Tidak ada deskripsi.');
    const detailUrl = safeUrl(`https://kitsu.app/anime/${encodeURIComponent(anime.id)}`);

    const card = document.createElement('article');
    card.className =
      'bg-gray-950 border border-gray-800 rounded-2xl overflow-hidden shadow-lg hover:border-indigo-500/50 hover:shadow-indigo-500/10 transition-all flex flex-col justify-between group';

    card.innerHTML = `
      <div class="relative bg-gray-900 overflow-hidden h-72">
        ${
          posterUrl
            ? `<img src="${escapeHtml(posterUrl)}" alt="${title}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />`
            : buildNoCoverMarkup('Belum ada poster')
        }
        <span class="absolute top-3 right-3 bg-indigo-600/90 backdrop-blur-md text-white text-xs font-bold px-2.5 py-1 rounded-full shadow">
          &#9733; ${escapeHtml(score)}
        </span>
        <span class="absolute bottom-3 left-3 bg-gray-900/85 backdrop-blur-md text-gray-200 text-[10px] font-semibold px-2 py-0.5 rounded border border-gray-700">
          ${type}
        </span>
      </div>
      <div class="p-5 flex-grow flex flex-col justify-between">
        <div>
          <h3 class="text-base font-bold text-white line-clamp-1 group-hover:text-indigo-300 transition-colors" title="${title}">${title}</h3>
          <p class="text-xs text-gray-400 mt-2 line-clamp-2 leading-relaxed">${synopsis}</p>
        </div>
        <div class="mt-4 pt-3 border-t border-gray-800 flex justify-between items-center text-xs text-gray-500">
          <span>Episode: ${episodes}</span>
          ${
            detailUrl
              ? `<a href="${escapeHtml(detailUrl)}" target="_blank" rel="noopener noreferrer" class="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors">
                  Detail &rarr;
                </a>`
              : ''
          }
        </div>
      </div>
    `;

    const img = card.querySelector('img');
    if (img) {
      attachImageFallback(img, 'Poster tidak dapat dimuat');
    }

    animeGrid.appendChild(card);
  });
}

searchInput.addEventListener('input', applyFilters);
retryBtn.addEventListener('click', fetchAnimeGrid);

auraButtons.forEach((btn) => {
  btn.addEventListener('click', (event) => {
    auraButtons.forEach((button) => {
      button.className =
        'aura-btn bg-gray-900 hover:bg-gray-800 text-gray-300 text-xs font-semibold px-4 py-2 rounded-xl border border-gray-700 transition-all';
    });

    event.currentTarget.className =
      'aura-btn bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-xl border border-indigo-500 transition-all';

    activeAura = event.currentTarget.getAttribute('data-aura') || 'ALL';
    applyFilters();
  });
});

async function init() {
  renderNavbar({ activePage: 'vibe-grid', user: null });

  try {
    const user = await syncSession();
    renderNavbar({ activePage: 'vibe-grid', user });
  } catch {
    // Public Kitsu page works even if backend is offline
  }

  await fetchAnimeGrid();
}

init();
