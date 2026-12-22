// The images of the other pages: one entry each in PAGES, with its page, its alternative
// text and its drawing. Every number comes from data.json. build.mjs writes and checks them.
import { data, W, SMALL, NB, int, r1, MONO, text, svg, rule, web } from './kit.mjs';

const model = (id) => data.models.find((m) => m.id === id);
const fix = (lang, v, digits) => (lang === 'fr' ? v.toFixed(digits).replace('.', ',') : v.toFixed(digits));
const plain = (lang, v) => (lang === 'fr' ? String(v).replace('.', ',') : String(v)); // as many digits as needed
const unit = (lang, v, u) => v + NB + (lang === 'fr' ? u.replace('MB', 'Mo').replace('GB', 'Go') : u);
const percent = (lang, v) => v + (lang === 'fr' ? NB + '%' : '%');
const say = (s) => s.replaceAll(NB, ' ');

// Strokes shared by the drawings
const big = (x, y, s, fill, anchor) => text(x, y, s, { size: 38, weight: 700, fill, spacing: -1, anchor });
const head = (x, y, s, fill) => text(x, y, s, { size: 28, weight: 600, fill });
const bar = (x, y, len, fill, tall = 19) => `<path d="M${x} ${y}h${r1(len)}v${tall}h-${r1(len)}z" fill="${fill}"/>`;
const axis = (x, y1, y2, c) => `<path d="M${x} ${y1}V${y2}" stroke="${c.ink}" stroke-width="1.5"/>`;
const arrow = (x, y, len, c) => `<path d="M${x} ${y}h${len}m-8 -7l8 7l-8 7" fill="none" stroke="${c.ink2}" stroke-width="2"/>`;
const tick = (x, y, c) => `<path d="M${x - 8} ${y}l6 7l11 -14" fill="none" stroke="${c.accent}" stroke-width="3"/>`;
const cross = (x, y, c) => `<path d="M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14" fill="none" stroke="${c.ink2}" stroke-width="2.5"/>`;
// A word in a box: 'new' = what stays (accent), 'ink' = said by the large model, 'no' = refused.
function box(x, y, w, s, kind, c) {
  const full = kind === 'new';
  return (full ? `<rect x="${x}" y="${y}" width="${w}" height="44" fill="${c.accent}"/>`
    : `<rect x="${x + 0.75}" y="${y + 0.75}" width="${w - 1.5}" height="42.5" fill="none" stroke="${kind === 'ink' ? c.ink : c.mute}" stroke-width="1.5"/>`)
    + (kind === 'no' ? text(x + 14, y + 31, s, { size: 27, fill: c.ink2 }) + cross(x + w - 22, y + 22, c)
      : text(x + w / 2, y + 31, s, { size: 27, weight: full ? 600 : 400, fill: full ? c.on : c.ink, anchor: 'middle' }));
}
const step = (y, n, title, c) => rule(0, y + 1, W, c.line) + text(0, y + 40, String(n), { size: 28, fill: c.ink2 }) + head(44, y + 40, title, c.ink);

// The small sign at the top of every page
const brand = (lang, c, alt) => svg(56, alt, c,
  `<path d="${web(28, 28, [5, 10, 15, 20], 11, 5)}" fill="none" stroke="${c.ink}"/>${text(66, 39, 'SilkMTP', { size: 32, weight: 700, spacing: -1, fill: c.ink })}`, 210);

// --- SilkHead ---
const SORT = {
  en: { t: ['Quick sort', 'Close look', 'Guessed word'], words: 'words', cand: 'candidates', read: 'read', said: 'The cat sat on the', word: 'mat', dot: (n) => `1 dot = ${n} words` },
  fr: { t: ['Tri éclair', 'Examen de près', 'Mot deviné'], words: 'mots', cand: 'candidats', read: 'lus', said: 'Le chat dort sur le', word: 'canapé', dot: (n) => `1 point = ${n} mots` },
};
function sort(lang, c, alt) {
  const t = SORT[lang], s = data.silkhead, cols = 53, gap = 7.1, x0 = 346;
  const spot = (i) => [r1(x0 + (i % cols) * gap), r1(30 + Math.floor(i / cols) * gap)];
  const all = Math.round(s.vocabulary / s.words_per_dot), left = Math.round(s.kept / s.words_per_dot);
  const kept = [119, 516, 300, 88, 402, 200, 350, 460, 240].slice(0, left).map(spot);
  const field = Array.from({ length: all }, (_, i) => `M${spot(i).join(' ')}h0`).join('');
  const dots = (dy) => `<g fill="${c.ink}">${kept.map(([x, y]) => `<circle cx="${x}" cy="${r1(y + dy)}" r="5"/>`).join('')}</g>`;
  const lines = (y, a, b) => text(44, y + 76, a, { fill: c.ink }) + text(44, y + 108, b, { fill: c.ink2 });
  return svg(406, alt, c, [
    step(0, 1, t.t[0], c), lines(0, `${int(lang, s.vocabulary)} ${t.words}`, `${unit(lang, s.quick_sort_mb, 'MB')} ${t.read}`),
    `<path d="${field}" stroke="${c.mute}" stroke-width="3.6" stroke-linecap="round"/>`, dots(0),
    step(130, 2, t.t[1], c), lines(130, `${int(lang, s.kept)} ${t.cand}`, `${unit(lang, s.close_look_mb, 'MB')} ${t.read}`), dots(130),
    step(260, 3, t.t[2], c), text(44, 336, t.said, { size: 27, fill: c.ink }), box(572, 303, 148, t.word, 'new', c),
    rule(0, 361, W, c.ink), text(0, 398, t.dot(s.words_per_dot), { fill: c.ink2 }),
  ].join('\n'));
}
const READ = {
  en: { full: 'Full vocabulary', about: 'about ', foot: 'Read in the word table for each guess' },
  fr: { full: 'Dictionnaire complet', about: 'environ ', foot: 'Lu dans le tableau des mots à chaque devinette' },
};
function read(lang, c, alt) {
  const t = READ[lang], X = 268, all = data.models.filter((m) => m.mb_read_per_guess), out = [];
  const scale = 330 / Math.max(...all.map((m) => m.mb_read_per_guess.full));
  let y = 0;
  for (const { name, mb_read_per_guess: r } of all) {
    out.push(rule(0, y + 1, W, y ? c.line : c.ink), head(0, y + 38, name, c.ink));
    [[r.full, t.full, ''], [r.silkhead, 'SilkHead', r.about ? t.about : '']].forEach(([v, label, about], i) => {
      const at = y + 54 + i * 42;
      out.push(text(0, at + 30, label, { fill: i ? c.ink : c.ink2, weight: i ? 600 : 400 }), bar(X, at + 12, v * scale, i ? c.accent : c.mute),
        text(r1(X + v * scale + 12), at + 32, about + unit(lang, plain(lang, v), 'MB'), { size: 29, fill: c.ink, weight: i ? 700 : 400 }));
    });
    out.push(axis(X, y + 58, y + 136, c));
    y += 160;
  }
  out.push(rule(0, y + 1, W, c.line), text(0, y + 36, t.foot, { fill: c.ink2 }));
  return svg(y + 48, alt, c, out.join('\n'));
}

