// shared/utils/open-file.ts: shows or saves a file that was fetched with the sign-in token. BROWSER only.
import { ApiError } from "@/shared/api/api-error";

/** How long the temporary address of a file is kept, so the new tab or the download can read it. */
const KEEP_MS = 60_000;

const addressOf = (file: Blob) => {
  const url = URL.createObjectURL(file);
  setTimeout(() => URL.revokeObjectURL(url), KEEP_MS);
  return url;
};

/** Opens a printable page in a new tab. The tab is opened at once, on the click, or the browser would block it. */
export async function openPage(load: () => Promise<Blob>) {
  const tab = window.open("", "_blank");
  if (!tab) throw new ApiError(0, "Your browser blocked the new tab. Allow pop-ups for this site and try again.");
  tab.opener = null;
  try {
    const html = await (await load()).text();
    // The page is shown as part of this site, where the sign-in is stored, so its scripts are switched off.
    const guard = `<meta http-equiv="Content-Security-Policy" content="script-src 'none'">`;
    const safe = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (head) => head + guard) : guard + html;
    tab.location.replace(addressOf(new Blob([safe], { type: "text/html;charset=utf-8" })));
  } catch (e) {
    tab.close();
    throw e;
  }
}

/** Saves a file to the device under `name`. */
export async function saveFile(load: () => Promise<Blob>, name: string) {
  const link = document.createElement("a");
  link.href = addressOf(await load());
  link.download = name;
  link.click();
}
