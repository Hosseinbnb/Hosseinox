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
    ? Math.round((new Date() - quizStartTime) / 1000)
    : 0;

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
      if (!ua.correct) {
        report += `   پاسخ صحیح: ${corrects}\n`;
      }
    } else {
      report += `   وضعیت: ${ua.correct ? '✅ صحیح' : '❌ نادرست'}\n`;
      if (!ua.correct) {
        report += `   پاسخ صحیح: ${q.options[q.answer]}\n`;
      }
    }
    report += '\n';
  });

  report += eqLine + '\n';
  report += `         پایان کارنامه — ${persianDate} - ${persianTime}\n`;
  report += eqLine + '\n';

  // ===== FIX START =====

  // 1) نام فایل ASCII (بدون کاراکتر فارسی) برای سازگاری با همه مرورگرها و سیستمعامل‌ها
  const dateStr = now.getFullYear() + '-' +
                  String(now.getMonth() + 1).padStart(2, '0') + '-' +
                  String(now.getDate()).padStart(2, '0');
  const filename = `karname-falsafe-${dateStr}.txt`;

  // 2) ساخت Blob با UTF-8 BOM (برای نمایش صحیح در Notepad ویندوز)
  const blob = new Blob(['\uFEFF' + report], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  // 3) ساخت لینک و کلیک
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  a.rel = 'noopener';
  document.body.appendChild(a);

  try {
    a.click();
  } catch (e) {
    console.error('Download error:', e);
  }

  // 4) مهم: پاکسازی با تأخیر — وگرنه دانلود قبل از شروع لغو می‌شود!
  setTimeout(() => {
    if (a.parentNode) a.parentNode.removeChild(a);
    URL.revokeObjectURL(url);
  }, 2000);

  // ===== FIX END =====
}
