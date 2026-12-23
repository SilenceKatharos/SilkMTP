// Draws every image from data.json. No dependency.
//   node assets/build.mjs
// Writes <image>-<en|fr>-<light|dark>.svg next to this file, then checks that every page
// carries the same numbers and the same alternative texts as its images.
// Here: the front page (its animated demonstration: demo.mjs). The other pages: pages.mjs. Colours and shared strokes: kit.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { here, data, W, SMALL, THEMES, NB, dec, int, pct, esc, r1, MONO, text, svg, rule, web } from './kit.mjs';
import { PAGES } from './pages.mjs';
import { demo, demoAlt } from './demo.mjs';

const TEXT = {
  en: {
    tagline: 'The same AI, writing faster.',
    faster: 'faster', thanNone: 'than without MTP', thanMtp: 'than with its MTP',
    without: 'Without MTP', withMtp: 'With its MTP', withSilk: 'With SilkMTP',
    unit: 'Tokens per second (words or pieces of words)',
    promises: [['Faster', 'word after word'], ['Same model', 'same quality'], ['One setting', '--silk']],
    steps: [['The assistant guesses', 'The cat sleeps'], ['The large model checks', 'all at once'], ['The text moves on', 'The cat sleeps']],
    guess: ['on', 'the', 'roof'], fix: 'sofa', result: '3 words in one go, instead of 1',
    net: ['words', 'a light net', 'kept', 'chosen'], dot: (n) => `1 dot = ${n} words`, ready: 'measured',
  },
  fr: {
    tagline: 'La même IA, en plus rapide.',
    faster: 'plus vite', thanNone: 'que sans MTP', thanMtp: 'qu’avec son MTP',
    without: 'Sans MTP', withMtp: 'Avec son MTP', withSilk: 'Avec SilkMTP',
    unit: 'Tokens par seconde (mots ou morceaux de mots)',
    promises: [['Plus rapide', 'mot après mot'], ['Même modèle', 'même qualité'], ['Un seul réglage', '--silk']],
    steps: [['L’assistant propose', 'Le chat dort'], ['Le grand modèle vérifie', 'tout d’un coup'], ['Le texte avance', 'Le chat dort']],
    guess: ['sur', 'le', 'toit'], fix: 'canapé', result: '3 mots d’un coup, au lieu d’un seul',
    net: ['mots', 'un filet léger', 'gardés', 'choisi'], dot: (n) => `1 point = ${n} mots`, ready: 'mesuré',
  },
};

function banner(lang, c, alt) {
  return svg(212, alt, c, `<path d="${web(606, 106, [7, 13, 20, 27, 34, 41, 48, 55, 62, 69, 76, 84], 19, 17)}" fill="none" stroke="${c.ink}" stroke-width=".9"/>
${text(-2, 122, 'SilkMTP', { size: 92, fill: c.ink, weight: 700, spacing: -3 })}
${text(0, 174, TEXT[lang].tagline, { size: 30, fill: c.ink2 })}`);
}

// One group of bars per model, all on the same scale; what is null is left out.
const ROW = 42;
function results(lang, c, alt, models = data.models) {
  const FASTEST = Math.max(...models.flatMap((m) => Object.values(m.tokens_per_second)));
  const BAR_X = 188;
  const SCALE = ((FASTEST < 100 ? 412 : 392) - BAR_X) / FASTEST; // room for a third digit
  const t = TEXT[lang], out = [];
  let y = 0;
  for (const { name, tokens_per_second: s, gain_percent: g } of models) {
    const rows = [[s.without_mtp, t.without], [s.with_mtp, t.withMtp], [s.silkmtp, t.withSilk]].filter(([v]) => v !== null);
    const gains = [[g.against_without_mtp, t.thanNone], [g.against_with_mtp, t.thanMtp]].filter(([v]) => v !== null);
    out.push(rule(0, y + 1, W, y ? c.line : c.ink), text(0, y + 38, name, { size: 28, fill: c.ink, weight: 600 }));
    const top = y + 54;
    rows.forEach(([v, label], i) => {
      const mine = i === rows.length - 1, len = r1(v * SCALE), at = top + i * ROW;
      out.push(text(0, at + 30, label, { fill: mine ? c.ink : c.ink2, weight: mine ? 600 : 400 }),
        `<path d="M${BAR_X} ${at + 12}h${len}v19h-${len}z" fill="${mine ? c.accent : c.mute}"/>`,
        text(r1(BAR_X + len + 12), at + 32, dec(lang, v), { size: 29, fill: c.ink, weight: mine ? 700 : 400 }));
    });
    const end = top + rows.length * ROW;
    out.push(`<path d="M${BAR_X} ${top + 4}V${end - 2}" stroke="${c.ink}" stroke-width="1.5"/>`);
    gains.forEach(([v, than], i) => out.push(
      `<text x="500" y="${y + 41 + i * 80}" font-size="${SMALL}" fill="${c.ink}"><tspan font-size="38" font-weight="700" letter-spacing="-1">${pct(lang, v)}</tspan> ${t.faster}</text>`,
      text(500, y + 70 + i * 80, than, { fill: c.ink2 })));
    y = end + 22;
  }
  out.push(rule(0, y + 1, W, c.line), text(0, y + 36, t.unit, { fill: c.ink2 }));
  return svg(y + 48, alt, c, out.join('\n'));
}

