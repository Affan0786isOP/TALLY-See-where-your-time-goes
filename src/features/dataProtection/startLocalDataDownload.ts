type LocalData = {
  filename: string;
  text: string;
  mime: 'application/json;charset=utf-8' | 'text/plain;charset=utf-8';
};

/** Start one local download request from a user gesture, never a claimed save. */
export function startLocalDataDownload({ filename, text, mime }: LocalData): 'started' | 'failed' {
  let link: HTMLAnchorElement | undefined;
  let url: string | undefined;
  try {
    link = document.createElement('a');
    url = URL.createObjectURL(new Blob([text], { type: mime }));
    link.href = url;
    link.download = filename;
    link.hidden = true;
    document.body.append(link);
    link.click();
    return 'started';
  } catch {
    return 'failed';
  } finally {
    link?.remove();
    if (url) {
      const allocated = url;
      window.setTimeout(() => URL.revokeObjectURL(allocated), 30_000);
    }
  }
}
