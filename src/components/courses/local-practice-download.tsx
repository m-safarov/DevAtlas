'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import type { ActiveInterfaceLocale } from '@/lib/locale';

const pythonDays = [2, 5, 6, 7, 8, 12, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 28, 29];
const copy = {
  en: { download: 'Download my code and tests', run: 'Unzip, edit the file and run', retry: 'Download failed. Try again.' },
  ru: { download: 'Скачать мой код и тесты', run: 'Распакуйте архив, отредактируйте файл и запустите', retry: 'Не удалось скачать. Попробуйте ещё раз.' },
  tg: { download: 'Боргирии код ва санҷишҳо', run: 'Бойгониро кушоед, файлро таҳрир кунед ва ин фармонро иҷро кунед', retry: 'Боргирӣ нашуд. Аз нав кӯшиш кунед.' },
};

export function LocalPracticeDownload({ courseId, day, locale, code, task }: {
  courseId: string;
  day?: number;
  locale: ActiveInterfaceLocale;
  code: string;
  task: string;
}) {
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const python = courseId === 'python';
  const php = courseId === 'php';
  if (!day || !(python && pythonDays.includes(day) || php && day >= 3 && day <= 29 && day !== 26)) return null;

  const ext = php ? 'php' : 'py';
  const filename = php && day === 13 ? 'fees.php' : 'answer.' + ext;
  const command = (php ? 'php' : 'python') + ' check.' + ext + ' ' + day;
  const labels = copy[locale];
  async function download() {
    setLoading(true);
    setFailed(false);
    try {
      const [{ default: JSZip }, response] = await Promise.all([
        import('jszip'), fetch('/course-checks/' + courseId + '.txt'),
      ]);
      if (!response.ok) throw new Error('Checker unavailable');
      const zip = new JSZip();
      zip.file(filename, code.trim() ? code : php ? '<?php\n\n' : '# ' + filename + '\n');
      zip.file('check.' + ext, await response.text());
      zip.file('TASK.txt', task + '\n\n' + labels.run + '\n' + filename + '\n' + command + '\n');
      const url = URL.createObjectURL(await zip.generateAsync({ type: 'blob' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = courseId + '-day-' + day + '.zip';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="my-3 space-y-2">
      <button type="button" className="button subtle" onClick={download} disabled={loading}>
        <Download size={16} aria-hidden="true" /> {labels.download}
      </button>
      <p className="text-sm text-muted-foreground">{labels.run} · <code>{filename}</code> · <code>{command}</code></p>
      {failed && <p role="alert">{labels.retry}</p>}
    </div>
  );
}
