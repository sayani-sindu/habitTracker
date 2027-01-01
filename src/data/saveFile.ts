/**
 * Gives a file to the user. On a phone this opens the share sheet, where it can be saved to
 * Files, because downloads are unreliable in Home Screen apps. Returns false if they cancel.
 */
export async function saveFile(name: string, contents: string): Promise<boolean> {
  const file = new File([contents], name, { type: 'application/json' });
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      // Sharing was refused, so fall back to a download.
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
