'use client';

import { useEffect, useId, useState, type ChangeEvent, type ReactNode } from 'react';
import { Download, Eye, FileCheck2, Paperclip } from 'lucide-react';
import { useAccount } from '@/components/account/account-provider';
import type { PortfolioBrief } from '@/content/projects/portfolio-briefs';
import type { ActiveInterfaceLocale } from '@/lib/locale';
import { useLearningStore } from '@/stores/learning-store';

const MAX_SECTION_LENGTH = 12000;
const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024;

const ATTACHMENT_FORMATS = {
  'image/jpeg': ['image', 'jpg'],
  'image/png': ['image', 'png'],
  'image/webp': ['image', 'webp'],
  'image/gif': ['image', 'gif'],
  'image/avif': ['image', 'avif'],
  'audio/mpeg': ['audio', 'mp3'],
  'audio/wav': ['audio', 'wav'],
  'audio/x-wav': ['audio', 'wav'],
  'audio/mp4': ['audio', 'm4a'],
  'audio/ogg': ['audio', 'ogg'],
  'video/mp4': ['video', 'mp4'],
  'video/webm': ['video', 'webm'],
  'video/ogg': ['video', 'ogv'],
} as const;

type AttachmentMime = keyof typeof ATTACHMENT_FORMATS;
type Attachment = {
  file: File;
  type: AttachmentMime;
  url: string;
};

const COPY = {
  en: {
    loading: 'Loading project draft…',
    editor: 'Write your project',
    preview: 'Live preview',
    emptyPreview: 'Your sections appear here as you write.',
    upload: 'Attach a file (optional)',
    uploadHelp:
      'Image, audio or video up to 20 MB. It stays in this tab and travels with your ZIP.',
    describe: 'Attachment description or transcript',
    remove: 'Remove attachment',
    attachmentError: 'Choose a supported image, audio or video file between 1 byte and 20 MB.',
    review: 'Self-review',
    reviewHelp:
      'Check each criterion against your own work. Editing the project clears these checks.',
    reviewed: 'Checked by you',
    unchecked: 'Pending',
    saving: 'Preparing ZIP…',
    download: 'Download project ZIP',
    downloadError: 'Could not create the ZIP. Try again.',
    storageError:
      'Saved drafts are unavailable in this browser session. Download your work to keep it.',
  },
  ru: {
    loading: 'Загружаем черновик проекта…',
    editor: 'Напишите свой проект',
    preview: 'Предпросмотр',
    emptyPreview: 'Разделы появятся здесь по мере заполнения.',
    upload: 'Добавить файл по желанию',
    uploadHelp:
      'Изображение, аудио или видео до 20 МБ. Файл хранится в этой вкладке и попадёт в ZIP.',
    describe: 'Описание или расшифровка вложения',
    remove: 'Убрать вложение',
    attachmentError:
      'Выберите поддерживаемое изображение, аудио или видео размером от 1 байта до 20 МБ.',
    review: 'Самопроверка',
    reviewHelp: 'Сверьте критерии со своей работой. После изменения проекта отметки сбрасываются.',
    reviewed: 'Проверено вами',
    unchecked: 'Ожидает проверки',
    saving: 'Готовим ZIP…',
    download: 'Скачать ZIP проекта',
    downloadError: 'Не удалось создать ZIP. Повторите попытку.',
    storageError:
      'Сохранённые черновики недоступны в этой сессии браузера. Скачайте работу, чтобы её сохранить.',
  },
  tg: {
    loading: 'Draft-и лоиҳа бор мешавад…',
    editor: 'Лоиҳаи худро нависед',
    preview: 'Пешнамоиш',
    emptyPreview: 'Ҳангоми навиштан қисмҳо ин ҷо пайдо мешаванд.',
    upload: 'Файл илова кунед (ихтиёрӣ)',
    uploadHelp:
      'Тасвир, аудио ё видео то 20 МБ. Файл дар ҳамин вкладка мемонад ва ба ZIP дохил мешавад.',
    describe: 'Тавсиф ё матни замима',
    remove: 'Замимаро гиред',
    attachmentError: 'Тасвир, аудио ё видеои дастгиришавандаро аз 1 байт то 20 МБ интихоб кунед.',
    review: 'Худсанҷӣ',
    reviewHelp:
      'Ҳар шартро бо кори худ муқоиса кунед. Пас аз тағйири лоиҳа қайдҳо аз нав холӣ мешаванд.',
    reviewed: 'Худатон санҷидед',
    unchecked: 'Ҳанӯз санҷида нашудааст',
    saving: 'ZIP тайёр мешавад…',
    download: 'ZIP-и лоиҳаро гиред',
    downloadError: 'ZIP сохта нашуд. Боз кӯшиш кунед.',
    storageError:
      'Draft-и сабтшуда дар ин session дастрас нест. Барои нигоҳдорӣ корро download кунед.',
  },
} satisfies Record<ActiveInterfaceLocale, Record<string, string>>;

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