function promises(lang, c, alt) {
  return svg(98, alt, c, TEXT[lang].promises.map(([a, b], i) => {
    const x = i * 240;
    return rule(x, 1, i < 2 ? 216 : 240, c.ink) + text(x, 44, a, { size: 28, fill: c.ink, weight: 600 })
      + text(x, 80, b, { fill: c.ink2, font: b.startsWith('--') ? MONO : undefined });
  }).join('\n'));
}

function how(lang, c, alt) {
  const t = TEXT[lang], xs = [[340, 104], [456, 104], [572, 148]], out = [];
  const word = (k, y, w, kind) => {
    const [x, wide] = xs[k], full = kind === 'new', mark = kind === 'ok' || kind === 'no';
    const box = full ? `<rect x="${x}" y="${y}" width="${wide}" height="44" fill="${c.accent}"/>`
      : `<rect x="${x + 0.75}" y="${y + 0.75}" width="${wide - 1.5}" height="42.5" fill="none" stroke="${kind === 'ok' ? c.ink : c.mute}" stroke-width="1.5"/>`;
    const label = text(mark ? x + 14 : x + wide / 2, y + 31, w, { size: 27, weight: full ? 600 : 400, fill: full ? c.on : kind === 'no' ? c.ink2 : c.ink, anchor: mark ? 'start' : 'middle' });
    const m = x + wide - 22;
    const sign = kind === 'ok' ? `<path d="M${m - 8} ${y + 23}l6 7l11 -14" fill="none" stroke="${c.accent}" stroke-width="3"/>`
      : kind === 'no' ? `<path d="M${m - 7} ${y + 15}l14 14M${m + 7} ${y + 15}l-14 14" fill="none" stroke="${c.ink2}" stroke-width="2.5"/>` : '';
    return box + label + sign;
  };
  t.steps.forEach(([title, side], i) => {
    const y = i * 122;
    out.push(rule(0, y + 1, W, c.line), text(0, y + 40, String(i + 1), { size: 28, fill: c.ink2 }), text(44, y + 40, title, { size: 28, weight: 600, fill: c.ink }),
      text(44, y + 86, side, { size: i === 1 ? SMALL : 27, fill: i === 1 ? c.ink2 : c.ink }),
      ...(i === 2 ? [t.guess[0], t.guess[1], t.fix] : t.guess).map((w, k) => word(k, y + 55, w, i === 0 ? 'guess' : i === 2 ? 'new' : k === 2 ? 'no' : 'ok')));
  });
  out.push(rule(0, 367, W, c.ink), text(44, 407, t.result, { size: 28, weight: 600, fill: c.ink }));
  return svg(420, alt, c, out.join('\n'));
}

function net(lang, c, alt) {
  const t = TEXT[lang], { vocabulary, kept, words_per_dot: per } = data.silkhead;
  const all = Math.round(vocabulary / per), left = Math.round(kept / per), cols = 27, gap = 7;
  let field = '';
  for (let i = 0; i < all; i++) field += `M${2 + (i % cols) * gap} ${20 + Math.floor(i / cols) * gap}h0`;
  const spots = [[0, 0], [-20, -22], [19, -17], [-17, 21], [21, 20], [0, -40], [0, 40], [-38, 0], [38, 0]].slice(0, left);
  const xs = [0, 236, 440, 600];
  const nums = [int(lang, vocabulary), 'SilkHead', (lang === 'fr' ? 'env.' + NB : '~') + int(lang, Math.round(kept / 1000) * 1000), '1'];
  return svg(304, alt, c, `<path d="${field}" stroke="${c.mute}" stroke-width="3.6" stroke-linecap="round"/>
<path d="${web(316, 97, [7, 14, 22, 30, 38, 46, 54, 62, 70], 15, 14)}" fill="none" stroke="${c.ink}" stroke-width="1.1"/>
<path d="M196 97H224M408 97H432M498 97H588" stroke="${c.mute}" stroke-width="1.5"/>
<g fill="${c.ink}">${spots.map(([x, y]) => `<circle cx="${465 + x}" cy="${97 + y}" r="4.5"/>`).join('')}</g>
<rect x="600" y="72" width="120" height="50" fill="${c.accent}"/>${text(660, 106, t.fix, { size: 27, weight: 600, fill: c.on, anchor: 'middle' })}
${xs.map((x, i) => text(x, 220, nums[i], { size: 28, weight: 600, fill: c.ink }) + text(x, 252, t.net[i], { fill: c.ink2 })).join('\n')}
${text(0, 294, t.dot(per), { fill: c.ink2 })}`);
}