// --- A better trained assistant ---
const LEARN = {
  en: { t: ['The large model answers', 'We note its choices', 'The assistant learns to do the same'], said: 'In order to', note: (n) => `the ${n} best, at each word`, good: 'understand', bad: 'see', same: 'Same size, same cost', ex: 'Invented example' },
  fr: { t: ['Le grand modèle répond', 'On note ses choix', 'L’assistant apprend à faire pareil'], said: 'Afin de mieux', note: (n) => `les ${n} meilleurs, à chaque mot`, good: 'comprendre', bad: 'saisir', same: 'Même taille, même coût', ex: 'Exemple inventé' },
};
function learn(lang, c, alt) {
  const t = LEARN[lang], said = (y) => text(44, y + 86, t.said, { size: 27, fill: c.ink });
  return svg(420, alt, c, [
    step(0, 1, t.t[0], c), said(0), box(540, 55, 180, t.good, 'ink', c),
    step(122, 2, t.t[1], c), text(44, 208, t.note(data.pages.retrained.choices_recorded), { fill: c.ink2 }),
    text(556, 172, t.good, { fill: c.ink, anchor: 'end' }), bar(570, 155, 150, c.mute),
    text(556, 208, t.bad, { fill: c.ink, anchor: 'end' }), bar(570, 191, 16, c.mute), axis(570, 148, 217, c),
    step(244, 3, t.t[2], c), said(244), box(358, 299, 130, t.bad, 'no', c), arrow(500, 321, 28, c), box(540, 299, 180, t.good, 'new', c),
    rule(0, 367, W, c.ink), head(44, 407, t.same, c.ink), text(W, 407, t.ex, { fill: c.ink2, anchor: 'end' }),
  ].join('\n'));
}
const SCORE = {
  en: { title: 'First guess right', a: 'Original', b: 'Retrained', points: 'points', foot: (n) => `Test: ${n} answers, read once` },
  fr: { title: 'Première devinette juste', a: 'D’origine', b: 'Mieux formé', points: 'points', foot: (n) => `Test : ${n} réponses, lu une fois` },
};
function score(lang, c, alt) {
  const t = SCORE[lang], r = data.pages.retrained, X = 180, k = 2.8, v = r.first_guess_right_percent, out = [rule(0, 1, W, c.ink), head(0, 38, t.title, c.ink)];
  [[v.original, t.a], [v.retrained, t.b]].forEach(([p, label], i) => {
    const at = 54 + i * 42;
    out.push(text(0, at + 30, label, { fill: i ? c.ink : c.ink2, weight: i ? 600 : 400 }), bar(X, at + 12, p * k, i ? c.accent : c.mute),
      `<path d="M${r1(X + p * k)} ${at + 12.75}H${X + 100 * k}v17.5H${r1(X + p * k)}" fill="none" stroke="${c.mute}" stroke-width="1.5"/>`,
      text(X + 100 * k + 12, at + 32, percent(lang, fix(lang, p, 1)), { size: 29, fill: c.ink, weight: i ? 700 : 400 }));
  });
  out.push(axis(X, 58, 136, c), big(W, 92, '+' + fix(lang, r.difference_points, 2), c.ink, 'end'), text(W, 124, t.points, { fill: c.ink2, anchor: 'end' }),
    rule(0, 159, W, c.line), text(0, 194, t.foot(r.test_answers), { fill: c.ink2 }));
  return svg(206, alt, c, out.join('\n'));
}

