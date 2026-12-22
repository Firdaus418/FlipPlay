import { escapeHtml, safeUrl } from './sanitize.js';

const BANNER_STYLES = {
  success: 'bg-emerald-500/10 border border-emerald-500/40 text-emerald-300',
  error: 'bg-red-500/10 border border-red-500/40 text-red-300',
  warning: 'bg-amber-500/10 border border-amber-500/40 text-amber-300',
  info: 'bg-indigo-500/10 border border-indigo-500/40 text-indigo-300',
};

const SPINNER_SVG =
  '<svg class="w-4 h-4 animate-spin inline-block mr-2 -mt-0.5" fill="none" viewBox="0 0 24 24" aria-hidden="true">' +
  '<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>' +
  '<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>' +
  '</svg>';

/**
 * Toggle loading state on a button while keeping original label safely.
 */
export function setButtonLoading(button, isLoading, loadingText = 'Memproses...') {
  if (!button) return;

  if (isLoading) {
    if (!button.dataset.originalHtml) {
      button.dataset.originalHtml = button.innerHTML;
    }
    button.disabled = true;
    button.classList.add('opacity-75');
    button.innerHTML = `${SPINNER_SVG}<span></span>`;
    button.querySelector('span').textContent = loadingText;
  } else {
    button.disabled = false;
    button.classList.remove('opacity-75');
    if (button.dataset.originalHtml) {
      button.innerHTML = button.dataset.originalHtml;
      delete button.dataset.originalHtml;
    }
  }
}

/**
 * Display a global alert banner using textContent (XSS-safe).
 */
export function showBanner(container, message, type = 'info') {
  if (!container) return;
  container.className = `rounded-xl px-4 py-3 text-sm font-medium ${BANNER_STYLES[type] || BANNER_STYLES.info}`;
  container.textContent = message;
  container.classList.remove('hidden');
}

export function hideBanner(container) {
  if (!container) return;
  container.classList.add('hidden');
  container.textContent = '';
}

/**
 * Clear inline validation error messages and red input borders in a form.
 */
export function clearFieldErrors(form) {
  if (!form) return;

  form.querySelectorAll('[data-error-for]').forEach((el) => {
    el.textContent = '';
    el.classList.add('hidden');
  });

  form.querySelectorAll('[name]').forEach((input) => {
    input.classList.remove('border-red-500', 'focus:border-red-500', 'focus:ring-red-500');
  });
}

/**
 * Map Laravel 422 validation errors object ({ field: [msg, ...] }) to inline form elements.
 */
export function applyValidationErrors(form, errors = {}) {
  if (!form || !errors || typeof errors !== 'object') return false;

  let hasMappedError = false;

  Object.entries(errors).forEach(([field, messages]) => {
    const firstMessage = Array.isArray(messages) ? messages[0] : String(messages);
    const errorEl = form.querySelector(`[data-error-for="${field}"]`);
    if (errorEl) {
      errorEl.textContent = firstMessage;
      errorEl.classList.remove('hidden');
      hasMappedError = true;
    }

    const inputEl = form.querySelector(`[name="${field}"]`);
    if (inputEl) {
      inputEl.classList.add('border-red-500', 'focus:border-red-500', 'focus:ring-red-500');
    }
  });

  return hasMappedError;
}

/**
 * Return sanitized cover URL directly from the API (empty string when absent).
 */
export function getApiCoverUrl(media) {
  return safeUrl(media?.cover_url || '');
}

/**
 * Render a neutral dark empty cover placeholder using inline SVG (no local/dummy image files).
 */
export function buildNoCoverMarkup(label = 'Belum ada cover') {
  return `
    <div class="w-full h-full flex flex-col items-center justify-center bg-gray-900 text-gray-500 px-3 text-center">
      <svg class="w-10 h-10 mb-2 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
      </svg>
      <span class="text-[11px] font-medium">${escapeHtml(label)}</span>
    </div>
  `;
}

/**
 * Replace a broken API cover image with the neutral empty cover placeholder.
 */
export function attachImageFallback(imgEl, label = 'Cover tidak dapat dimuat') {
  if (!imgEl) return;
  imgEl.addEventListener(
    'error',
    () => {
      const parent = imgEl.parentElement;
      if (!parent) return;
      const wrapper = document.createElement('div');
      wrapper.innerHTML = buildNoCoverMarkup(label).trim();
      if (wrapper.firstElementChild) {
        imgEl.replaceWith(wrapper.firstElementChild);
      }
    },
    { once: true }
  );
}

/**
 * Format bytes into readable KB/MB label for file upload preview.
 */
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Create a lightweight floating toast notification.
 */
export function showToast(message, type = 'info') {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'fixed bottom-5 right-5 z-[100] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none';
    document.body.appendChild(root);
  }

  const toast = document.createElement('div');
  const styleClass =
    type === 'success'
      ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
      : type === 'error'
        ? 'bg-red-950/95 border-red-500/50 text-red-200'
        : type === 'warning'
          ? 'bg-amber-950/95 border-amber-500/50 text-amber-200'
          : 'bg-gray-900/95 border-indigo-500/50 text-indigo-200';

  toast.className = `pointer-events-auto rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md transition-all duration-300 ${styleClass}`;
  toast.textContent = message;
  root.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => toast.remove(), 300);
  }, 3800);
}