function badge(name, lang, c, alt) {
  const s = TEXT[lang].ready, a = Math.round(name.length * 8.6) + 28, w = a + Math.round(s.length * 8.4) + 26;
  return svg(34, alt, c, `<path d="M.5 .5H${w - 0.5}V33.5H.5zM${a + 0.5} .5V33.5" fill="none" stroke="${c.mute}"/>`
    + text(a / 2, 22.5, name, { size: 15, weight: 600, fill: c.ink, anchor: 'middle' }) + text((a + w) / 2, 22.5, s, { size: 15, fill: c.ink2, anchor: 'middle' }), w);
}

function resultsAlt(lang, models = data.models) {
  const d = (v) => dec(lang, v), p = (v) => pct(lang, v).replace(NB, ' '), en = lang === 'en';
  const list = (all) => all.filter(([v]) => v !== null).map(([, words]) => words()).join(', ');
  return (en ? 'Bar chart, tokens per second. ' : 'Barres, tokens par seconde. ') + models.map(({ name, tokens_per_second: s, gain_percent: g }) =>
    `${name}${en ? ':' : ' :'} ${list([
      [s.without_mtp, () => `${d(s.without_mtp)} ${en ? 'without MTP' : 'sans MTP'}`],
      [s.with_mtp, () => `${d(s.with_mtp)} ${en ? 'with its MTP' : 'avec son MTP'}`],
      [s.silkmtp, () => `${d(s.silkmtp)} ${en ? 'with SilkMTP' : 'avec SilkMTP'}`]])}${en ? '; ' : ' ; '}${list([
      [g.against_without_mtp, () => `${p(g.against_without_mtp)} ${en ? 'faster than without MTP' : 'plus vite que sans MTP'}`],
      [g.against_with_mtp, () => `${p(g.against_with_mtp)} ${en ? 'faster than with its MTP' : 'plus vite qu’avec son MTP'}`]])}.`).join(' ');
}
const alts = (lang) => {
  const { vocabulary, kept } = data.silkhead, v = int(lang, vocabulary).replace(NB, ' '), k = int(lang, Math.round(kept / 1000) * 1000).replace(NB, ' ');
  return lang === 'en' ? {
    banner: 'SilkMTP. The same AI, writing faster.', demo: demoAlt(lang), results: resultsAlt(lang),
    promises: `Faster, word after word. Same model, same quality. One setting: --silk.`,
    how: 'Example. The text says: The cat sleeps. The assistant guesses: on, the, roof. The large model checks all three at once, keeps the first two and replaces roof with sofa. Three words in one go, instead of one.',
    net: `${v} words go through SilkHead, a light net. About ${k} are kept, then one is chosen.`,
    ...Object.fromEntries(data.models.map((m) => [`badge-${m.id}`, `${m.name}: measured`])),
  } : {
    banner: 'SilkMTP. La même IA, en plus rapide.', demo: demoAlt(lang), results: resultsAlt(lang),
    promises: `Plus rapide, mot après mot. Même modèle, même qualité. Un seul réglage : --silk.`,
    how: 'Exemple. Le texte dit : Le chat dort. L’assistant propose : sur, le, toit. Le grand modèle vérifie les trois d’un coup, garde les deux premiers et remplace toit par canapé. Trois mots d’un coup, au lieu d’un seul.',
    net: `${v} mots passent dans SilkHead, un filet léger. Environ ${k} sont gardés, puis un seul est choisi.`,
    ...Object.fromEntries(data.models.map((m) => [`badge-${m.id}`, `${m.name} : mesuré`])),
  };
};
const DRAW = {
  banner, demo, promises, how, net,
  ...Object.fromEntries(data.models.map((m) => [`badge-${m.id}`, (...a) => badge(m.name, ...a)])),
};

// The bars of the front page open the benchmarks too, where the gains are given with one more
// digit; the page of a model shows its own bars alone.
PAGES.results = { page: 'docs/benchmarks.md', rounded: true, alt: resultsAlt, draw: (lang, c, alt) => results(lang, c, alt) };
for (const m of data.models) PAGES[`results-${m.id}`] = {
  page: `models/${m.id}.md`, alt: (lang) => resultsAlt(lang, [m]), draw: (lang, c, alt) => results(lang, c, alt, [m]),
};

