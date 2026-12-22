// The animated demonstration of the front page: the same text written at the three speeds
// measured on Qwen4, all slowed down by the same whole number. Plain CSS inside the SVG, so it
// runs in an <img>. Without animation (reduced motion, or a reader that does not animate), the
// image shows its final state: everything written.
import { data, W, SMALL, NB, dec, esc, pct, text, svg, rule } from './kit.mjs';

const m = data.models.find((x) => x.id === 'qwen4');
const FASTEST_ENDS = 5; // seconds, about: sets the slowdown
const PAUSE = 3; // seconds, once the last one has finished
const TEXT = {
  en: {
    lines: ['The cat sleeps on the sofa. When the sun moves,', 'it opens one eye, gets up, walks to the warm', 'spot by the window, and goes back to sleep.'],
    names: ['Without MTP', 'With its MTP', 'With SilkMTP'], unit: 'tokens/s', faster: 'faster', than: ['than without MTP', 'than with its MTP'],
    slow: (n) => [`Slowed down ${n} times.`, 'Same text, average measured speeds.', 'Illustration, not a recording: 1 word = 1 token.'],
  },
  fr: {
    lines: ['Le chat dort sur le canapé. Quand le soleil', 'tourne, il ouvre un œil, se lève, va au chaud', 'près de la fenêtre, et se rendort tout de suite.'],
    names: ['Sans MTP', 'Avec son MTP', 'Avec SilkMTP'], unit: 'tokens/s', faster: 'plus vite', than: ['que sans MTP', 'qu’avec son MTP'],
    slow: (n) => [`Ralenti ${n} fois.`, 'Même texte, vitesses moyennes mesurées.', 'Illustration, pas un enregistrement : 1 mot = 1 token.'],
  },
};
// When each word appears, in seconds. Without MTP: one by one. With an assistant: by groups whose
// average size is the measured one, each group appearing when its last word is due. So what is
// written never runs ahead of the measured speed, and catches up with it at every group.
export function timing(lang) {
  const words = TEXT[lang].lines.join(' ').split(' ').length, s = m.tokens_per_second, r = m.tokens_per_round;
  const slow = Math.round((FASTEST_ENDS * s.silkmtp) / words);
  const runs = [[s.without_mtp, 1], [s.with_mtp, r.with_mtp], [s.silkmtp, r.silkmtp]].map(([speed, size]) => {
    const rounds = Math.round(words / size), ends = Array.from({ length: rounds }, (_, i) => Math.floor(((i + 1) * words) / rounds));
    return { speed, ends, at: ends.map((n) => (n * slow) / speed), end: (words * slow) / speed };
  });
  return { words, slow, runs, loop: Math.max(...runs.map((x) => x.end)) + PAUSE };
}
export function demo(lang, c, alt) {
  const t = TEXT[lang], { slow, runs, loop } = timing(lang), css = [], out = [];
  const p = (s) => `${+((s / loop) * 100).toFixed(4)}%`;
  const appear = (name, s) => css.push(`@keyframes ${name}{0%{fill-opacity:0;stroke-opacity:0}${p(s)}{fill-opacity:1;stroke-opacity:1}100%{fill-opacity:1;stroke-opacity:1}}.${name}{animation:${name} ${+loop.toFixed(4)}s step-end infinite}`);
  out.push(rule(0, 1, W, c.ink), text(0, 38, m.name, { size: 28, fill: c.ink, weight: 600 }));
  let y = 54;
  runs.forEach(({ speed, ends, at, end }, k) => {
    const id = 'abc'[k], mine = k === 2, ink = mine ? c.accent : c.mute;
    out.push(k ? '' : rule(0, y + 1, W, c.line), text(0, y + 38, t.names[k], { fill: mine ? c.ink : c.ink2, weight: mine ? 600 : 400 }),
      `<text x="${W - 34}" y="${y + 38}" font-size="${SMALL}" fill="${c.ink2}" text-anchor="end"><tspan font-size="29" font-weight="${mine ? 700 : 400}" fill="${c.ink}">${dec(lang, speed)}</tspan> ${t.unit}</text>`,
      `<path class="${id}z" d="M${W - 20} ${y + 29}l6 7l11 -14" fill="none" stroke="${mine ? c.accent : c.ink2}" stroke-width="3"/>`);
    // One <text> per line and one <tspan> per group: the browser spaces the words with its own font
    let n = 0, g = 0;
    t.lines.forEach((line, i) => {
      const parts = [];
      for (const word of line.split(' ')) {
        while (n >= ends[g]) g++;
        if (parts.at(-1)?.g !== g) parts.push({ g, words: [] });
        parts.at(-1).words.push(word);
        n++;
      }
      out.push(`<text x="0" y="${y + 80 + i * 36}" font-size="27" fill="${c.ink}">${parts.map((q) => `<tspan class="${id}${q.g}" data-n="${q.words.length}">${esc(q.words.join(' '))}</tspan>`).join(' ')}</text>`);
    });
    at.forEach((s, i) => appear(`${id}${i}`, s));
    appear(`${id}z`, end);
    // The thread under each text grows at the measured speed, without steps
    out.push(rule(0, y + 173, W, c.line), `<path class="${id}t" d="M0 ${y + 173}h${W}" pathLength="1" stroke-dasharray="1 1" stroke="${ink}" stroke-width="5"/>`);
    css.push(`@keyframes ${id}t{0%{stroke-dashoffset:1}${p(end)}{stroke-dashoffset:0}100%{stroke-dashoffset:0}}.${id}t{animation:${id}t ${+loop.toFixed(4)}s linear infinite}`);
    y += 192;
  });
  const g = m.gain_percent;
  [[g.against_without_mtp, t.than[0]], [g.against_with_mtp, t.than[1]]].forEach(([v, than], i) => {
    out.push(`<text class="cz" x="${i * 372}" y="${y + 28}" font-size="${SMALL}" fill="${c.ink}"><tspan font-size="38" font-weight="700" letter-spacing="-1">${pct(lang, v)}</tspan> ${t.faster}</text>`,
      `<text class="cz" x="${i * 372}" y="${y + 58}" font-size="${SMALL}" fill="${c.ink2}">${than}</text>`);
  });
  y += 80;
  out.push(rule(0, y + 1, W, c.line), ...t.slow(slow).map((s, i) => text(0, y + 36 + i * 32, s, { fill: i ? c.ink2 : c.ink, weight: i ? 400 : 600 })));
  return svg(y + 112, alt, c, `<style>@media (prefers-reduced-motion:no-preference){${css.join('')}}</style>\n${out.join('\n')}`);
}
export function demoAlt(lang) {
  const { slow } = timing(lang), s = m.tokens_per_second, g = m.gain_percent, d = (v) => dec(lang, v), p = (v) => pct(lang, v).replace(NB, ' ');
  return lang === 'en'
    ? `Animated illustration, slowed down ${slow} times, not a recording. ${m.name} writes the same short text three times, at the average speeds we measured: ${d(s.without_mtp)} tokens per second without MTP, ${d(s.with_mtp)} with its MTP, ${d(s.silkmtp)} with SilkMTP. SilkMTP finishes first: ${p(g.against_without_mtp)} faster than without MTP, ${p(g.against_with_mtp)} faster than with its MTP.`
    : `Illustration animée, ralentie ${slow} fois, pas un enregistrement. ${m.name} écrit trois fois le même petit texte, aux vitesses moyennes mesurées : ${d(s.without_mtp)} tokens par seconde sans MTP, ${d(s.with_mtp)} avec son MTP, ${d(s.silkmtp)} avec SilkMTP. SilkMTP finit le premier : ${p(g.against_without_mtp)} plus vite que sans MTP, ${p(g.against_with_mtp)} plus vite qu’avec son MTP.`;
}
