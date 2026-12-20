// Words of a lyric line: tokenising, comparison, "content word" detection, initials.

/** Letters and digits only, lower-cased (accents kept). */
export function normalizeLetters(s) {
  return String(s).normalize('NFC').toLocaleLowerCase('fr').replace(/[^\p{L}\p{N}]/gu, '');
}

const EDGE_PUNCT = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
const ELISION = /^(?:jusqu|lorsqu|puisqu|quoiqu|qu|[ldjnsctm])['’]/iu;

/**
 * Split a line into word tokens.
 * Each token: { display (as shown, with punctuation), bare (no edge punctuation), norm }.
 * Stand-alone punctuation ("fois !") is attached to the previous word.
 */
export function tokenize(text) {
  const tokens = [];
  for (const raw of String(text).split(/\s+/u)) {
    if (!raw) continue;
    const bare = raw.replace(EDGE_PUNCT, '');
    const norm = normalizeLetters(bare);
    if (!norm) {
      if (tokens.length) tokens[tokens.length - 1].display += ` ${raw}`;
      continue;
    }
    tokens.push({ display: raw, bare, norm });
  }
  return tokens;
}

const STOP = {
  fr: `le la les l un une des du de d au aux et ou où à a en dans sur sous par pour avec sans ce cet cette ces se
    sa son ses mon ma mes ton ta tes notre nos votre vos leur leurs je j tu il elle on nous vous ils elles me m te t
    lui y ne n pas plus que qu qui quoi est c ça comme si tout tous toute mais donc car ni oh ah ô eh hé`,
  en: `the a an and or of to in on at by for with from is are be it its this that these those i you he she we they
    me my your our their his her not no but so as if do oh ah`,
  la: 'et in ad cum de est non qui quae quod sed ut per pro a ab e ex o',
};
const STOP_SETS = Object.fromEntries(Object.entries(STOP).map(([k, v]) => [k, new Set(v.split(/\s+/u).filter(Boolean))]));
const ALL_STOP = new Set(Object.values(STOP_SETS).flatMap((s) => [...s]));

function stopSet(lang) {
  return STOP_SETS[lang?.slice(0, 2)] ?? ALL_STOP;
}

/** The meaningful part of a token: "l'eau" -> "eau", "jusqu'au" -> "au". */
export function coreWord(token) {
  return normalizeLetters(token.bare.replace(ELISION, ''));
}

/** Words worth quizzing: not a stop word and at least 3 letters. */
export function isContentWord(token, lang) {
  const core = coreWord(token);
  return core.length >= 3 && !stopSet(lang).has(core);
}

/** "Au bord de l'eau, le soir" -> "A… b… d… l'e…, l… s…" */
export function initials(text) {
  return tokenize(text).map((t) => {
    const lead = t.display.match(/^[^\p{L}\p{N}]*/u)[0];
    const trail = t.display.slice(lead.length + t.bare.length);
    const m = t.bare.match(ELISION);
    const rest = m ? t.bare.slice(m[0].length) : t.bare;
    const first = [...rest][0] ?? '';
    return `${lead}${m ? m[0] : ''}${first}…${trail}`;
  }).join(' ');
}

/** Elided article/pronoun in front of a word ("l'", "qu'", "jusqu'"), or ''. */
export function elisionPrefix(token) {
  return token.bare.match(ELISION)?.[0] ?? '';
}

/**
 * Display form of a word for an answer button: no edge punctuation and no elided prefix
 * ("l'eau" -> "eau"), so the apostrophe never gives the answer away.
 */
export function choiceLabel(token) {
  const rest = token.bare.slice(elisionPrefix(token).length);
  return rest || token.bare;
}

/** Same case style as the model word (capitalised or not). */
export function matchCase(word, model) {
  if (!word) return word;
  const first = [...model][0] ?? '';
  const upper = first !== first.toLocaleLowerCase('fr');
  const w = [...word];
  w[0] = upper ? w[0].toLocaleUpperCase('fr') : w[0].toLocaleLowerCase('fr');
  return w.join('');
}