// A gain must match its two speeds. It may differ a little: it is an average over the prompts.
// The margin is 2.5 points, not 1: on Mistral 5 Nano the gain is an average of per-prompt gains
// (and the SilkMTP speed an average of two runs), which is not the ratio of the two mean speeds.
for (const m of data.models) {
  const s = m.tokens_per_second, g = m.gain_percent;
  for (const [ref, gain] of [[s.without_mtp, g.against_without_mtp], [s.with_mtp, g.against_with_mtp]]) {
    if ((ref === null) !== (gain === null)) throw new Error(`${m.name}: a speed and its gain must be filled in together`);
    if (ref !== null && Math.abs((s.silkmtp / ref - 1) * 100 - gain) > 2.5) throw new Error(`${m.name}: gain ${gain} does not match ${s.silkmtp} / ${ref}`);
  }
}

let files = 0, problems = 0;
for (const lang of ['en', 'fr']) {
  const alt = alts(lang);
  for (const [name, draw] of Object.entries(DRAW)) for (const [theme, c] of Object.entries(THEMES)) {
    writeFileSync(new URL(`${name}-${lang}-${theme}.svg`, here), draw(lang, c, alt[name]));
    files++;
  }
  const path = lang === 'en' ? '../README.md' : '../fr/README.md';
  const page = readFileSync(new URL(path, here), 'utf8').replaceAll(NB, ' '), prose = page.replace(/alt="[^"]*"/g, '');
  const wanted = Object.values(alt).map((a) => `alt="${esc(a)}"`);
  for (const m of data.models) for (const v of Object.values(m.gain_percent)) if (v !== null) {
    const p = pct(lang, v).replace(NB, ' ');
    if (!prose.includes(p)) { problems++; console.log(`${path.slice(3)}: the text no longer says ${p} (${m.name})`); }
  }
  const best = Math.max(...data.models.flatMap((m) => Object.values(m.gain_percent)));
  const upTo = `${lang === 'en' ? 'up to' : 'jusqu’à'} ${pct(lang, best).replace(NB, ' ')}`;
  if (!prose.includes(upTo)) { problems++; console.log(`${path.slice(3)}: the title should say "${upTo}"`); }
  for (const w of wanted) if (!page.includes(w)) { problems++; console.log(`${path.slice(3)}: missing ${w}`); }
}

// The other pages: every number drawn must be written in the page, outside comments and
// alternative texts, and the alternative text must be there word for word.
const plain = (s) => s.replaceAll(NB, ' ').replaceAll('&#160;', ' ');
const numbers = (lang, s) => s.match(lang === 'fr' ? /\d+(?: \d{3})*(?:,\d+)?/g : /\d+(?:,\d{3})*(?:\.\d+)?/g) ?? [];
for (const [name, { page: file, frPage, draw, alt: words, langs = ['en', 'fr'], rounded }] of Object.entries(PAGES)) for (const lang of langs) {
  const alt = words(lang);
  let drawn = '';
  for (const [theme, c] of Object.entries(THEMES)) {
    drawn = draw(lang, c, alt);
    writeFileSync(new URL(`${name}-${lang}-${theme}.svg`, here), drawn);
    files++;
  }
  if (!file) continue; // the small sign: on every page, no number
  const path = lang === 'fr' ? frPage ?? `fr/${file}` : file, page = plain(readFileSync(new URL(`../${path}`, here), 'utf8'));
  const prose = new Set(numbers(lang, page.replace(/<!--[\s\S]*?-->/g, '').replace(/alt="[^"]*"/g, '').replace(/\]\([^)]*\)/g, ']')));
  // Left aside: the step numbers 1, 2, 3 in the margin
  const legend = String(data.silkhead.words_per_dot); // "1 dot = 400 words" is not a result
  for (const n of new Set([...drawn.replace(/<text x="0"[^>]*>\d<\/text>/g, '').matchAll(/<text[^>]*>(.*?)<\/text>/g)].flatMap(([, t]) => numbers(lang, plain(t.replace(/<[^>]*>/g, ''))))))
    if (n !== legend && !prose.has(n) && !(rounded && [...prose].some((p) => String(Math.round(p.replace(',', '.'))) === n))) { problems++; console.log(`${path}: the text no longer says ${n} (image ${name})`); }
  if (!page.includes(`alt="${esc(alt)}"`)) { problems++; console.log(`${path}: missing alt="${esc(alt)}"`); }
  if (!page.includes(`${name}-${lang}-light.svg`) || !page.includes(`${name}-${lang}-dark.svg`)) { problems++; console.log(`${path}: does not show ${name}-${lang}`); }
}
console.log(`${files} images written, ${problems} line(s) to fix in the pages`);
process.exitCode = problems ? 1 : 0;