function describeAttachment(attachment: Attachment, description: string) {
  return description.trim() || attachment.file.name;
}

function attachmentPreview(attachment: Attachment, description: string): ReactNode {
  const [kind] = ATTACHMENT_FORMATS[attachment.type];
  const label = describeAttachment(attachment, description);
  if (kind === 'audio')
    return (
      <audio
        aria-label={label}
        className="max-w-full"
        controls
        preload="metadata"
        src={attachment.url}
      />
    );
  if (kind === 'video')
    return (
      <video
        aria-label={label}
        className="max-h-96 max-w-full rounded-lg"
        controls
        preload="metadata"
        src={attachment.url}
      />
    );
  // The object URL points to a local file rather than a remotely optimizable image.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt={label}
      className="max-h-96 max-w-full rounded-lg object-contain"
      src={attachment.url}
    />
  );
}

function attachmentHtml(attachment: Attachment, description: string) {
  const [kind, extension] = ATTACHMENT_FORMATS[attachment.type];
  const label = escapeHtml(describeAttachment(attachment, description));
  const source = 'media/attachment.' + extension;
  const player =
    kind === 'image'
      ? '<img src="' + source + '" alt="' + label + '">'
      : '<' +
        kind +
        ' src="' +
        source +
        '" controls preload="metadata" aria-label="' +
        label +
        '"></' +
        kind +
        '>';
  return '<figure>' + player + '<figcaption>' + label + '</figcaption></figure>';
}

function projectHtml(
  title: string,
  locale: ActiveInterfaceLocale,
  sections: { label: string; value: string }[],
  review: string[],
  checked: Set<number>,
  media: string,
) {
  const copy = COPY[locale];
  const renderedSections = sections.map(
    ({ label, value }) =>
      '<section><h2>' + escapeHtml(label) + '</h2><p>' + escapeHtml(value) + '</p></section>',
  );
  const reviewItems = review.map(
    (criterion, index) =>
      '<li><strong>' +
      escapeHtml(checked.has(index) ? copy.reviewed : copy.unchecked) +
      '</strong> — ' +
      escapeHtml(criterion) +
      '</li>',
  );
  return (
    '<!doctype html>\n<html lang="' +
    locale +
    '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src 'self' file:; media-src 'self' file:;\">" +
    '<title>' +
    escapeHtml(title) +
    '</title><style>' +
    'body{margin:0;background:#f5f7fc;color:#15213c;font:1rem/1.65 system-ui,sans-serif}' +
    'main{max-width:48rem;margin:auto;padding:clamp(1rem,5vw,4rem);overflow-wrap:anywhere}' +
    'h1,h2{line-height:1.15}h2{margin:0 0 .75rem}section{border-top:1px solid #bcc9e0;padding:1.25rem 0}' +
    'p,figcaption{white-space:pre-wrap;margin:0}figure{margin:1.5rem 0}figcaption{margin-top:.5rem}' +
    'img,video,audio{max-width:100%}li+li{margin-top:.6rem}</style></head><body><main><h1>' +
    escapeHtml(title) +
    '</h1>' +
    renderedSections.join('') +
    media +
    '<section><h2>' +
    escapeHtml(copy.review) +
    '</h2><ul>' +
    reviewItems.join('') +
    '</ul></section></main></body></html>'
  );
}