// --- Knowing when to stop ---
const STAIRS = {
  en: { title: 'Chance that all guesses so far are right', n: ['1st', '2nd', '3rd', '4th', '5th'], go: 'go on', stop: 'stop', line: 'the bar', ex: 'Invented chances' },
  fr: { title: 'Chance que toutes les devinettes soient justes', n: ['1re', '2e', '3e', '4e', '5e'], go: 'continuer', stop: 's’arrêter', line: 'la barre', ex: 'Chances inventées' },
};
const stop = data.pages.stop, limit = (stop.words_per_second / 1000) * stop.cost_ms;
const soFar = stop.invented_chances.map((_, i, all) => all.slice(0, i + 1).reduce((a, b) => a * b, 1));
function stairs(lang, c, alt) {
  const t = STAIRS[lang], base = 330, k = 250, slot = 146, wide = 60, out = [rule(0, 1, W, c.ink), head(0, 38, t.title, c.ink)], at = r1(base - limit * k);
  soFar.forEach((p, i) => {
    const x = 28 + i * slot, on = p >= limit, mid = x + wide / 2, top = r1(base - p * k);
    out.push(`<path d="M${x} ${base}V${top}h${wide}V${base}z" fill="${on ? c.accent : c.mute}"/>`,
      text(mid, on ? top - 12 : at - 14, fix(lang, p, 2), { size: 29, weight: on ? 400 : 700, fill: c.ink, anchor: 'middle' }),
      `<path d="M${x} ${at}h${wide}" stroke="${on ? c.on : c.ink}" stroke-width="2"/>`, `<path d="M${x + wide} ${at}h${slot - wide}" stroke="${c.ink}" stroke-width="2"/>`,
      text(mid, base + 34, t.n[i], { fill: c.ink2, anchor: 'middle' }), text(mid, base + 66, on ? t.go : t.stop, { fill: c.ink, weight: on ? 400 : 600, anchor: 'middle' }));
  });
  const end = 28 + soFar.length * slot;
  out.push(rule(0, base, end - slot + wide + 28, c.ink), `<path d="M0 ${at}h28" stroke="${c.ink}" stroke-width="2"/>`, head(end + 12, at + 9, fix(lang, limit, 2), c.ink), text(end + 12, at + 40, t.line, { fill: c.ink2 }),
    rule(0, base + 89, W, c.line), text(0, base + 124, t.ex, { fill: c.ink2 }));
  return svg(base + 136, alt, c, out.join('\n'));
}
const KINDS = {
  en: { reasoning: 'reasoning', prose: 'prose, conversation', other_languages: 'other languages', code: 'code', maths: 'mathematics', json: 'JSON, structures', tools: 'tool calls', title: 'Words guessed each time', foot: 'Averages, without error margins' },
  fr: { reasoning: 'réflexion', prose: 'prose, conversation', other_languages: 'autres langues', code: 'code', maths: 'mathématiques', json: 'JSON, structures', tools: 'appels d’outil', title: 'Mots devinés à chaque fois', foot: 'Moyennes, sans marge d’erreur' },
};
function lengths(lang, c, alt) {
  const t = KINDS[lang], all = Object.entries(data.pages.words_guessed), X = 252, k = 390 / Math.max(...all.map(([, v]) => v));
  const end = 54 + all.length * 38;
  return svg(end + 62, alt, c, [rule(0, 1, W, c.ink), head(0, 38, t.title, c.ink),
    ...all.map(([id, v], i) => text(0, 84 + i * 38, t[id], { fill: c.ink }) + bar(X, 66 + i * 38, v * k, c.accent) + text(r1(X + v * k + 12), 86 + i * 38, fix(lang, v, 1), { size: 29, fill: c.ink })),
    axis(X, 58, end + 2, c), rule(0, end + 15, W, c.line), text(0, end + 50, t.foot, { fill: c.ink2 })].join('\n'));
}

// --- A lighter assistant ---
const ROUND = {
  en: { title: 'only whole numbers allowed', a: 'Plain rounding', b: 'Guided rounding', carry: 'error passed on', res: 'result', err: 'error', ex: 'Toy example' },
  fr: { title: 'seuls les entiers sont permis', a: 'Arrondi simple', b: 'Arrondi guidé', carry: 'erreur transmise', res: 'résultat', err: 'erreur', ex: 'Exemple jouet' },
};
const [first, second] = data.pages.rounding.numbers;
const rounded = [Math.round(first) + Math.round(second), Math.round(first) + Math.round(second + first - Math.round(first))];
function rounding(lang, c, alt) {
  const t = ROUND[lang], f = (v) => fix(lang, v, 1), sum = first + second, X = 482, L = 214;
  const out = [rule(0, 1, W, c.ink), `<text x="0" y="38" font-size="${SMALL}" fill="${c.ink2}"><tspan font-size="28" font-weight="600" fill="${c.ink}">${f(first)} + ${f(second)} = ${f(sum)}</tspan>, ${t.title}</text>`];
  [t.a, t.b].forEach((name, i) => {
    const y = 58 + i * 158, mine = i === 1, r = rounded[i], line = y + 88, at = (v) => r1(X + v * L), b = mine ? 'new' : 'ink';
    out.push(rule(0, y + 1, W, c.line), head(0, y + 40, name, c.ink),
      box(0, y + 62, 66, f(first), '', c), arrow(74, y + 84, 24, c), box(106, y + 62, 48, String(Math.round(first)), b, c),
      box(mine ? 196 : 270, y + 62, mine ? 140 : 66, mine ? `${f(second)} + ${f(first)}` : f(second), '', c), arrow(344, y + 84, 24, c),
      box(376, y + 62, 48, String(mine ? Math.round(second + first) : Math.round(second)), b, c));
    if (mine) out.push(`<path d="M130 ${y + 110}v14h176v-9m-7 7l7 -8l7 8" fill="none" stroke="${c.accent}" stroke-width="2"/>`, text(218, y + 152, t.carry, { fill: c.ink, anchor: 'middle' }));
    out.push(`<text x="${W}" y="${y + 40}" font-size="${SMALL}" fill="${c.ink2}" text-anchor="end">${t.res} ${r}, <tspan fill="${c.ink}" font-weight="700">${t.err} ${f(Math.abs(sum - r))}</tspan></text>`,
      rule(X, line, L, c.mute), `<path d="M${X} ${line - 7}v14M${X + L} ${line - 7}v14" stroke="${c.mute}" stroke-width="1.5"/>`,
      `<path d="M${at(Math.min(sum, r))} ${line}H${at(Math.max(sum, r))}" stroke="${mine ? c.accent : c.mute}" stroke-width="7"/>`,
      `<path d="M${at(sum)} ${line - 15}v30" stroke="${c.ink}" stroke-width="3"/>`, `<circle cx="${at(r)}" cy="${line}" r="9" fill="${mine ? c.accent : c.mute}"/>`,
      text(X, line + 40, '0', { fill: c.ink2, anchor: 'middle' }), text(at(sum), line + 40, f(sum), { fill: c.ink, anchor: 'middle' }), text(X + L, line + 40, '1', { fill: c.ink2, anchor: 'middle' }));
  });
  out.push(rule(0, 387, W, c.line), text(0, 422, t.ex, { fill: c.ink2 }));
  return svg(434, alt, c, out.join('\n'));
}

