// Shared by every image: colours, number formats, and the few strokes they are all made of.
import { readFileSync } from 'node:fs';

export const here = new URL('./', import.meta.url);
export const data = JSON.parse(readFileSync(new URL('data.json', here), 'utf8'));
export const W = 720;
export const SMALL = 25; // smallest text: still 11 px once the image is shrunk to a phone

// Ink and greys on the page itself (no background). One accent, kept for SilkMTP.
export const THEMES = {
  light: { ink: '#1a1a1a', ink2: '#5e5e5e', mute: '#8a8a8a', line: '#c9c9c9', accent: '#1f5a43', on: '#ffffff' },
  dark: { ink: '#ebebe8', ink2: '#a2a29e', mute: '#686864', line: '#43464b', accent: '#66ab8b', on: '#0d1117' },
};

export const NB = ' ';
export const dec = (lang, v) => (lang === 'fr' ? v.toFixed(1).replace('.', ',') : v.toFixed(1));
export const int = (lang, v) => String(v).replace(/\B(?=(\d{3})+$)/g, lang === 'fr' ? NB : ',');
export const pct = (lang, v) => Math.round(v) + (lang === 'fr' ? NB + '%' : '%');
export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export const r1 = (v) => Math.round(v * 10) / 10;

export const FONT = '-apple-system,BlinkMacSystemFont,&quot;Segoe UI&quot;,&quot;Noto Sans&quot;,Helvetica,Arial,sans-serif';
export const MONO = 'ui-monospace,SFMono-Regular,Menlo,Consolas,&quot;Liberation Mono&quot;,monospace';
export const text = (x, y, s, { size = SMALL, fill, weight = 400, anchor = 'start', font, spacing } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${weight !== 400 ? ` font-weight="${weight}"` : ''}${anchor !== 'start' ? ` text-anchor="${anchor}"` : ''}${font ? ` font-family="${font}"` : ''}${spacing ? ` letter-spacing="${spacing}"` : ''}>${esc(s)}</text>`;
export const svg = (h, title, c, body, w = W) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(title)}" font-family="${FONT}">\n<title>${esc(title)}</title>\n${body}\n</svg>\n`;
export const rule = (x, y, w, color, thick = 1.5) => `<path d="M${x} ${y}h${w}" stroke="${color}" stroke-width="${thick}"/>`;

// A spider's web drawn like an engraving: uneven spokes, fine threads that sag towards
// the centre, and every third spoke running on to hold the web.
export function web(cx, cy, radii, spokes, hold) {
  const at = (a, r) => [r1(cx + Math.cos(a) * r), r1(cy + Math.sin(a) * r)];
  const angles = Array.from({ length: spokes }, (_, i) => ((i + 0.22 * Math.sin(i * 2.4)) / spokes) * 2 * Math.PI + 0.2);
  const wob = (r, j, k) => r * (1 + 0.035 * Math.sin((j % spokes) * 1.9 + k * 0.5));
  const last = radii.length - 1;
  const lines = angles.map((a, i) => `M${cx} ${cy}L${at(a, wob(radii[last], i, last) + (i % 3 ? 0 : hold)).join(' ')}`).join('');
  const rings = radii.map((r, k) => angles.map((a, i) => {
    const b = i + 1 < spokes ? angles[i + 1] : angles[0] + 2 * Math.PI;
    return `${i ? '' : `M${at(a, wob(r, i, k)).join(' ')}`}Q${at((a + b) / 2, r * 0.9).join(' ')} ${at(b, wob(r, i + 1, k)).join(' ')}`;
  }).join('')).join('');
  return lines + rings;
}
