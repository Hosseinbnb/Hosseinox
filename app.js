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

const startBox     = document.getElementById('startBox');
const quizBox      = document.getElementById('quizBox');
const resultBox    = document.getElementById('resultBox');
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

// ============================================================
// منوی همبرگری انتخاب درس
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

  // به‌روزرسانی علامت تیک
  document.querySelectorAll('.lesson-menu-item').forEach(item => {
    item.classList.toggle('active', item.dataset.lesson === lesson);
  });

  // به‌روزرسانی برچسب دکمه
  document.getElementById('currentLessonLabel').textContent =
    LESSON_LABELS[lesson] || 'همه دروس';

  closeLessonMenu();
  updateCounts();
}

// بستن منو با کلیک بیرون از آن
document.addEventListener('click', (e) => {
  const selector = document.querySelector('.lesson-selector');
  if (selector && !selector.contains(e.target)) {
    closeLessonMenu();
  }
});

// بستن منو با کلید Escape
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

  startBox.style.display = 'none';
  quizBox.style.display = 'block';
  resultBox.classList.remove('show');
  resultBox.style.display = 'none';

  sectionTitle.textContent = SECTION_NAMES[type];
  totalEl.textContent = toPersianNum(currentQuestions.length);
  scoreEl.textContent = toPersianNum(0);

  renderQuestion();
}

function backToMenu() {
  quizBox.style.display = 'none';
  resultBox.style.display = 'none';
  startBox.style.display = 'block';
  updateCounts();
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
    score++;
    scoreEl.textContent = toPersianNum(score);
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
  questionArea.innerHTML = `
    <div class="question">${q.question}</div>
    <div class="options" id="optionsList"></div>
  `;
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
    score++;
    scoreEl.textContent = toPersianNum(score);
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
        const corrects = q.blanks.map((b, j) =>
          `خالی ${toPersianNum(j + 1)}: ${b.answers[0]}`).join(' | ');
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

// راه‌اندازی اولیه
updateCounts();
