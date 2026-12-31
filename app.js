// ============================================================
// منطق آزمون فلسفه دوازدهم
// ============================================================

// بارگذاری بانک‌های سؤال هر درس (lesson از نام فایل تعیین می‌شود)
const LESSON1 = (window.QUESTIONS_LESSON1 || []).map(q => ({ ...q, lesson: 1 }));
const LESSON2 = (window.QUESTIONS_LESSON2 || []).map(q => ({ ...q, lesson: 2 }));
const ALL_QUESTIONS = [...LESSON1, ...LESSON2];

// بررسی بارگذاری بانک‌ها
if (!ALL_QUESTIONS.length) {
  document.body.innerHTML =
    '<div class="container"><div class="error-box">' +
    '⚠️ <b>هیچ بانک سؤالی بارگذاری نشد!</b><br>' +
    'مطمئن شوید فایل‌های <code>questions-lesson1.js</code> و <code>questions-lesson2.js</code> ' +
    'در همان پوشه‌ی <code>index.html</code> قرار دارند.' +
    '</div></div>';
  throw new Error('Question banks not loaded');
}

// ============================================================
// متغیرهای حالت
// ============================================================
let currentLessonFilter = 'all';
let currentQuestions = [];
let currentIndex = 0;
let score = 0;
let answered = false;
let userAnswers = [];
let currentSection = 'all';
let quizStartTime = null;
let currentResultSaved = false;

const startBox     = document.getElementById('startBox');
const quizBox      = document.getElementById('quizBox');
const resultBox    = document.getElementById('resultBox');
const historyBox   = document.getElementById('historyBox');
const sectionTitle = document.getElementById('sectionTitle');
const progressEl   = document.getElementById('progress');
const currentEl    = document.getElementById('current');
const totalEl      = document.getElementById('total');
const scoreEl      = document.getElementById('score');
const typeBadge    = document.getElementById('typeBadge');
const lessonBadge  = document.getElementById('lessonBadge');
const questionArea = document.getElementById('questionArea');
const feedbackEl   = document.getElementById('feedback');
const actionBtn    = document.getElementById('actionBtn');
const nameInput    = document.getElementById('studentNameInput');

const SECTION_NAMES = {
  fill: '📝 جای خالی',
  mc:   '✅ چهارگزینه‌ای',
  tf:   '⭕ صحیح / غلط',
  all:  '📚 همه سؤالات'
};

const LESSON_LABELS = {
  all: 'همه دروس',
  '1': 'درس اول',
  '2': 'درس دوم'
};

const HISTORY_KEY = 'falsafe_results';
const HISTORY_MAX = 50;

// ============================================================
// منوی همبرگری
// ============================================================
function toggleLessonMenu() {
  const menu = document.getElementById('lessonMenu');
  const btn  = document.getElementById('lessonMenuBtn');
  menu.classList.toggle('open');
  btn.classList.toggle('open');
}

function closeLessonMenu() {
  document.getElementById('lessonMenu').classList.remove('open');
  document.getElementById('lessonMenuBtn').classList.remove('open');
}

function selectLesson(lesson) {
  currentLessonFilter = lesson;
  document.querySelectorAll('.lesson-menu-item').forEach(item => {
    item.classList.toggle('active', item.dataset.lesson === lesson);
  });
  document.getElementById('currentLessonLabel').textContent =
    LESSON_LABELS[lesson] || 'همه دروس';
  closeLessonMenu();
  updateCounts();
}

document.addEventListener('click', (e) => {
  const selector = document.querySelector('.lesson-selector');
  if (selector && !selector.contains(e.target)) closeLessonMenu();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLessonMenu();
});

// ============================================================
// فیلتر سؤالات
// ============================================================
function getFilteredQuestions(type) {
  let list = ALL_QUESTIONS;
  if (currentLessonFilter !== 'all') {
    const ln = parseInt(currentLessonFilter);
    list = list.filter(q => q.lesson === ln);
  }
  if (type !== 'all') {
    list = list.filter(q => q.type === type);
  }
  return list;
}

function updateCounts() {
  ['fill', 'mc', 'tf', 'all'].forEach(type => {
    const count = getFilteredQuestions(type).length;
    document.getElementById(type + 'Count').textContent =
      toPersianNum(count) + ' سؤال';
  });
}