// --- An assistant that hesitates like the model ---
const DRAW2 = {
  en: { t: ['The large model draws at random', 'The assistant always says “big”', 'The assistant draws the same way'], a: 'big', b: 'large', ok: 'accepted', no: 'refused', ex: 'Ideal case: both agree perfectly' },
  fr: { t: ['Le grand modèle tire au sort', 'L’assistant dit toujours « grand »', 'L’assistant tire au sort pareil'], a: 'grand', b: 'vaste', ok: 'accepté', no: 'refusé', ex: 'Cas idéal : accord parfait sur les chances' },
};
function draws(lang, c, alt) {
  const t = DRAW2[lang], { big: p, large: q } = data.pages.draws, L = 520, cut = L * p / 100;
  const block = (x, y, w, s, kind) => (kind === 'yes' ? `<rect x="${x}" y="${y}" width="${w}" height="44" fill="${c.accent}"/>`
    : `<rect x="${x + 0.75}" y="${y + 0.75}" width="${w - 1.5}" height="42.5" fill="none" stroke="${kind === 'no' ? c.mute : c.ink}" stroke-width="1.5"/>`)
    + text(x + 14, y + 31, s, { size: 27, weight: kind === 'yes' ? 600 : 400, fill: { yes: c.on, no: c.ink2, ink: c.ink }[kind] }) + (kind === 'no' ? cross(x + w - 24, y + 22, c) : '');
  const rows = [ // [left part, right part, share accepted]
    [[`${t.a} ${percent(lang, p)}`, 'ink'], [`${t.b} ${percent(lang, q)}`, 'ink']],
    [[t.a, 'yes'], [t.no, 'no'], p],
    [[t.a, 'yes'], [t.b, 'yes'], p + q],
  ];
  return svg(400, alt, c, rows.map(([left, right, share], i) => {
    const y = i * 118, top = y + 56;
    return rule(0, y + 1, W, i ? c.line : c.ink) + head(0, y + 40, t.t[i], c.ink) + block(0, top, cut - 3, ...left) + block(cut + 3, top, L - cut - 3, ...right)
      + (share ? big(W, top + 12, percent(lang, share), c.ink, 'end') + text(W, top + 41, t.ok, { fill: c.ink2, anchor: 'end' }) : '');
  }).join('\n') + rule(0, 353, W, c.line) + text(0, 388, t.ex, { fill: c.ink2 }));
}

// --- Several requests at once ---
const TRIPS = {
  en: { t: ['Before', 'Now'], trip: (n) => `trip ${n}`, one: 'one trip', avg: () => 'trips on average', foot: '1 square = 1 guessed word' },
  fr: { t: ['Avant', 'Maintenant'], trip: (n) => `voyage ${n}`, one: 'un voyage', avg: (v) => (v < 2 ? 'voyage en moyenne' : 'voyages en moyenne'), foot: '1 carré = 1 mot deviné' },
};
function trips(lang, c, alt) {
  const t = TRIPS[lang], d = data.pages.trips, out = [];
  // Requests next to each other leave together only when they have the same number of words
  [[d.lengths, d.before], [d.lengths.map(() => d.common_example), d.after]].forEach(([sizes, average], side) => {
    const x = side * 384, w = 336;
    out.push(rule(x, 1, w, c.ink), head(x, 38, t.t[side], c.ink));
    let from = 0, n = 0;
    sizes.forEach((size, i) => {
      const y = 62 + i * 42;
      out.push(text(x, y + 25, 'ABCDEFGH'[i], { fill: c.ink2 }), `<path d="${Array.from({ length: size }, (_, j) => `M${x + 38 + j * 36} ${y + 2}h28v28h-28z`).join('')}" fill="${side ? c.accent : c.mute}"/>`);
      if (sizes[i + 1] !== size) {
        const a = 62 + from * 42 + 2, b = y + 30;
        out.push(`<path d="M${x + 158} ${a + 0.75}h12V${b - 0.75}h-12" fill="none" stroke="${c.ink}" stroke-width="1.5"/>`, text(x + 184, (a + b) / 2 + 9, new Set(sizes).size === 1 ? t.one : t.trip(++n), { fill: c.ink }));
        from = i + 1;
      }
    });
    out.push(`<text x="${x}" y="280" font-size="${SMALL}" fill="${c.ink2}"><tspan font-size="38" font-weight="700" letter-spacing="-1" fill="${c.ink}">${fix(lang, average, 2)}</tspan> ${t.avg(average)}</text>`);
  });
  out.push(rule(0, 303, W, c.line), text(0, 338, t.foot, { fill: c.ink2 }));
  return svg(350, alt, c, out.join('\n'));
}
const FOUR = {
  en: { title: 'Four requests at once', none: 'No assistant', without: 'Without MTP', before: 'Before', with_mtp: 'Official MTP', after: 'After', and: 'and', foot: 'Total tokens per second, two runs each' },
  fr: { title: 'Quatre demandes en même temps', none: 'Sans assistant', without: 'Sans MTP', before: 'Avant', with_mtp: 'MTP officiel', after: 'Après', and: 'et', foot: 'Tokens par seconde au total, deux passages' },
};
const fourRows = (lang, m) => {
  const t = FOUR[lang], f = m.four_requests;
  return f.before ? [[f.none, t.none], [f.before, t.before], [f.silkmtp, t.after]] : [[f.none, t.without], [f.with_mtp, t.with_mtp], [f.silkmtp, 'SilkMTP']];
};
const four = (id) => (lang, c, alt) => {
  const t = FOUR[lang], rows = fourRows(lang, model(id)), X = 200, k = 262 / Math.max(...rows.flatMap(([v]) => v)), out = [rule(0, 1, W, c.ink), head(0, 38, t.title, c.ink)];
  rows.forEach(([v, label], i) => {
    const y = 60 + i * 50, mine = i === rows.length - 1;
    out.push(text(0, y + 26, label, { fill: mine ? c.ink : c.ink2, weight: mine ? 600 : 400 }), ...v.map((one, j) => bar(X, y + 4 + j * 15, one * k, mine ? c.accent : c.mute, 12)),
      text(r1(X + Math.max(...v) * k + 12), y + 28, v.map((one) => fix(lang, one, 1)).join(` ${t.and} `), { size: 29, fill: c.ink, weight: mine ? 700 : 400 }));
  });
  const end = 60 + rows.length * 50;
  out.push(axis(X, 58, end - 9, c), rule(0, end + 9, W, c.line), text(0, end + 44, t.foot, { fill: c.ink2 }));
  return svg(end + 56, alt, c, out.join('\n'));
};