export function PortfolioFinal({ courseId, brief }: { courseId: string; brief: PortfolioBrief }) {
  const { user, loading } = useAccount();
  const ready = useLearningStore((state) => state.ready);
  const locale = useLearningStore((state) => state.language);

  if (!ready || loading) return <p role="status">{COPY[locale].loading}</p>;

  return (
    <PortfolioEditor
      key={JSON.stringify([user?.id, courseId])}
      courseId={courseId}
      brief={brief}
      locale={locale}
    />
  );
}

function PortfolioEditor({
  courseId,
  brief,
  locale,
}: {
  courseId: string;
  brief: PortfolioBrief;
  locale: ActiveInterfaceLocale;
}) {
  const copy = COPY[locale];
  const id = useId();
  const drafts = useLearningStore((state) => state.drafts);
  const saveDraft = useLearningStore((state) => state.saveDraft);
  const storageError = useLearningStore((state) => state.storageError);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [description, setDescription] = useState('');
  const [attachmentChecks, setAttachmentChecks] = useState<number[]>([]);
  const [attachmentError, setAttachmentError] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(false);
  const prefix = 'portfolio-final:' + courseId;
  const reviewKey = prefix + ':self-review';
  const sections = brief.fields.map((field) => {
    const draftKey = prefix + ':section:' + field.key;
    return {
      key: field.key,
      draftKey,
      label: field.label[locale],
      prompt: field.prompt[locale],
      value: drafts[draftKey] ?? '',
    };
  });
  const storedChecks = (drafts[reviewKey] ?? '').split(',').filter(Boolean).map(Number);
  const checked = new Set(attachment ? attachmentChecks : storedChecks);
  const criteria = brief.review.map((criterion) => criterion[locale]);
  const hasContent = sections.some((section) => section.value.trim()) || Boolean(attachment);
  const allSectionsFilled = sections.every((section) => section.value.trim());
  const title = brief.title[locale];
  const attachmentUrl = attachment?.url;

  useEffect(() => {
    if (!attachmentUrl) return;
    return () => URL.revokeObjectURL(attachmentUrl);
  }, [attachmentUrl]);

  function clearSelfReview() {
    if (storedChecks.length) saveDraft(reviewKey, '');
    if (attachmentChecks.length) setAttachmentChecks([]);
  }

  function changeAttachment(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (
      !Object.hasOwn(ATTACHMENT_FORMATS, file.type) ||
      file.size === 0 ||
      file.size > MAX_ATTACHMENT_BYTES
    ) {
      setAttachmentError(true);
      return;
    }

    const type = file.type as AttachmentMime;
    setAttachmentError(false);
    setAttachment({ file, type, url: URL.createObjectURL(file) });
    setDescription('');
    clearSelfReview();
  }

  async function downloadProject() {
    if (downloading || !hasContent) return;
    const accountStorage = useLearningStore.persist.getOptions().name;
    setDownloading(true);
    setDownloadError(false);
    try {
      const { default: JSZip } = await import('jszip');
      const archive = new JSZip();
      if (attachment) {
        const [, extension] = ATTACHMENT_FORMATS[attachment.type];
        archive.file('media/attachment.' + extension, await attachment.file.arrayBuffer());
      }
      archive.file(
        'index.html',
        projectHtml(
          title,
          locale,
          sections,
          criteria,
          checked,
          attachment ? attachmentHtml(attachment, description) : '',
        ),
      );
      const blob = await archive.generateAsync({ type: 'blob' });
      if (useLearningStore.persist.getOptions().name !== accountStorage) return;

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = courseId + '-portfolio.zip';
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch {
      setDownloadError(true);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <section aria-labelledby={id + '-editor'} className="min-w-0 space-y-7">
      {storageError && <p role="alert">{copy.storageError}</p>}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <h2 id={id + '-editor'} className="text-xl font-semibold">
            {copy.editor}
          </h2>
          {sections.map((section) => {
            const fieldId = id + '-' + section.key;
            return (
              <div key={section.key} className="space-y-2">
                <label className="block font-semibold" htmlFor={fieldId}>
                  {section.label}
                </label>
                <p id={fieldId + '-prompt'} className="muted text-sm leading-relaxed">
                  {section.prompt}
                </p>
                <textarea
                  id={fieldId}
                  aria-describedby={fieldId + '-prompt'}
                  className="input min-h-32 w-full resize-y"
                  maxLength={MAX_SECTION_LENGTH}
                  value={section.value}
                  onChange={(event) => {
                    saveDraft(section.draftKey, event.currentTarget.value);
                    clearSelfReview();
                  }}
                />
              </div>
            );
          })}

          <div className="space-y-2">
            <label
              htmlFor={id + '-attachment'}
              className="inline-flex items-center gap-2 font-semibold"
            >
              <Paperclip size={16} aria-hidden="true" /> {copy.upload}
            </label>
            <p id={id + '-attachment-help'} className="muted text-sm">
              {copy.uploadHelp}
            </p>
            <input
              id={id + '-attachment'}
              aria-describedby={id + '-attachment-help'}
              type="file"
              accept={Object.keys(ATTACHMENT_FORMATS).join(',')}
              className="input block w-full"
              onChange={changeAttachment}
            />
            {attachmentError && <p role="alert">{copy.attachmentError}</p>}
            {attachment && (
              <div className="space-y-2">
                <p className="break-all text-sm">{attachment.file.name}</p>
                <label className="block font-semibold" htmlFor={id + '-description'}>
                  {copy.describe}
                </label>
                <textarea
                  id={id + '-description'}
                  className="input w-full"
                  rows={3}
                  maxLength={MAX_SECTION_LENGTH}
                  value={description}
                  onChange={(event) => {
                    setDescription(event.currentTarget.value);
                    clearSelfReview();
                  }}
                />
                <button
                  type="button"
                  className="button"
                  onClick={() => {
                    setAttachment(null);
                    setDescription('');
                    setAttachmentError(false);
                    clearSelfReview();
                  }}
                >
                  {copy.remove}
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-5 lg:sticky lg:top-24">
          <section className="card min-w-0 space-y-5 p-5 sm:p-6" aria-labelledby={id + '-preview'}>
            <h2
              id={id + '-preview'}
              className="inline-flex items-center gap-2 text-xl font-semibold"
            >
              <Eye size={19} aria-hidden="true" /> {copy.preview}
            </h2>
            {!hasContent && <p className="muted">{copy.emptyPreview}</p>}
            {sections
              .filter((section) => section.value.trim())
              .map((section) => (
                <section
                  key={section.key}
                  aria-labelledby={id + '-preview-' + section.key}
                  className="space-y-2"
                >
                  <h3 id={id + '-preview-' + section.key} className="font-semibold">
                    {section.label}
                  </h3>
                  <p className="whitespace-pre-wrap break-words leading-relaxed">{section.value}</p>
                </section>
              ))}
            {attachment && (
              <figure className="min-w-0 space-y-2">
                {attachmentPreview(attachment, description)}
                <figcaption className="muted whitespace-pre-wrap break-words text-sm">
                  {describeAttachment(attachment, description)}
                </figcaption>
              </figure>
            )}
          </section>

          <fieldset className="card min-w-0 space-y-3 p-5 sm:p-6">
            <legend className="inline-flex items-center gap-2 font-semibold">
              <FileCheck2 size={18} aria-hidden="true" /> {copy.review}
            </legend>
            <p className="muted text-sm">{copy.reviewHelp}</p>
            {criteria.map((criterion, index) => (
              <label
                key={criterion}
                className="flex cursor-pointer items-start gap-2 text-sm leading-relaxed"
              >
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={checked.has(index)}
                  disabled={!allSectionsFilled}
                  onChange={(event) => {
                    const next = new Set(checked);
                    if (event.currentTarget.checked) next.add(index);
                    else next.delete(index);
                    if (attachment) setAttachmentChecks([...next]);
                    else saveDraft(reviewKey, [...next].join(','));
                  }}
                />
                <span>{criterion}</span>
              </label>
            ))}
          </fieldset>

          <button
            type="button"
            className="button primary inline-flex items-center gap-2"
            disabled={downloading || !hasContent}
            onClick={() => void downloadProject()}
          >
            <Download size={16} aria-hidden="true" />
            {downloading ? copy.saving : copy.download}
          </button>
          {downloadError && <p role="alert">{copy.downloadError}</p>}
        </div>
      </div>
    </section>
  );
}