// ============================================================
// شروع آزمون
// ============================================================
function startQuiz(type) {
  currentSection = type;
  currentQuestions = getFilteredQuestions(type);

  if (!currentQuestions.length) {
    alert('سؤالی با این فیلتر وجود ندارد.');
    return;
  }

  currentIndex = 0;
  score = 0;
  answered = false;
  userAnswers = [];
  quizStartTime = new Date();
  currentResultSaved = false;

  startBox.style.display = 'none';
  quizBox.style.display = 'block';
  resultBox.classList.remove('show');
  resultBox.style.display = 'none';
  historyBox.style.display = 'none';

  sectionTitle.textContent = SECTION_NAMES[type];
  totalEl.textContent = toPersianNum(currentQuestions.length);
  scoreEl.textContent = toPersianNum(0);

  renderQuestion();
}

function backToMenu() {
  quizBox.style.display = 'none';
  resultBox.style.display = 'none';
  historyBox.style.display = 'none';
  startBox.style.display = 'block';
  updateCounts();
  updateHistoryCount();
}

function restartQuiz() {
  startQuiz(currentSection);
}

// ============================================================
// نمایش سؤال
// ============================================================
function renderQuestion() {
  answered = false;
  const q = currentQuestions[currentIndex];

  currentEl.textContent = toPersianNum(currentIndex + 1);
  progressEl.style.width = (currentIndex / currentQuestions.length * 100) + '%';

  const typeNames = { fill: '📝 جای خالی', mc: '✅ چهارگزینه‌ای', tf: '⭕ صحیح / غلط' };
  typeBadge.textContent = typeNames[q.type];
  typeBadge.className = 'badge ' + q.type;
  lessonBadge.textContent = 'درس ' + (q.lesson === 1 ? 'اول' : 'دوم');

  feedbackEl.className = 'feedback';
  feedbackEl.innerHTML = '';

  if (q.type === 'fill') renderFill(q);
  else renderChoice(q);
}

function renderFill(q) {
  let html = q.question;
  q.blanks.forEach((b, i) => {
    html = html.replace(`{${i}}`,
      `<input type="text" class="blank-input" data-blank="${i}" placeholder="خالی ${toPersianNum(i + 1)}" autocomplete="off">`);
  });
  questionArea.innerHTML = `<div class="question fill-question">${html}</div>`;

  const inputs = questionArea.querySelectorAll('.blank-input');
  inputs.forEach((inp, idx) => {
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (idx < inputs.length - 1) inputs[idx + 1].focus();
        else checkFill();
      }
    });
  });
  setTimeout(() => inputs[0] && inputs[0].focus(), 100);

  actionBtn.textContent = 'بررسی پاسخ 🔍';
  actionBtn.className = 'btn';
  actionBtn.disabled = false;
  actionBtn.onclick = checkFill;
}

function checkFill() {
  if (answered) return;
  const q = currentQuestions[currentIndex];
  const inputs = questionArea.querySelectorAll('.blank-input');

  let allFilled = true;
  inputs.forEach(inp => { if (!inp.value.trim()) allFilled = false; });
  if (!allFilled) {
    feedbackEl.className = 'feedback show wrong';
    feedbackEl.innerHTML = '⚠️ لطفاً همه جاهای خالی را پر کنید.';
    return;
  }

  answered = true;
  let allCorrect = true;
  inputs.forEach((inp, i) => {
    const val = normalize(inp.value);
    const correct = q.blanks[i].answers.some(a => normalize(a) === val);
    inp.disabled = true;
    inp.classList.add(correct ? 'correct' : 'wrong');
    if (!correct) allCorrect = false;
  });

  const correctTexts = q.blanks.map((b, i) =>
    `خالی ${toPersianNum(i + 1)}: <b>${b.answers[0]}</b>`).join(' | ');

  if (allCorrect) {
    score++; scoreEl.textContent = toPersianNum(score);
    feedbackEl.className = 'feedback show correct';
    feedbackEl.innerHTML = `✅ <b>آفرین!</b> همه پاسخ‌ها درست است.<br><small>${q.hint || ''}</small>`;
  } else {
    feedbackEl.className = 'feedback show wrong';
    feedbackEl.innerHTML = `❌ <b>پاسخ نادرست!</b><br>پاسخ صحیح: ${correctTexts}<br><small>${q.hint || ''}</small>`;
  }

  userAnswers.push({ question: q, correct: allCorrect, type: 'fill' });

  actionBtn.textContent = currentIndex === currentQuestions.length - 1
    ? 'مشاهده نتیجه 🏁' : 'سؤال بعدی ←';
  actionBtn.onclick = nextQuestion;
  actionBtn.className = 'btn';
}