// --- An engine that wastes less ---
const ENGINE = {
  en: { t: ['Before', 'Now'], rows: [['The plan', 'redone each time', 'kept'], ['Catching up', 'full computation', 'memory only'], ['The list', (n) => `${n} boxes`, (n) => `${n} words`]], dot: (n) => `1 dot = ${n} words` },
  fr: { t: ['Avant', 'Maintenant'], rows: [['Le plan', 'refait à chaque fois', 'gardé'], ['La mise à jour', 'calcul entier', 'mémoire seule'], ['La liste', (n) => `${n} cases`, (n) => `${n} mots`]], dot: (n) => `1 point = ${n} mots` },
};
function engine(lang, c, alt) {
  const t = ENGINE[lang], s = data.silkhead, A = 216, B = 486, top = 54;
  const sheet = (x, y, color) => `<path d="M${x + 1} ${y + 1}h32v42h-32zM${x + 8} ${y + 12}h18M${x + 8} ${y + 22}h18M${x + 8} ${y + 32}h11" fill="none" stroke="${color}" stroke-width="2"/>`;
  const cell = (x, y, full, color) => (full ? `<rect x="${x}" y="${y}" width="34" height="30" fill="${color}"/>` : `<rect x="${x + 0.75}" y="${y + 0.75}" width="32.5" height="28.5" fill="none" stroke="${c.mute}" stroke-width="1.5"/>`);
  const cols = 30, spot = (x, i) => [r1(x + 2 + (i % cols) * 7), r1(top + 280 + Math.floor(i / cols) * 7)];
  const all = Math.round(s.vocabulary / s.words_per_dot), kept = [64, 540, 318, 170, 437].slice(0, Math.round(s.kept / s.words_per_dot));
  const row = (y, i, a, b) => rule(0, y + 1, W, c.line) + head(0, y + 40, t.rows[i][0], c.ink) + text(A, y + 40, a, { fill: c.ink2 }) + text(B, y + 40, b, { fill: c.ink, weight: 600 });
  return svg(top + 474, alt, c, [
    rule(0, 1, W, c.ink), text(A, 38, t.t[0], { size: 28, weight: 600, fill: c.ink }), text(B, 38, t.t[1], { size: 28, weight: 600, fill: c.ink }),
    row(top, 0, t.rows[0][1], t.rows[0][2]), ...[0, 1, 2, 3].map((i) => sheet(A + i * 46, top + 58, c.mute)), sheet(B, top + 58, c.accent),
    row(top + 116, 1, t.rows[1][1], t.rows[1][2]), ...[0, 1, 2, 3, 4].map((i) => cell(A + i * 38, top + 174, true, c.mute) + cell(B + i * 38, top + 174, i === 0, c.accent)),
    row(top + 220, 2, t.rows[2][1](int(lang, s.vocabulary)), t.rows[2][2](int(lang, s.kept))),
    `<path d="${Array.from({ length: all }, (_, i) => `M${spot(A, i).join(' ')}h0`).join('')}" stroke="${c.mute}" stroke-width="3.6" stroke-linecap="round"/><g fill="${c.accent}">${kept.map((i) => spot(B, i)).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}</g>`,
    rule(0, top + 427, W, c.line), text(0, top + 462, t.dot(s.words_per_dot), { fill: c.ink2 }),
  ].join('\n'));
}

// --- Tolerance ---
const TOL = {
  en: { title: 'Chance given by the large model', w: ['“big”', '“large”', '“purple”'], first: 'first choice', ok: 'kept', no: 'refused', line: (p) => `a third of the first choice: ${p}`, ex: 'Invented example' },
  fr: { title: 'Chance donnée par le grand modèle', w: ['« grand »', '« vaste »', '« violet »'], first: 'premier choix', ok: 'gardé', no: 'refusé', line: (p) => `un tiers du premier choix : ${p}`, ex: 'Exemple inventé' },
};
const tol = data.pages.tolerance, third = tol.chances_percent[0] / tol.one_part_in;
function tolerance(lang, c, alt) {
  const t = TOL[lang], X = 140, k = 6.6, at = r1(X + third * k), out = [rule(0, 1, W, c.ink), head(0, 38, t.title, c.ink)];
  tol.chances_percent.forEach((p, i) => {
    const y = 62 + i * 46, ok = p >= third, x = r1(X + p * k);
    out.push(text(0, y + 30, t.w[i], { size: 27, fill: c.ink }), bar(X, y + 11, p * k, i && ok ? c.accent : c.mute), text(x + 12, y + 32, percent(lang, p), { size: 29, fill: c.ink, weight: i ? 700 : 400 }),
      i ? (ok ? tick(556, y + 22, c) : cross(556, y + 21, c)) + text(580, y + 30, ok ? t.ok : t.no, { size: 27, weight: 600, fill: c.ink }) : text(546, y + 30, t.first, { fill: c.ink2 }),
      p >= third ? `<path d="M${at} ${y + 11}v19" stroke="${c.on}" stroke-width="2"/>` : '');
  });
  const end = 62 + tol.chances_percent.length * 46, gaps = tol.chances_percent.map((p, i) => (i ? 62 + i * 46 - 16 : 58)).map((y, i) => (tol.chances_percent[i] >= third ? `M${at} ${y}V${62 + i * 46 + 11}` : '')).join('');
  const last = tol.chances_percent.findIndex((p) => p < third);
  out.push(axis(X, 62, end - 6, c), `<path d="${gaps}M${at} ${62 + last * 46 - 16}V${end + 8}h14" fill="none" stroke="${c.ink}" stroke-width="2"/>`, text(at + 22, end + 17, t.line(percent(lang, third)), { fill: c.ink }),
    rule(0, end + 35, W, c.line), text(0, end + 70, t.ex, { fill: c.ink2 }));
  return svg(end + 82, alt, c, out.join('\n'));
}

