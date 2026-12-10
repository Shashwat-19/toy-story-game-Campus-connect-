export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  ta.remove();
  if (!ok) throw new Error('Copy is not available here');
}

export type ShareOutcome = 'shared' | 'copied' | 'cancelled';

/** Shares the card image where the browser allows files, otherwise the link, otherwise copies the link. */
export async function shareCard(opts: { png: Blob | null; filename: string; url: string; title: string; text: string }): Promise<ShareOutcome> {
  try {
    if (opts.png && typeof File !== 'undefined') {
      const file = new File([opts.png], opts.filename, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: opts.title, text: `${opts.text} ${opts.url}` });
        return 'shared';
      }
    }
    if (navigator.share) {
      await navigator.share({ title: opts.title, text: opts.text, url: opts.url });
      return 'shared';
    }
  } catch (e) {
    if ((e as { name?: string }).name === 'AbortError') return 'cancelled';
  }
  await copyText(opts.url);
  return 'copied';
}