function renderChoice(q) {
  questionArea.innerHTML = `<div class="question">${q.question}</div><div class="options" id="optionsList"></div>`;
  const optionsList = document.getElementById('optionsList');
  q.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'option';
    btn.textContent = opt;
    btn.onclick = () => selectOption(i);
    optionsList.appendChild(btn);
  });
  actionBtn.textContent = currentIndex === currentQuestions.length - 1
    ? 'مشاهده نتیجه 🏁' : 'سؤال بعدی ←';
  actionBtn.disabled = true;
  actionBtn.onclick = nextQuestion;
  actionBtn.className = 'btn';
}

function selectOption(selectedIdx) {
  if (answered) return;
  answered = true;
  const q = currentQuestions[currentIndex];
  const allBtns = questionArea.querySelectorAll('.option');
  allBtns.forEach((b, i) => {
    b.disabled = true;
    if (i === q.answer) b.classList.add('correct');
    if (i === selectedIdx && i !== q.answer) b.classList.add('wrong');
  });
  const isCorrect = selectedIdx === q.answer;
  if (isCorrect) {
    score++; scoreEl.textContent = toPersianNum(score);
    feedbackEl.className = 'feedback show correct';
    feedbackEl.innerHTML = `✅ <b>آفرین!</b> پاسخ درست است.<br><small>${q.hint || ''}</small>`;
  } else {
    feedbackEl.className = 'feedback show wrong';
    feedbackEl.innerHTML = `❌ <b>پاسخ نادرست!</b> پاسخ صحیح: <b>${q.options[q.answer]}</b><br><small>${q.hint || ''}</small>`;
  }
  userAnswers.push({ question: q, correct: isCorrect, type: q.type });
  actionBtn.disabled = false;
}

function nextQuestion() {
  currentIndex++;
  if (currentIndex < currentQuestions.length) renderQuestion();
  else showResult();
}

// ============================================================
// نمایش نتیجه
// ============================================================
function showResult() {
  progressEl.style.width = '100%';
  quizBox.style.display = 'none';
  resultBox.style.display = 'block';
  resultBox.classList.add('show');

  const total = currentQuestions.length;
  const percent = Math.round((score / total) * 100);

  document.getElementById('finalScore').textContent = toPersianNum(percent) + '٪';
  document.getElementById('correctCount').textContent = toPersianNum(score);
  document.getElementById('totalCount').textContent = toPersianNum(total);

  const elapsedSeconds = quizStartTime
    ? Math.round((new Date() - quizStartTime) / 1000) : 0;
  document.getElementById('elapsedTime').textContent = formatDuration(elapsedSeconds);

  document.getElementById('scoreCircle').style.setProperty('--deg', (percent * 3.6) + 'deg');

  const msg = document.getElementById('msg');
  if (percent === 100)    msg.textContent = '🏆 عالی! نمره کامل گرفتی!';
  else if (percent >= 80) msg.textContent = '🌟 خیلی خوب بود!';
  else if (percent >= 60) msg.textContent = '👍 خوب بود، بازم تمرین کن.';
  else if (percent >= 40) msg.textContent = '📚 نیاز به مطالعه بیشتر داری.';
  else                    msg.textContent = '💪 ناامید نشو، دوباره تلاش کن!';

  const review = document.getElementById('review');
  let html = '<b style="color:#4a4a8a; display:block; margin-bottom:10px;">📋 مرور پاسخ‌ها:</b>';
  userAnswers.forEach((ua, i) => {
    const q = ua.question;
    let shortQ = q.question.replace(/\{\d+\}/g, '___');
    if (shortQ.length > 75) shortQ = shortQ.substring(0, 75) + '...';
    let detail = '';
    if (!ua.correct) {
      if (ua.type === 'fill') {
        const corrects = q.blanks.map((b, j) => `خالی ${toPersianNum(j + 1)}: ${b.answers[0]}`).join(' | ');
        detail = `<br><small>✅ پاسخ صحیح: ${corrects}</small>`;
      } else {
        detail = `<br><small>✅ پاسخ صحیح: ${q.options[q.answer]}</small>`;
      }
    }
    html += `<div class="review-item ${ua.correct ? 'ok' : 'fail'}">
      <b>${toPersianNum(i + 1)}.</b> ${shortQ}
      ${ua.correct ? ' <span style="color:#28a745">✅</span>' : ' <span style="color:#dc3545">❌</span>'}
      ${detail}
    </div>`;
  });
  review.innerHTML = html;

  // ذخیره نتیجه در localStorage (فقط یک بار)
  if (!currentResultSaved) {
    saveResult();
    currentResultSaved = true;
  }
}