// --- Benchmarks: speed by type of text ---
const TYPES = {
  en: { title: 'Qwen4, by type of text', a: 'Without MTP', b: 'With SilkMTP', english: 'English', code: 'Code', other_languages: 'Other languages', reasoning: 'With reasoning', foot: 'Tokens per second. These types overlap.' },
  fr: { title: 'Qwen4, par type de texte', a: 'Sans MTP', b: 'Avec SilkMTP', english: 'Anglais', code: 'Code', other_languages: 'Autres langues', reasoning: 'Avec réflexion', foot: 'Tokens par seconde. Ces types se recoupent.' },
};
function types(lang, c, alt) {
  const t = TYPES[lang], all = Object.entries(data.pages.by_text), X = 210, k = 430 / Math.max(...all.flatMap(([, v]) => Object.values(v))), out = [rule(0, 1, W, c.ink), head(0, 38, t.title, c.ink)];
  out.push(`<rect x="0" y="62" width="19" height="19" fill="${c.mute}"/>`, text(30, 80, t.a, { fill: c.ink2 }), `<rect x="${X}" y="62" width="19" height="19" fill="${c.accent}"/>`, text(X + 30, 80, t.b, { fill: c.ink, weight: 600 }));
  all.forEach(([id, v], i) => {
    const y = 102 + i * 74;
    out.push(text(0, y + 39, t[id], { fill: c.ink }), bar(X, y + 6, v.without_mtp * k, c.mute), text(r1(X + v.without_mtp * k + 12), y + 25, String(v.without_mtp), { fill: c.ink }),
      bar(X, y + 33, v.silkmtp * k, c.accent), text(r1(X + v.silkmtp * k + 12), y + 53, String(v.silkmtp), { size: 29, weight: 700, fill: c.ink }), axis(X, y + 2, y + 56, c));
  });
  const end = 102 + all.length * 74;
  out.push(rule(0, end + 1, W, c.line), text(0, end + 36, t.foot, { fill: c.ink2 }));
  return svg(end + 48, alt, c, out.join('\n'));
}

// --- Install ---
const INSTALL = {
  en: { t: ['Build', 'Run', 'Check'], build: 'our version of llama.cpp', run: 'the two files, with', big: 'large model', small: 'our assistant', above: 'above 0', ok: ['guesses are accepted', 'SilkHead is at work'] },
  fr: { t: ['Compiler', 'Lancer', 'Vérifier'], build: 'notre version de llama.cpp', run: 'les deux fichiers, avec', big: 'grand modèle', small: 'notre assistant', above: 'plus de 0', ok: ['des devinettes acceptées', 'SilkHead travaille'] },
};
function install(lang, c, alt) {
  const t = INSTALL[lang], g = data.pages.install, X = 250, k = 320 / g.large_model_gb;
  const file = (y, label, v, mine) => text(44, y + 19, label, { fill: mine ? c.ink : c.ink2, weight: mine ? 600 : 400 }) + bar(X, y, v * k, mine ? c.accent : c.mute) + text(r1(X + v * k + 12), y + 21, unit(lang, plain(lang, v), 'GB'), { size: 29, fill: c.ink, weight: mine ? 700 : 400 });
  return svg(414, alt, c, [
    step(0, 1, t.t[0], c), text(44, 78, t.build, { fill: c.ink2 }),
    step(100, 2, t.t[1], c), `<text x="44" y="178" font-size="${SMALL}" fill="${c.ink2}">${t.run} <tspan font-family="${MONO}" font-weight="600" fill="${c.ink}">--silk</tspan></text>`, file(200, t.big, g.large_model_gb), file(240, t.small, g.assistant_gb, true), axis(X, 192, 267, c),
    step(284, 3, t.t[2], c), ...t.ok.map((s, i) => tick(54, 356 + i * 36, c) + text(78, 364 + i * 36, s, { fill: c.ink })),
  ].join('\n'));
}

// --- The silkhead-build tool ---
const BUILD = {
  en: { t: ['Your model', 'It writes texts', 'A small table', 'Two results'], big: 'its large word table', kinds: 'code, maths, languages', less: (n) => `about ${n}x fewer bytes read`, out: ['the report', 'the new model file'], file: 'MODEL-silk.gguf' },
  fr: { t: ['Votre modèle', 'Il écrit des textes', 'Un petit tableau', 'Deux résultats'], big: 'son grand tableau', kinds: 'code, maths, langues', less: (n) => `environ ${n} fois moins à lire`, out: ['le rapport', 'le nouveau modèle'], file: 'MODELE-silk.gguf' },
};
function builder(lang, c, alt) {
  const t = BUILD[lang], n = data.pages.builder.times_fewer_bytes, L = 320, X = 400;
  const table = (y, w, color) => `<rect x="${X}" y="${y}" width="${w}" height="66" fill="${color}"/>`;
  const lines = [270, 320, 210, 296].map((w, i) => `M${X} ${122 + 24 + i * 19}h${w}`).join('');
  return svg(462, alt, c, [
    step(0, 1, t.t[0], c), text(44, 78, t.big, { fill: c.ink2 }), table(26, L, c.mute),
    step(110, 2, t.t[1], c), text(44, 188, t.kinds, { fill: c.ink2 }), `<path d="${lines}" stroke="${c.mute}" stroke-width="5"/>`,
    step(220, 3, t.t[2], c), text(44, 298, t.less(n), { fill: c.ink2 }), table(246, L / n, c.accent),
    step(330, 4, t.t[3], c), text(44, 408, t.out[0], { fill: c.ink2 }), text(W, 408, 'build/report.json', { fill: c.ink, font: MONO, anchor: 'end' }),
    text(44, 446, t.out[1], { fill: c.ink2 }), text(W, 446, t.file, { fill: c.ink, font: MONO, anchor: 'end' }),
  ].join('\n'));
}

