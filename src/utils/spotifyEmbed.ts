/** Spotify episode embed — tam oynatıcı (başlık + kontroller) */
export const SPOTIFY_EMBED_HEIGHT = 352;
export function normalizeSpotifyEmbedHtml(html: string): string {
  if (!html?.trim()) return html;

  let result = html
    .replace(/width="[^"]*"/gi, 'width="100%"')
    .replace(/height="[^"]*"/gi, `height="${SPOTIFY_EMBED_HEIGHT}"`)
    .replace(/width='[^']*'/gi, "width='100%'")
    .replace(/height='[^']*'/gi, `height='${SPOTIFY_EMBED_HEIGHT}'`);

  result = result.replace(
    /(<iframe[^>]*\sstyle=")([^"]*)(")/gi,
    (_match, open: string, style: string, close: string) => {
      const cleaned = style
        .replace(/width\s*:\s*[^;]+/gi, 'width:100%')
        .replace(/height\s*:\s*[^;]+/gi, `height:${SPOTIFY_EMBED_HEIGHT}px`);
      return `${open}${cleaned}${close}`;
    }
  );

  if (!/scrolling\s*=/i.test(result)) {
    result = result.replace(/<iframe/i, '<iframe scrolling="no"');
  }

  return result;
}