// ============================================================
// ذخیره و بازیابی نتایج (localStorage)
// ============================================================
function saveResult() {
  try {
    const results = loadResults();
    const now = new Date();
    const total = currentQuestions.length;
    const percent = Math.round((score / total) * 100);
    const elapsedSeconds = quizStartTime
      ? Math.round((now - quizStartTime) / 1000) : 0;

    const result = {
      id: now.getTime(),
      name: (nameInput.value || '').trim() || 'دانش‌آموز',
      date: now.toLocaleDateString('fa-IR'),
      time: now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      lesson: currentLessonFilter,
      lessonLabel: LESSON_LABELS[currentLessonFilter] || 'همه دروس',
      section: currentSection,
      sectionLabel: SECTION_NAMES[currentSection] || 'همه سؤالات',
      score: score,
      total: total,
      percent: percent,
      duration: elapsedSeconds
    };

    results.unshift(result);
    if (results.length > HISTORY_MAX) results.length = HISTORY_MAX;
    localStorage.setItem(HISTORY_KEY, JSON.stringify(results));
  } catch (e) {
    console.warn('ذخیره نتایج ممکن نشد:', e);
  }
}

function loadResults() {
  try {
    const data = localStorage.getItem(HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

function updateHistoryCount() {
  const count = loadResults().length;
  const el = document.getElementById('historyCount');
  if (el) el.textContent = toPersianNum(count) + ' نتیجه';
}

// ============================================================
// نمایش تاریخچه
// ============================================================
function showHistory() {
  startBox.style.display = 'none';
  quizBox.style.display = 'none';
  resultBox.style.display = 'none';
  resultBox.classList.remove('show');
  historyBox.style.display = 'block';
  renderHistory();
}

function backFromHistory() {
  historyBox.style.display = 'none';
  startBox.style.display = 'block';
  updateCounts();
  updateHistoryCount();
}

function renderHistory() {
  const results = loadResults();
  const list = document.getElementById('historyList');

  if (!results.length) {
    list.innerHTML = '<div class="empty-history">📭 هنوز هیچ نتیجه‌ای ذخیره نشده است.<br><br>' +
      'پس از اتمام هر آزمون، نتیجه به‌طور خودکار اینجا ذخیره می‌شود.</div>';
    return;
  }

  list.innerHTML = results.map(r => {
    const rating = getRating(r.percent);
    const percentDisplay = r.percent;
    return `
      <div class="history-item">
        <div class="history-header">
          <span class="history-date">📅 ${r.date} — ${r.time}</span>
          <button class="history-delete" onclick="deleteResult(${r.id})" title="حذف">🗑️</button>
        </div>
        <div class="history-name">👤 ${escapeHtml(r.name)}</div>
        <div class="history-meta">📚 ${r.lessonLabel || 'نامشخص'} | ${r.sectionLabel || 'نامشخص'}</div>
        <div class="history-score">
          <span class="score-badge">${toPersianNum(percentDisplay)}٪</span>
          <span>${toPersianNum(r.score)} از ${toPersianNum(r.total)}</span>
          <span class="rating">${rating}</span>
        </div>
        <div class="history-duration">⏱️ ${formatDuration(r.duration)}</div>
      </div>
    `;
  }).join('');
}

function getRating(percent) {
  if (percent === 100) return '🏆 عالی';
  if (percent >= 80)   return '🌟 خیلی خوب';
  if (percent >= 60)   return '👍 خوب';
  if (percent >= 40)   return '📚 نیاز به تلاش';
  return '💪 ضعیف';
}

function deleteResult(id) {
  if (!confirm('این نتیجه حذف شود؟')) return;
  const results = loadResults().filter(r => r.id !== id);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(results));
  } catch (e) {}
  renderHistory();
  updateHistoryCount();
}

function clearHistory() {
  if (!confirm('همه نتایج حذف شوند؟ این عمل قابل بازگشت نیست.')) return;
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch (e) {}
  renderHistory();
  updateHistoryCount();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ============================================================
// دانلود کارنامه (TXT)
// ============================================================
function downloadReport() {
  const now = new Date();
  const persianDate = now.toLocaleDateString('fa-IR');
  const persianTime = now.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });

  const total = currentQuestions.length;
  const percent = Math.round((score / total) * 100);
  const elapsedSeconds = quizStartTime
    ? Math.round((now - quizStartTime) / 1000) : 0;

  const studentName = (nameInput.value || '').trim() || 'دانش‌آموز';
  const lessonName  = LESSON_LABELS[currentLessonFilter];
  const sectionName = SECTION_NAMES[currentSection];

  let rating = '';
  if (percent === 100)      rating = 'عالی — نمره کامل!';
  else if (percent >= 80)   rating = 'خیلی خوب';
  else if (percent >= 60)   rating = 'خوب';
  else if (percent >= 40)   rating = 'نیاز به مطالعه بیشتر';
  else                      rating = 'نیاز به مطالعه جدی';

  const eqLine  = '════════════════════════════════════════════════════';
  const subLine = '────────────────────────────────────────────────────';

  let report = '';
  report += eqLine + '\n';
  report += '           کارنامه آزمون فلسفه دوازدهم\n';
  report += eqLine + '\n\n';

  report += `نام دانش‌آموز: ${studentName}\n`;
  report += `تاریخ: ${persianDate}\n`;
  report += `ساعت: ${persianTime}\n`;
  report += `درس: ${lessonName}\n`;
  report += `بخش: ${sectionName}\n`;
  report += `مدت زمان آزمون: ${formatDuration(elapsedSeconds)}\n\n`;

  report += subLine + '\n';
  report += '                خلاصه نتایج\n';
  report += subLine + '\n\n';

  report += `تعداد کل سؤالات: ${toPersianNum(total)}\n`;
  report += `پاسخ‌های صحیح: ${toPersianNum(score)}\n`;
  report += `پاسخ‌های نادرست: ${toPersianNum(total - score)}\n`;
  report += `درصد موفقیت: ${toPersianNum(percent)}٪\n`;
  report += `ارزیابی کلی: ${rating}\n\n`;

  report += eqLine + '\n';
  report += '              جزئیات پاسخ‌ها\n';
  report += eqLine + '\n\n';

  userAnswers.forEach((ua, i) => {
    const q = ua.question;
    const questionText = q.question.replace(/\{\d+\}/g, '___');
    report += `${toPersianNum(i + 1)}. ${questionText}\n`;
    if (ua.type === 'fill') {
      const corrects = q.blanks.map(b => b.answers[0]).join(' | ');
      report += `   وضعیت: ${ua.correct ? '✅ صحیح' : '❌ نادرست'}\n`;
      if (!ua.correct) report += `   پاسخ صحیح: ${corrects}\n`;
    } else {
      report += `   وضعیت: ${ua.correct ? '✅ صحیح' : '❌ نادرست'}\n`;
      if (!ua.correct) report += `   پاسخ صحیح: ${q.options[q.answer]}\n`;
    }
    report += '\n';
  });

  report += eqLine + '\n';
  report += `         پایان کارنامه — ${persianDate} - ${persianTime}\n`;
  report += eqLine + '\n';

  // دانلود مطمئن
  const dateStr = now.getFullYear() + '-' +
                  String(now.getMonth() + 1).padStart(2, '0') + '-' +
                  String(now.getDate()).padStart(2, '0');
  const filename = `karname-falsafe-${dateStr}.txt`;

  const blob = new Blob(['\uFEFF' + report], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  a.rel = 'noopener';
  document.body.appendChild(a);
  try { a.click(); } catch (e) { console.error('Download error:', e); }
  setTimeout(() => {
    if (a.parentNode) a.parentNode.removeChild(a);
    URL.revokeObjectURL(url);
  }, 2000);
}

// ============================================================
// توابع کمکی
// ============================================================
function normalize(text) {
  return text.trim()
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/آ/g, 'ا').replace(/[أإ]/g, 'ا')
    .replace(/ة/g, 'ه').replace(/[ًٌٍَُِّْـ]/g, '')
    .replace(/[\u200c\u200f\u200e\u200b\t\s]/g, '')
    .toLowerCase();
}

function toPersianNum(n) {
  const persian = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  return String(n).split('').map(d => persian[+d] ?? d).join('');
}

function formatDuration(seconds) {
  if (seconds < 60) return `${toPersianNum(seconds)} ثانیه`;
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (minutes < 60) {
    return secs > 0
      ? `${toPersianNum(minutes)} دقیقه و ${toPersianNum(secs)} ثانیه`
      : `${toPersianNum(minutes)} دقیقه`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${toPersianNum(hours)} ساعت و ${toPersianNum(mins)} دقیقه`;
}

// راه‌اندازی اولیه
updateCounts();
updateHistoryCount();