const both = (en, fr) => (lang) => say(lang === 'en' ? en(lang) : fr(lang));
export const PAGES = {
  brand: { draw: brand, alt: () => 'SilkMTP' },
  'silkhead-sort': { page: 'docs/silkhead.md', draw: sort, alt: both(
    (l) => { const s = data.silkhead; return `1. Quick sort of all ${int(l, s.vocabulary)} words: ${s.quick_sort_mb} MB read. 2. Close look at the ${int(l, s.kept)} candidates left: ${s.close_look_mb} MB read. 3. One guessed word: after The cat sat on the, mat.`; },
    (l) => { const s = data.silkhead; return `1. Tri éclair des ${int(l, s.vocabulary)} mots : ${s.quick_sort_mb} Mo lus. 2. Examen de près des ${int(l, s.kept)} candidats restants : ${s.close_look_mb} Mo lus. 3. Un mot deviné : après Le chat dort sur le, canapé.`; }) },
  'silkhead-read': { page: 'docs/silkhead.md', draw: read, alt: both(
    () => `Bar chart, read in the word table for each guess. ${data.models.filter((m) => m.mb_read_per_guess).map(({ name, mb_read_per_guess: r }) => `${name}: ${r.full} MB with the full vocabulary, ${r.about ? 'about ' : ''}${r.silkhead} MB with SilkHead.`).join(' ')}`,
    (l) => `Barres, lecture dans le tableau des mots à chaque devinette. ${data.models.filter((m) => m.mb_read_per_guess).map(({ name, mb_read_per_guess: r }) => `${name} : ${r.full} Mo avec le dictionnaire complet, ${r.about ? 'environ ' : ''}${plain(l, r.silkhead)} Mo avec SilkHead.`).join(' ')}`) },
  'retrained-steps': { page: 'docs/retrained-head.md', draw: learn, alt: both(
    () => `Invented example. 1. The large model answers: In order to understand. 2. We note its ${data.pages.retrained.choices_recorded} best choices at each word: understand far ahead of see. 3. The assistant, which said see, learns to say understand. Same size, same cost.`,
    () => `Exemple inventé. 1. Le grand modèle répond : Afin de mieux comprendre. 2. On note ses ${data.pages.retrained.choices_recorded} meilleurs choix à chaque mot : comprendre loin devant saisir. 3. L’assistant, qui disait saisir, apprend à dire comprendre. Même taille, même coût.`) },
  'retrained-score': { page: 'docs/retrained-head.md', draw: score, alt: both(
    (l) => { const r = data.pages.retrained, v = r.first_guess_right_percent; return `First guess right, on the ${r.test_answers} test answers: ${fix(l, v.original, 1)}% for the original assistant, ${fix(l, v.retrained, 1)}% once retrained, +${fix(l, r.difference_points, 2)} points.`; },
    (l) => { const r = data.pages.retrained, v = r.first_guess_right_percent; return `Première devinette juste, sur les ${r.test_answers} réponses du test : ${fix(l, v.original, 1)} % pour l’assistant d’origine, ${fix(l, v.retrained, 1)} % une fois mieux formé, +${fix(l, r.difference_points, 2)} points.`; }) },
  'stop-stairs': { page: 'docs/adaptive-stop.md', draw: stairs, alt: both(
    (l) => `Invented chances that all guesses so far are right: ${soFar.map((p) => fix(l, p, 2)).join(', ')}. The bar is at ${fix(l, limit, 2)}: go on ${soFar.filter((p) => p >= limit).length} times, then stop.`,
    (l) => `Chances inventées que toutes les devinettes soient justes : ${soFar.map((p) => fix(l, p, 2)).join(' puis ')}. La barre est à ${fix(l, limit, 2)} : continuer ${soFar.filter((p) => p >= limit).length} fois, puis s’arrêter.`) },
  'stop-lengths': { page: 'docs/adaptive-stop.md', draw: lengths, alt: both(
    (l) => `Bar chart, words guessed each time, on average: ${Object.entries(data.pages.words_guessed).map(([id, v]) => `${KINDS.en[id]} ${fix(l, v, 1)}`).join('; ')}.`,
    (l) => `Barres, mots devinés à chaque fois, en moyenne : ${Object.entries(data.pages.words_guessed).map(([id, v]) => `${KINDS.fr[id]} ${fix(l, v, 1)}`).join(' ; ')}.`) },
  rounding: { page: 'docs/guided-4bit.md', draw: rounding, alt: both(
    (l) => { const f = (v) => fix(l, v, 1), s = first + second; return `Toy example: ${f(first)} + ${f(second)} = ${f(s)}, only whole numbers allowed. Plain rounding: result ${rounded[0]}, error ${f(Math.abs(s - rounded[0]))}. Guided rounding passes the first error on to the second number: result ${rounded[1]}, error ${f(Math.abs(s - rounded[1]))}.`; },
    (l) => { const f = (v) => fix(l, v, 1), s = first + second; return `Exemple jouet : ${f(first)} + ${f(second)} = ${f(s)}, seuls les entiers sont permis. Arrondi simple : résultat ${rounded[0]}, erreur ${f(Math.abs(s - rounded[0]))}. L’arrondi guidé transmet la première erreur au second nombre : résultat ${rounded[1]}, erreur ${f(Math.abs(s - rounded[1]))}.`; }) },
  draws: { page: 'docs/sampled-drafts.md', draw: draws, alt: both(
    () => { const d = data.pages.draws; return `Ideal case, both agree perfectly. The large model draws big ${d.big}% of the time and large ${d.large}%. An assistant that always says big is accepted ${d.big}% of the time. An assistant that draws the same way is accepted ${d.big + d.large}% of the time.`; },
    () => { const d = data.pages.draws; return `Cas idéal, accord parfait. Le grand modèle tire grand ${d.big} % du temps et vaste ${d.large} %. Un assistant qui dit toujours grand est accepté ${d.big} % du temps. Un assistant qui tire au sort pareil est accepté ${d.big + d.large} % du temps.`; }) },
  trips: { page: 'docs/under-load.md', draw: trips, alt: both(
    (l) => { const d = data.pages.trips; return `Four requests, A to D. Before, guesses of ${d.lengths.join(', ')} words leave in three trips: ${fix(l, d.before, 2)} trips on average. Now all have the same length and leave in one: ${fix(l, d.after, 2)} on average.`; },
    (l) => { const d = data.pages.trips; return `Quatre demandes, A à D. Avant, des devinettes de ${d.lengths.join(', ')} mots partent en trois voyages : ${fix(l, d.before, 2)} voyages en moyenne. Maintenant toutes ont la même longueur et partent en un seul : ${fix(l, d.after, 2)} en moyenne.`; }) },
  ...Object.fromEntries([['qwen4', 'docs/under-load.md'], ['mistral5', 'models/mistral5.md']].map(([id, page]) => [`four-${id}`, { page, draw: four(id), alt: both(
    (l) => `Bar chart, four requests at once, total tokens per second, two runs each. ${fourRows(l, model(id)).map(([v, label]) => `${label}: ${v.map((x) => fix(l, x, 1)).join(' and ')}`).join('. ')}.`,
    (l) => `Barres, quatre demandes en même temps, tokens par seconde au total, deux passages chacun. ${fourRows(l, model(id)).map(([v, label]) => `${label} : ${v.map((x) => fix(l, x, 1)).join(' et ')}`).join('. ')}.`) }])),
  engine: { page: 'docs/engine.md', draw: engine, alt: both(
    (l) => { const s = data.silkhead; return `Before: the plan is redone each time, the assistant catches up with a full computation, ${int(l, s.vocabulary)} boxes are searched. Now: the plan is kept, only the memory is computed, ${int(l, s.kept)} words are read.`; },
    (l) => { const s = data.silkhead; return `Avant : le plan est refait à chaque fois, l’assistant se met à jour par un calcul entier, ${int(l, s.vocabulary)} cases sont fouillées. Maintenant : le plan est gardé, seule la mémoire est calculée, ${int(l, s.kept)} mots sont lus.`; }) },
  tolerance: { page: 'docs/tolerance.md', draw: tolerance, alt: both(
    () => { const [a, b, d] = tol.chances_percent; return `Invented example. Chance given by the large model: big, its first choice, ${a}%; large ${b}%; purple ${d}%. The line is at a third of the first choice, ${third}%: large is kept, purple is refused.`; },
    () => { const [a, b, d] = tol.chances_percent; return `Exemple inventé. Chance donnée par le grand modèle : grand, son premier choix, ${a} % ; vaste ${b} % ; violet ${d} %. La ligne est à un tiers du premier choix, ${third} % : vaste est gardé, violet est refusé.`; }) },
  'by-text': { page: 'docs/benchmarks.md', draw: types, alt: both(
    () => `Bar chart, Qwen4, tokens per second without MTP, then with SilkMTP. ${Object.entries(data.pages.by_text).map(([id, v]) => `${TYPES.en[id]}: ${v.without_mtp}, then ${v.silkmtp}`).join('. ')}. These types overlap.`,
    () => `Barres, Qwen4, tokens par seconde sans MTP, puis avec SilkMTP. ${Object.entries(data.pages.by_text).map(([id, v]) => `${TYPES.fr[id]} : ${v.without_mtp}, puis ${v.silkmtp}`).join('. ')}. Ces types se recoupent.`) },
  install: { page: 'docs/install.md', draw: install, alt: both(
    (l) => { const g = data.pages.install; return `1. Build our version of llama.cpp. 2. Run it with --silk and the two files: the large model, ${g.large_model_gb} GB, and our assistant, ${plain(l, g.assistant_gb)} GB. 3. Check that guesses are accepted and that SilkHead is at work.`; },
    (l) => { const g = data.pages.install; return `1. Compiler notre version de llama.cpp. 2. La lancer avec --silk et les deux fichiers : le grand modèle, ${g.large_model_gb} Go, et notre assistant, ${plain(l, g.assistant_gb)} Go. 3. Vérifier que des devinettes sont acceptées et que SilkHead travaille.`; }) },
  builder: { page: 'tools/silkhead-build/README.md', frPage: 'fr/tools/silkhead-build.md', draw: builder, alt: both(
    () => `1. Your model, with its large word table. 2. It writes texts: code, maths, several languages. 3. They give a small table, about ${data.pages.builder.times_fewer_bytes}x fewer bytes read. 4. Two results: a report and a new model file.`,
    () => `1. Votre modèle, avec son grand tableau de mots. 2. Il écrit des textes : code, maths, plusieurs langues. 3. Ils donnent un petit tableau, environ ${data.pages.builder.times_fewer_bytes} fois moins d’octets à lire. 4. Deux résultats : un rapport et un nouveau fichier de modèle.`) },
};
