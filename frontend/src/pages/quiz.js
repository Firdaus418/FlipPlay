import { renderNavbar } from '../components/navbar.js';
import { fetchProfile, syncSession } from '../services/authService.js';
import {
  answerQuizQuestion,
  generateQuizQuestion,
  getQuizScore,
} from '../services/quizService.js';
import { escapeHtml } from '../utils/sanitize.js';
import { hideBanner, setButtonLoading, showBanner } from '../utils/ui.js';

const loadingPanel = document.getElementById('quiz-loading');
const unauthPanel = document.getElementById('quiz-unauth');
const unauthMessage = document.getElementById('quiz-unauth-message');
const workspace = document.getElementById('quiz-workspace');

const scoreCorrectEl = document.getElementById('score-correct');
const scoreWrongEl = document.getElementById('score-wrong');
const scoreAnsweredEl = document.getElementById('score-answered');

const newQuestionBtn = document.getElementById('new-question-btn');
const quizBanner = document.getElementById('quiz-banner');
const questionCard = document.getElementById('question-card');
const questionSynopsisEl = document.getElementById('question-synopsis');
const optionsContainer = document.getElementById('options-container');
const answerFeedbackEl = document.getElementById('answer-feedback');

let currentQuestion = null;
let isSubmittingAnswer = false;

function showUnauth(message) {
  loadingPanel.classList.add('hidden');
  workspace.classList.add('hidden');
  unauthMessage.textContent = message;
  unauthPanel.classList.remove('hidden');
}

function updateScoreUI(score = {}) {
  scoreCorrectEl.textContent = String(score.correct_count ?? score.score ?? 0);
  scoreWrongEl.textContent = String(score.wrong_count ?? 0);
  scoreAnsweredEl.textContent = String(score.answered_count ?? 0);
}

/**
 * Render question STRICTLY with synopsis and 4 title options (no clues or covers before answered).
 */
function renderQuestion(question) {
  currentQuestion = question;
  questionSynopsisEl.textContent = question.synopsis || '';
  answerFeedbackEl.classList.add('hidden');
  answerFeedbackEl.textContent = '';

  optionsContainer.innerHTML = '';

  (question.options || []).forEach((option) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.mediaId = String(option.id);
    btn.className =
      'quiz-option w-full text-left bg-gray-900 hover:bg-gray-800 border border-gray-700 hover:border-indigo-500 text-gray-100 font-semibold text-sm sm:text-base px-4 py-3.5 rounded-xl transition-all';
    btn.textContent = option.title || '';
    optionsContainer.appendChild(btn);
  });

  questionCard.classList.remove('hidden');
}

async function handleLoadNewQuestion() {
  hideBanner(quizBanner);
  setButtonLoading(newQuestionBtn, true, 'Mengambil soal...');

  try {
    const question = await generateQuizQuestion();
    if (!question) {
      throw new Error('Gagal memuat soal quiz dari server.');
    }
    renderQuestion(question);
  } catch (error) {
    if (error.status === 401) {
      renderNavbar({ activePage: 'quiz', user: null });
      showUnauth(error.message || 'Sesi berakhir. Silakan login kembali.');
      return;
    }
    showBanner(quizBanner, error.message || 'Gagal mengambil soal quiz.', 'error');
  } finally {
    setButtonLoading(newQuestionBtn, false);
  }
}

async function handleAnswerClick(selectedBtn) {
  if (!currentQuestion || currentQuestion.answered || isSubmittingAnswer) {
    return;
  }

  const selectedMediaId = Number(selectedBtn.dataset.mediaId);
  isSubmittingAnswer = true;
  hideBanner(quizBanner);

  const optionButtons = Array.from(optionsContainer.querySelectorAll('button.quiz-option'));
  optionButtons.forEach((btn) => {
    btn.disabled = true;
  });
  setButtonLoading(selectedBtn, true, 'Memeriksa jawaban...');

  try {
    const result = await answerQuizQuestion(currentQuestion.id, selectedMediaId);
    const data = result?.data || {};
    currentQuestion.answered = true;

    setButtonLoading(selectedBtn, false);

    // Highlight user selection and correct answer AFTER backend responds.
    optionButtons.forEach((btn) => {
      const btnMediaId = Number(btn.dataset.mediaId);
      btn.disabled = true;
      btn.classList.remove('hover:bg-gray-800', 'hover:border-indigo-500', 'border-gray-700', 'bg-gray-900');

      if (btnMediaId === Number(data.correct_media_id)) {
        btn.classList.add('bg-emerald-500/20', 'border-emerald-500', 'text-emerald-200');
      } else if (btnMediaId === selectedMediaId && !data.is_correct) {
        btn.classList.add('bg-red-500/20', 'border-red-500', 'text-red-200');
      } else {
        btn.classList.add('bg-gray-900/50', 'border-gray-800', 'text-gray-500');
      }
    });

    if (result?.score) {
      updateScoreUI(result.score);
    }

    answerFeedbackEl.className = data.is_correct
      ? 'rounded-xl p-4 text-sm font-medium bg-emerald-500/10 border border-emerald-500/40 text-emerald-200'
      : 'rounded-xl p-4 text-sm font-medium bg-red-500/10 border border-red-500/40 text-red-200';
    answerFeedbackEl.innerHTML = data.is_correct
      ? `<strong>Benar!</strong> Judul yang tepat adalah <strong>${escapeHtml(data.correct_title || '')}</strong>.`
      : `<strong>Salah.</strong> Jawaban yang benar adalah <strong>${escapeHtml(data.correct_title || '')}</strong>.`;
    answerFeedbackEl.classList.remove('hidden');
  } catch (error) {
    setButtonLoading(selectedBtn, false);

    if (error.status === 401) {
      renderNavbar({ activePage: 'quiz', user: null });
      showUnauth(error.message || 'Sesi berakhir. Silakan login kembali.');
      return;
    }

    if (error.status === 409 || error.status === 403) {
      showBanner(quizBanner, error.message || 'Soal ini tidak dapat dijawab.', 'warning');
      return;
    }

    // Re-enable options on transient/network error so user can retry.
    optionButtons.forEach((btn) => {
      btn.disabled = false;
    });
    showBanner(quizBanner, error.message || 'Gagal mengirim jawaban.', 'error');
  } finally {
    isSubmittingAnswer = false;
  }
}

newQuestionBtn.addEventListener('click', handleLoadNewQuestion);
optionsContainer.addEventListener('click', (event) => {
  const btn = event.target.closest('button.quiz-option');
  if (!btn) return;
  handleAnswerClick(btn);
});

async function init() {
  renderNavbar({ activePage: 'quiz', user: null });

  let user = null;
  try {
    user = await syncSession();
  } catch (error) {
    showUnauth(error.message || 'Gagal memverifikasi sesi.');
    return;
  }

  renderNavbar({ activePage: 'quiz', user });

  if (!user) {
    try {
      await fetchProfile();
    } catch {
      // Expected 401 observable in DevTools Network
    }
    showUnauth('Kamu belum login atau sesi telah berakhir. Silakan login untuk bermain Quiz Tebak Judul.');
    return;
  }

  try {
    const score = await getQuizScore();
    updateScoreUI(score);
  } catch (error) {
    showBanner(quizBanner, error.message || 'Gagal memuat skor quiz.', 'error');
  }

  loadingPanel.classList.add('hidden');
  workspace.classList.remove('hidden');
}

init();
