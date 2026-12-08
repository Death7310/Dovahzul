// SPDX-License-Identifier: GPL-3.0-or-later
// Builds the app's data packs from the research data. Node only, no dependencies, deterministic output.
//   node scripts/build-packs.mjs                       all four packs
//   node scripts/build-packs.mjs --without-game-texts  leave the game's texts out (the app still works)
// Each kind of material goes into its own pack, with its own terms (NOTICE.md):
//   project.json     the project's own rulings, labels and coined words    CC BY-NC-SA 4.0
//   thuum.json       data compiled by Thuum.org (Fifth Edition)            non-commercial, credit
//   wiki.json        the UESP wiki editors' wording and translations       CC BY-SA 2.5
//   game-texts.json  the word walls, shouts and dragon lines as the game wrote them  the game's owners; removable
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = join(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = join(APP, '..');
const DATA = join(REPO, 'research', 'data');
const OUT = join(APP, 'public', 'packs');
const withoutGameTexts = process.argv.includes('--without-game-texts');
const quiet = process.argv.includes('--quiet');
const version = JSON.parse(readFileSync(join(APP, 'package.json'), 'utf8')).version;

/** The word key: the same rule as src/engine/key.ts (ARCHITECTURE.md section 3). */
export function wordKey(spelling) {
  return spelling
    .normalize('NFC')
    .toLowerCase()
    .replace(/[‘’ʼ`´]/g, "'")
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z'-]/g, '');
}

const LABELS = ['game', 'guide', 'guide_website', 'source_untraced', 'later_game', 'coined', 'recorded_form', 'variant', 'name', 'reserved'];
const RUNES = 'A AA AH B D E EI EY F G H I II IR J K L M N O OO P Q R S T U UU UR V W X Y Z'.split(' ');

const inputs = [];
function read(file) {
  const text = readFileSync(join(DATA, file), 'utf8');
  inputs.push({ file: `research/data/${file}`, sha256: createHash('sha256').update(text).digest('hex') });
  return JSON.parse(text);
}

const status = read('word-status.json');
const meanings = read('meanings.json');
const types = read('word-types.json');
const pron = read('pronunciation.json');
const spelling = read('spelling.json');
const grammar = read('grammar-rulings.json');
const forge = read('forge-words.json');
const additions = read('lexicon-additions.json');
const fifth = read('fifth-edition.json');
const lexicon = read('canon-lexicon.json');
const corpus = read('canon-corpus.json');
const oov = read('corpus-oov.json');
const shoutsData = read('canon-shouts.json');
inputs.sort((a, b) => (a.file < b.file ? -1 : 1));

const problems = [];
const norm = (s) => (s ?? '').toLowerCase().replace(/[“”"]/g, '"').replace(/\s+/g, ' ').trim();
const nonEmpty = (s) => (typeof s === 'string' && s.trim() !== '' ? s.trim() : null);
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const byKey = (a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

/* ---------- lookups ---------- */

const meaningOf = new Map(meanings.words.map((w) => [w.word, w]));
const wikiRowOf = new Map(lexicon.entries.map((e) => [e.word, e]));
const fe = new Map();
for (const e of fifth.entries) {
  // The Fifth Edition prints the prefix both as Vo and as Vo-; both are the entry vo-.
  const k = wordKey(e.word) === 'vo' ? 'vo-' : wordKey(e.word);
  if (!fe.has(k)) fe.set(k, []);
  fe.get(k).push(e);
}
const typeOf = new Map(types.words.map((w) => [wordKey(w.word), w]));
const pronOf = new Map(pron.words.map((w) => [wordKey(w.word), w]));

/** A meaning from the Fifth Edition, joined across duplicate headings. Null where none is printed. */
function feDefinition(k) {
  const list = fe.get(k);
  if (!list) return null;
  const defs = [...new Set(list.map((e) => nonEmpty(e.official_definition)).filter(Boolean))];
  return defs.length ? defs.join(' | ') : null;
}

/** Further senses: those resting on the Fifth Edition go to its pack; the rest to the wiki pack. */
function splitSenses(m) {
  const thuum = [];
  const wiki = [];
  for (const s of m?.other_senses ?? []) (/fifth edition/i.test(s.label) ? thuum : wiki).push({ meaning: s.meaning, label: s.label });
  return { thuum, wiki };
}

/* ---------- 1. entries from the wiki's dictionary rows (word-status.json) ---------- */

/** Rows that hold two spellings where a ruling says which is standard: the other is a variant. */
const RULED_STANDARD = {
  bahlaan: { standard: 'balaan', basis: 'spelling.json (proposal 5): one line of game dialogue; the Fifth Edition calls it a misspelling or an archaic form' },
  niid: { standard: 'nid', basis: 'spelling.json (proposal 5): one line of game dialogue' },
  miraad: { standard: 'miiraad', basis: 'spelling.json (proposal 5): one line of game dialogue; the Fifth Edition calls miraad a misspelling' },
  him: { standard: 'hin', basis: 'grammar ruling G07-possession: Hin is the standard "your"; Him occurs once in the game and is a rare variant' },
};

/** Rows whose spellings are dialect forms of one word, by the owner's ruling (spelling.json dialect_forms). */
const DIALECT = new Map((spelling.dialect_forms?.groups ?? []).map((g) => [g.wiki_row, g]));

const entries = new Map();
const wikiWords = new Map();
const thuumSenses = new Map();
const rowOfKey = new Map();

function addEntry(e) {
  if (entries.has(e.key)) {
    problems.push(`duplicate key ${e.key}: kept the first`);
    return false;
  }
  entries.set(e.key, e);
  return true;
}

function blankEntry(key, display) {
  return {
    key, display, kind: 'word', label: 'game', content: 'game', mayBuildOn: null, singleSource: false, laterGame: null,
    meaningFrom: null, meaning: null, wordClass: null, settled: null, checked: null, doubt: null, note: null,
    variantOf: null, variantBasis: null, dialectForms: null, parts: null, wikiRow: null,
  };
}

/** Decide which pack holds the meaning of record, by matching its text. */
function resolveMeaning(record, key, wikiText, wikiWording) {
  if (record === null || record === undefined) return { from: null, meaning: null, wiki: null };
  const def = feDefinition(key);
  const misprint = meaningOf.get(rowOfKey.get(key))?.printed_in_copy;
  if (def !== null && !misprint && norm(def) === norm(record)) return { from: 'thuum', meaning: null, wiki: null };
  if (wikiText && norm(wikiText) === norm(record)) return { from: 'wiki', meaning: null, wiki: record };
  if (wikiWording && norm(wikiWording) === norm(record)) return { from: 'wiki', meaning: null, wiki: record };
  return { from: 'project', meaning: record, wiki: null };
}

const formParts = [];

for (const row of status.words) {
  const m = meaningOf.get(row.word);
  const lex = wikiRowOf.get(row.word);
  if (!m) problems.push(`no meaning record for ${row.word}`);
  // "Joor(re)" is joor with its plural joorre; "Ro(h)" is ro, also written roh; "Vo..." is the prefix vo-.
  const spellings = row.word
    .split(/,\s*/)
    .map((s) => s.trim().replace(/\.\.\.$/, '-').replace(/\([a-z]+\)$/, ''))
    .filter(Boolean);
  const bracket = /\(([a-z]+)\)$/.exec(row.word);
  const keys = spellings.map(wordKey);
  const ruledVariant = keys.filter((k) => RULED_STANDARD[k] && keys.includes(RULED_STANDARD[k].standard));
  const dialect = spellings.length > 1 ? (DIALECT.get(row.word) ?? null) : null;
  const unruledSplit = spellings.length > 1 && ruledVariant.length === 0 && !dialect;
  if (unruledSplit) problems.push(`${row.word}: two spellings in one row with no ruling between them; each kept as its own entry`);
  const senses = splitSenses(m);

  spellings.forEach((sp, i) => {
    const key = keys[i];
    rowOfKey.set(key, row.word);
    const e = blankEntry(key, cap(sp));
    e.wikiRow = row.word;
    e.singleSource = !!row.single_source;
    e.mayBuildOn = row.may_be_built_on ?? null;
    e.laterGame = row.later_game ?? null;
    e.settled = m?.how_settled ?? null;
    e.checked = m?.checked ?? null;
    e.doubt = m?.doubt ?? null;
    e.note = row.note ?? null;
    if (bracket) e.note = bracket[1].length === 1 ? `The wiki writes the heading ${row.word}: also written ${cap(sp)}${bracket[1]}.` : `The wiki writes the heading ${row.word}, with a plural ending in brackets.`;
    const grade = row.meaning_grade;

    if (ruledVariant.includes(key)) {
      e.kind = 'variant';
      e.label = 'variant';
      e.variantOf = RULED_STANDARD[key].standard;
      e.variantBasis = RULED_STANDARD[key].basis;
      e.mayBuildOn = false;
      e.note = `The wiki lists this spelling in one row with ${cap(RULED_STANDARD[key].standard)}.`;
    } else if (grade === 'variant') {
      e.kind = 'variant';
      e.label = 'variant';
      e.variantOf = wordKey(row.variant_of);
      const c = spelling.cases.find((x) => wordKey(x.standard) === e.variantOf);
      const v = c?.variants.find((x) => wordKey(x.form) === key);
      e.variantBasis = v ? `${v.from}; the standard spelling: ${c.basis}` : 'recorded as a variant in word-status.json';
    } else {
      e.label = grade;
      e.kind = grade === 'reserved' ? 'reserved' : grade === 'name' ? 'name' : grade === 'recorded_form' ? 'recorded_form' : 'word';
      if (typeOf.get(key)?.class === 'prefix') e.kind = 'affix';
      let record = m?.meaning_of_record ?? null;
      if (dialect) {
        // By the owner's ruling the spellings are dialect forms of one word: each is correct, and they share the row's meaning.
        e.dialectForms = keys.filter((k) => k !== key);
        const others = spellings.filter((_, j) => j !== i).map(cap).join(', ');
        e.note = `A dialect form: also written ${others}. By the owner's ruling the spellings in this wiki row are dialect forms of one word, and each is correct. ${dialect.sources_say}`;
      } else if (unruledSplit) {
        // The project has not ruled whether these spellings are one word. Each keeps its own source's meaning.
        record = m?.printed_in_copy ? record : (feDefinition(key) ?? record);
        const others = spellings.filter((_, j) => j !== i).map(cap).join(', ');
        e.note = `The wiki lists this spelling in one row with ${others}; the project has not ruled whether they are one word or which spelling is standard.`;
      }
      // One wiki row glues a remark onto the meaning ("EternalUnslaad is the more common form."): split it off.
      const glued = record ? /^(.*[a-z)])([A-Z][a-z']+ is .*)$/.exec(record) : null;
      if (glued) {
        problems.push(`${row.word}: the recorded meaning has a remark glued to it; shown as meaning "${glued[1]}" and note "${glued[2]}"`);
        record = glued[1];
        e.note = `${e.note ? `${e.note} ` : ''}The wiki adds: ${glued[2]}`;
      }
      // A remark the wiki prints in small type after the meaning is kept out of it (meanings.json wiki_note).
      if (m?.wiki_note && !(e.note ?? '').includes(m.wiki_note.replace(/\.$/, ''))) e.note = `${e.note ? `${e.note} ` : ''}The wiki adds: ${m.wiki_note}`;
      const wikiText = m?.wiki_note && lex?.definition_text?.endsWith(m.wiki_note) ? lex.definition_text.slice(0, -m.wiki_note.length).trim() : lex?.definition_text;
      const r = resolveMeaning(record, key, wikiText, unruledSplit ? null : m?.wiki_wording);
      e.meaningFrom = r.from;
      e.meaning = r.meaning;
      if (e.meaningFrom === 'wiki') wikiWords.set(key, { wording: r.wiki });
      if (dialect && e.meaningFrom === 'project') {
        // The meaning is the Fifth Edition's definition under the other spelling: say so.
        const via = e.dialectForms.find((k) => !m?.printed_in_copy && feDefinition(k) !== null && norm(feDefinition(k)) === norm(record));
        if (via) e.note += ` The meaning is the Fifth Edition's definition under ${cap(spellings[keys.indexOf(via)])}.`;
      }
      if (row.parts) {
        e.parts = row.parts;
        formParts.push(e);
      }
    }
    if (!addEntry(e)) return;
    // The wiki pack: one WikiWord per spelling of the row.
    const w = wikiWords.get(key) ?? { wording: null };
    if (w.wording === null && !unruledSplit && e.kind !== 'variant' && m?.wiki_wording) w.wording = m.wiki_wording;
    const shared = i === 0 || unruledSplit || dialect !== null;
    wikiWords.set(key, { key, row: row.word, wording: w.wording, otherSenses: shared ? senses.wiki : [], page: 0 });
    if (senses.thuum.length && shared) thuumSenses.set(key, senses.thuum);
  });
}

for (const r of DIALECT.keys()) if (!status.words.some((w) => w.word === r)) problems.push(`dialect ruling names the row ${r}, which the wiki dictionary does not have`);

/* ---------- 2. entries the Fifth Edition adds (lexicon-additions.json) ---------- */

for (const v of additions.vocabulary) {
  const key = wordKey(v.word);
  rowOfKey.set(key, null);
  const e = blankEntry(key, v.word);
  e.label = v.meaning_grade;
  e.singleSource = !!v.single_source;
  e.mayBuildOn = v.may_be_built_on ?? null;
  const r = resolveMeaning(v.meaning, key, null, null);
  e.meaningFrom = r.from;
  e.meaning = r.meaning;
  e.note = 'In the Fifth Edition but not on the wiki\'s dictionary page.';
  if (v.parts && v.parts.length > 1) {
    e.parts = v.parts;
    formParts.push(e);
  }
  addEntry(e);
}
for (const n of additions.names) {
  const key = wordKey(n.word);
  const e = blankEntry(key, n.word);
  e.kind = 'name';
  e.label = 'name';
  const r = resolveMeaning(n.meaning, key, null, null);
  e.meaningFrom = r.from;
  e.meaning = r.meaning;
  e.note = n.already_in_wiki_place_list ? 'A place name; also in the wiki\'s list of place names.' : 'A name.';
  addEntry(e);
}
for (const f of additions.forms_seen_without_meaning) {
  const key = wordKey(f.word);
  const e = blankEntry(key, f.word);
  e.kind = 'recorded_form';
  e.label = 'recorded_form';
  e.note = f.note ?? null;
  addEntry(e);
}

/* ---------- 3. variants ruled in spelling.json that no row records ---------- */

// spelling.json makes Thuri (my overlord) the standard of Thurri; the wiki files it under thur. A recorded form.
if (!entries.has('thuri') && entries.has('thur')) {
  const e = blankEntry('thuri', 'Thuri');
  e.kind = 'recorded_form';
  e.label = 'recorded_form';
  e.meaningFrom = 'project';
  e.meaning = 'My overlord';
  e.parts = ['thur', '-i'];
  e.note = 'Thur (overlord) with the ending -i (my). The standard spelling of thurri (spelling.json).';
  formParts.push(e);
  addEntry(e);
}

for (const c of spelling.cases) {
  const std = wordKey(c.standard);
  if (!entries.has(std)) problems.push(`spelling.json standard ${c.standard} is not an entry`);
  for (const v of c.variants) {
    const key = wordKey(v.form);
    const have = entries.get(key);
    if (have) {
      if (have.kind !== 'variant') {
        problems.push(`spelling.json makes ${v.form} a variant of ${c.standard}; it was an entry labelled ${have.label}: now a variant`);
        have.kind = 'variant';
        have.label = 'variant';
        have.variantOf = std;
        have.variantBasis = `${v.from}; the standard spelling: ${c.basis}`;
        have.mayBuildOn = false;
        have.meaningFrom = null;
        have.meaning = null;
        wikiWords.get(key) && (wikiWords.get(key).wording = null);
      }
      continue;
    }
    const e = blankEntry(key, v.form);
    e.kind = 'variant';
    e.label = 'variant';
    e.variantOf = std;
    e.variantBasis = `${v.from}; the standard spelling: ${c.basis}`;
    e.mayBuildOn = false;
    addEntry(e);
  }
}

/* ---------- 4. the coined words (forge-words.json) ---------- */

const coined = [];
for (const w of forge.words) {
  const key = wordKey(w.word);
  const e = blankEntry(key, w.word);
  e.label = 'coined';
  e.content = 'project';
  e.mayBuildOn = true;
  e.meaningFrom = 'project';
  e.meaning = w.meaning;
  e.wordClass = w.class;
  e.settled = `coined by ${w.coined_by} on ${w.coined}; ${w.status}`;
  e.note = w.use;
  addEntry(e);
  coined.push({
    key,
    use: w.use,
    builtFrom: w.built_from,
    coinedBy: w.coined_by,
    coined: w.coined,
    status: w.status,
    proposal: w.proposal === undefined || w.proposal === null ? null : String(w.proposal),
    reasoning: w.owner_reasoning ?? null,
    said: w.said,
    runes: w.in_runes,
    checksNote: [w.checks?.note, w.checks?.sound_pattern ? `Sound pattern: ${w.checks.sound_pattern}.` : null].filter(Boolean).join(' ') || null,
  });
}
coined.sort(byKey);

/* ---------- 5. endings the analyser recognises ---------- */

const endings = [
  { id: 'plural', position: 'suffix', pattern: 'double-last-letter-e', standard: '-e', written: [], meaning: 'more than one', ruling: 'G08-plural', taught: true, note: 'Double the last letter and add e: sil, sille. Marking the plural is optional.' },
  { id: 'poss-my', position: 'suffix', pattern: 'literal', standard: '-i', written: ['i'], meaning: 'my', ruling: 'G07-possessive-endings', taught: true, note: null },
  { id: 'poss-your', position: 'suffix', pattern: 'literal', standard: "-i'il", written: ["i'il", 'iil'], meaning: 'your', ruling: 'G07-possessive-endings', taught: true, note: 'The game writes it -iil; the standard spelling marks the break: -i\'il.' },
  { id: 'poss-his', position: 'suffix', pattern: 'literal', standard: "-i'i", written: ["i'i", 'ii'], meaning: 'his, her or its', ruling: 'G07-possessive-endings', taught: true, note: 'The game writes it -ii; the standard spelling marks the break: -i\'i.' },
  { id: 'poss-our', position: 'suffix', pattern: 'literal', standard: '-u', written: ['u'], meaning: 'our', ruling: 'G07-possessive-endings', taught: true, note: null },
  { id: 'aan', position: 'suffix', pattern: 'literal', standard: '-aan', written: ['aan'], meaning: 'has done it, or done (as in "fallen", "killed")', ruling: 'G09-verbs-and-time', taught: true, note: 'The game\'s irregular forms (kriaan, mahlaan, naako) are kept as they are.' },
  { id: 'to-a', position: 'suffix', pattern: 'literal', standard: '-a', written: ['ha', 'a'], meaning: 'to (before a verb)', ruling: 'G09-verbs-and-time', taught: false, note: 'Recognised in game words such as vokriiha and funta; not taught for new sentences, where wah + verb is used.' },
  { id: 'prefix-vo', position: 'prefix', pattern: 'literal', standard: 'vo-', written: ['vo'], meaning: 'un- (the opposite of the word)', ruling: null, taught: true, note: 'As in vokrii, restore, literally "unkill".' },
  { id: 'linker-se', position: 'linker', pattern: 'literal', standard: 'se', written: ['se'], meaning: 'of; joins the parts of a compound', ruling: 'G07-possession', taught: true, note: null },
];

function partOf(text) {
  const t = text.toLowerCase().trim();
  const bare = t.replace(/^-/, '');
  if (t === '(plural)' || t === '-e') return { text: t, key: null, ending: 'plural', note: null };
  if (t === '-l') return { text: t, key: null, ending: 'poss-your', note: "after a stem ending in ii the game writes only -l; standard -'il" };
  if (t.startsWith('-')) {
    const rule = endings.find((r) => r.position === 'suffix' && (r.written.includes(bare) || r.standard === t));
    return { text: t, key: null, ending: rule ? rule.id : null, note: rule ? null : 'ending not explained' };
  }
  if (t === 'se') return { text: t, key: null, ending: 'linker-se', note: null };
  if (t === 'vo-') return { text: t, key: entries.has('vo-') ? 'vo-' : null, ending: 'prefix-vo', note: null };
  const k = wordKey(t);
  if (entries.has(k)) return { text: t, key: k, ending: null, note: null };
  return { text: t, key: null, ending: null, note: 'not itself an entry' };
}
for (const e of formParts) e.parts = e.parts.map((p) => partOf(String(p)));

/* ---------- 6. the Thuum.org pack ---------- */

const thuumWords = [];
for (const [k, list] of [...fe.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  if (!entries.has(k)) {
    problems.push(`Fifth Edition heading ${list[0].word} has no entry; left out of thuum.json`);
    continue;
  }
  const first = list[0];
  const t = typeOf.get(k);
  const p = pronOf.get(k);
  const misprint = meaningOf.get(rowOfKey.get(k))?.printed_in_copy ?? null;
  const join = (field) => {
    const parts = [...new Set(list.map((e) => nonEmpty(e[field])).filter(Boolean))];
    return parts.length ? parts.join('\n\n') : null;
  };
  const expandedDefinition = join('expanded_definition');
  const connotations = join('connotations');
  const notes = join('notes');
  const remarks = [...new Set(list.flatMap((e) => e.remarks_in_definition ?? []))];
  const doubts = [...new Set(list.map((e) => nonEmpty(e.doubt)).filter(Boolean))];
  thuumWords.push({
    key: k,
    heading: first.word,
    definition: misprint ? null : feDefinition(k),
    definitionRemark: remarks.length ? remarks.join('; ') : null,
    misprintInCopy: misprint,
    sourceKinds: [...new Set(list.flatMap((e) => e.source_kinds ?? []))].sort(),
    citations: [...new Set(list.flatMap((e) => e.citations ?? []))],
    wordClass: t?.class ?? null,
    typeAsPrinted: t?.type_as_printed ?? nonEmpty(first.word_type),
    canAlsoBeNoun: t ? (t.can_also_be_a_noun ?? null) : null,
    roles: t?.roles_allowed ?? [],
    pronunciation: p
      ? {
          taught: p.taught,
          alsoAccepted: p.also_accepted ?? [],
          heardInGame: p.heard_in_game ?? [],
          dictionaryForm: p.taught_form_in_the_dictionary ?? null,
          note: p.note ?? null,
        }
      : null,
    otherSenses: thuumSenses.get(k) ?? [],
    doubt: doubts.length ? doubts.join(' ') : null,
    commentary: expandedDefinition || connotations || notes ? { marker: 'commentary', expandedDefinition, connotations, notes } : null,
  });
}

/* ---------- 7. spelling rules and grammar rulings ---------- */

const ap = spelling.apostrophe;
const spellingRules = {
  rules: spelling.meta.rule,
  apostrophe: {
    ruling: ap.ruling,
    words: ap.standard_with_apostrophe.map((w) => ({ key: wordKey(w.word), display: w.word, meaning: w.meaning })),
    longU: ap.long_u_without_apostrophe.map((w) => ({ display: w.word, meaning: w.meaning, basis: w.basis })),
    inRunes: ap.in_runes,
    possessiveEndings: ap.possessive_endings,
    inNewWords: ap.in_new_words,
    notDecided: ap.not_decided,
  },
  unexplained: (spelling.unexplained_forms ?? []).map((u) => ({ form: u.form, note: u.note })),
  dialectForms: {
    ruling: spelling.dialect_forms.ruling,
    whatItMeans: spelling.dialect_forms.what_it_means,
    groups: spelling.dialect_forms.groups.map((g) => ({
      wikiRow: g.wiki_row,
      meaning: g.meaning,
      forms: g.forms.map((f) => ({ key: wordKey(f.form), display: f.form, inGameText: f.occurs_in_game_text })),
      sourcesSay: g.sources_say,
    })),
  },
};

function toForm(f) {
  const form = f.form ?? f.as_the_game_writes_it ?? f.standard_spelling ?? '';
  const standard = f.standard_spelling && f.standard_spelling !== form ? f.standard_spelling : null;
  return {
    label: f.person ?? f.meaning ?? f.label ?? '',
    form,
    standard,
    note: f.note ?? (f.object_use_is ? `object use: ${f.object_use_is}` : null),
  };
}
const grammarRulings = grammar.rulings.map((r) => {
  const examples = (r.examples ?? []).filter((x) => x.from !== 'game').map((x) => ({ text: x.text, meaning: x.meaning, shows: x.shows ?? null }));
  for (const s of r.examples_with_the_new_words ?? []) {
    const m = /^(.*?)\s*\((.*)\)\s*$/.exec(s);
    examples.push({ text: m ? m[1] : s, meaning: m ? m[2] : '', shows: 'built with the coined question words' });
  }
  const basis = r.basis === undefined || r.basis === null ? null : typeof r.basis === 'string' ? r.basis : JSON.stringify(r.basis);
  return {
    id: r.id,
    area: r.area,
    decided: r.decided,
    status: r.status,
    proposal: r.proposal === undefined || r.proposal === null ? null : String(r.proposal),
    rules: r.rules ?? [],
    forms: [...(r.forms ?? []), ...(r.forms_in_game_text ?? [])].map(toForm),
    examples,
    basis,
    note: r.why ?? r.carried_forward ?? null,
  };
});

/* ---------- 8. rune sounds (the reading convention's table for new words) ---------- */

const table = pron.rule_for_new_words.sound_table;
const soundOf = (u) => {
  const row = table[u];
  if (!row) return { s: null, u: null };
  const s = (row.S ?? row.C ?? row.U)?.sound || null;
  const un = row.U?.sound || null;
  return { s, u: un && un !== s ? un : null };
};
const runeSounds = RUNES.map((rune) => {
  const letters = rune.toLowerCase();
  if (letters === 'ir' || letters === 'ur') {
    const v = soundOf(letters[0]).s;
    return { rune, letters, sound: v ? `${v}r` : null, unstressed: null, note: `One rune for the two letters ${letters[0]} and r, said one after the other.` };
  }
  const { s, u } = soundOf(letters);
  const notes = {
    q: 'Said like "kw".',
    x: 'Said like "ks".',
    j: 'Said as in "jump".',
    y: 'Said as in "yes".',
    uu: 'One long u. Two u\'s with a break between them (thu\'um) are written as two separate U runes.',
    ii: 'One long "ee". The endings -i\'i and -i\'il are written as two separate I runes.',
  };
  return { rune, letters, sound: s, unstressed: u, note: notes[letters] ?? null };
});

const labelNotes = {
  ...Object.fromEntries(LABELS.map((l) => [l, ''])),
  ...status.meta.grades,
  later_game: 'a word from a later game in the series, with the meaning recorded there',
  coined: 'coined for this project under its published rules and accepted by the owner; not from the game',
};
labelNotes.guide_website = labelNotes.guide_website || 'defined only in the guide publisher\'s online word list (single source)';

/* ---------- 9. game texts and translations ---------- */

const walls = corpus.texts.filter((t) => t.type === 'word_wall' && !t.duplicate_of).sort((a, b) => (a.id < b.id ? -1 : 1));
if (walls.length !== 64) problems.push(`expected 64 word-wall texts, found ${walls.length}`);
const lines = (s) => String(s).replace(/\r\n?/g, '\n').split('\n');

const gameTexts = walls.map((t) => ({
  id: t.id,
  kind: 'word_wall',
  runeCase: lines(t.rune_inscription ?? t.dovahzul),
  latin: t.rune_inscription ? lines(t.dovahzul) : null,
  shout: t.shout ?? null,
  teachesIndex: t.teaches_word_index ?? null,
  teaches: t.teaches_words ?? [],
  highlighted: t.highlighted_dovahzul ?? [],
  location: nonEmpty(t.location_or_speaker),
  game: t.game ?? null,
  seenInPlay: t.in_game === undefined ? null : t.in_game,
}));

const pages = [{ title: lexicon.meta.page, revid: lexicon.meta.revid }];
const pageIndex = (title, revid) => {
  let i = pages.findIndex((p) => p.title === title && p.revid === revid);
  if (i < 0) i = pages.push({ title, revid }) - 1;
  return i;
};
const wikiTexts = walls.map((t) => ({
  id: t.id,
  translation: lines(t.english),
  givenByGame: /^in-source/.test(t.translation_source ?? ''),
  source: t.translation_source ?? 'not recorded',
  teachesMeanings: t.teaches_meanings ?? [],
  note: nonEmpty(t.notes),
  page: pageIndex(t.source_page, t.revid),
}));

// Dragon lines spoken in the games, for the course: each part with the wiki editors' English. A part the wiki gives no
// English for is left out, and so is a line recorded twice. The dragon text goes in the game-texts pack, the English in the wiki pack.
const normLine = (s) => String(s).toLowerCase().replace(/[^a-z']+/g, ' ').trim();
const sayingParts = (t) => {
  const segs = Array.isArray(t.segments) && t.segments.length
    ? t.segments
    : lines(t.dovahzul).map((d, i) => ({ dovahzul: d, english: lines(t.english ?? '')[i] ?? null }));
  return segs
    .map((s) => ({ dragon: String(s.dovahzul ?? '').trim(), english: s.english == null ? '' : String(s.english).trim() }))
    .filter((s) => s.dragon !== '' && s.english !== '' && !s.english.startsWith('['));
};
const seenSayings = new Set();
const sayingSource = corpus.texts
  .filter((t) => t.type === 'dialogue' && t.english && !t.duplicate_of)
  .sort((a, b) => (a.id < b.id ? -1 : 1))
  .map((t) => ({ t, parts: sayingParts(t) }))
  .filter(({ parts }) => {
    if (!parts.length) return false;
    const k = parts.map((p) => normLine(p.dragon)).join(' / ');
    if (seenSayings.has(k)) return false;
    seenSayings.add(k);
    return true;
  });
const gameSayings = sayingSource.map(({ t, parts }) => ({
  id: t.id,
  speaker: nonEmpty(t.location_or_speaker) ?? 'not recorded',
  lines: parts.map((p) => p.dragon),
  game: t.source_title ?? null,
}));
const wikiSayings = sayingSource.map(({ t, parts }) => ({
  id: t.id,
  translation: parts.map((p) => p.english),
  source: t.gloss_source ?? 'not recorded',
  page: pageIndex(t.source_page, t.revid),
}));

// The shouts: three words of power each, with the shout's name in the game.
const gameShouts = shoutsData.shouts
  .filter((s) => Array.isArray(s.words) && s.words.length === 3)
  .map((s) => ({ id: s.id, name: s.name, game: s.game ?? null, words: [...s.words].sort((a, b) => a.position - b.position).map((w) => w.word) }))
  .sort((a, b) => (a.id < b.id ? -1 : 1));

/* ---------- 10. write ---------- */

const projectEntries = [...entries.values()].sort(byKey);
for (const e of projectEntries) {
  if (e.kind === 'variant' && !entries.has(e.variantOf)) problems.push(`variant ${e.key} points at missing ${e.variantOf}`);
  for (const d of e.dialectForms ?? []) if (!entries.get(d)?.dialectForms?.includes(e.key)) problems.push(`dialect form ${e.key} points at ${d}, which does not point back`);
  if (e.meaningFrom === 'thuum' && !thuumWords.some((w) => w.key === e.key && w.definition)) problems.push(`${e.key}: meaning from thuum but no definition there`);
  if (e.meaningFrom === 'wiki' && !wikiWords.get(e.key)?.wording) problems.push(`${e.key}: meaning from wiki but no wording there`);
}

const project = {
  pack: 'project', version, entries: projectEntries, coined, endings, spelling: spellingRules,
  grammar: grammarRulings, runeSounds, labelNotes,
};
const thuum = {
  pack: 'thuum', version,
  edition: { title: fifth.meta.title, publisher: fifth.meta.publisher, terms: fifth.meta.terms },
  words: thuumWords,
};
const wiki = {
  pack: 'wiki', version,
  site: {
    name: 'The Unofficial Elder Scrolls Pages (UESP)',
    licence: 'Creative Commons Attribution-ShareAlike 2.5',
    credit: 'Wording and translations from the Unofficial Elder Scrolls Pages (en.uesp.net), by its editors, under CC BY-SA 2.5.',
  },
  pages,
  words: [...wikiWords.values()].filter((w) => w.key).sort(byKey),
  texts: wikiTexts,
  sayings: wikiSayings,
  // Words of game text that the wiki treats as names but its dictionary does not list (corpus-oov.json, class "name").
  names: oov.oov
    .filter((x) => x.class === 'name' && !entries.has(wordKey(x.token)))
    .map((x) => ({ token: wordKey(x.token), note: 'a personal or place name, read as a name on the wiki' }))
    .sort((a, b) => (a.token < b.token ? -1 : 1)),
};
const gamePack = {
  pack: 'game-texts', version,
  notice: 'Dragon-language text from the games belongs to its owners. It is quoted here for study and commentary, and no licence in it is claimed or granted. Unofficial fan project; not affiliated with, endorsed or sponsored by Bethesda Softworks, ZeniMax Media or Microsoft.',
  texts: gameTexts,
  sayings: gameSayings,
  shouts: gameShouts,
};

mkdirSync(OUT, { recursive: true });
const sha = (s) => createHash('sha256').update(s).digest('hex');
function write(file, obj) {
  const text = `${JSON.stringify(obj)}\n`;
  writeFileSync(join(OUT, file), text);
  return { text, sha256: sha(text), bytes: Buffer.byteLength(text) };
}
const out = {
  project: write('project.json', project),
  thuum: write('thuum.json', thuum),
  wiki: write('wiki.json', wiki),
};
if (withoutGameTexts) rmSync(join(OUT, 'game-texts.json'), { force: true });
else out['game-texts'] = write('game-texts.json', gamePack);

const byLabel = Object.fromEntries(LABELS.map((l) => [l, projectEntries.filter((e) => e.label === l).length]));
const manifest = {
  format: 1,
  version,
  counts: {
    entries: projectEntries.length,
    byLabel,
    coined: coined.length,
    grammarRulings: grammarRulings.length,
    thuumWords: thuumWords.length,
    wikiWords: wiki.words.length,
    wikiTexts: wikiTexts.length,
    gameTexts: withoutGameTexts ? 0 : gameTexts.length,
    wikiSayings: wikiSayings.length,
    gameSayings: withoutGameTexts ? 0 : gameSayings.length,
    gameShouts: withoutGameTexts ? 0 : gameShouts.length,
  },
  packs: [
    {
      id: 'project', file: 'project.json', present: true,
      title: "The project's own rulings, labels and coined words",
      source: "Zu'u Tinvaak Dovah: the owner's rulings in docs/decisions-log.md and the data under research/data/",
      credit: "Zu'u Tinvaak Dovah project",
      licence: 'Creative Commons Attribution-NonCommercial-ShareAlike 4.0', licenceId: 'CC-BY-NC-SA-4.0',
      terms: 'Anyone may copy, share and adapt it for free, must give credit, must pass on the same terms, and may not sell it.',
      sha256: out.project.sha256,
    },
    {
      id: 'thuum', file: 'thuum.json', present: true,
      title: 'Definitions, word types and pronunciations compiled by Thuum.org',
      source: `${fifth.meta.title}, Thuum.org`,
      credit: 'Thuum.org and its contributors, Dragon Language Dictionary, Fifth Edition (thuum.org).',
      licence: 'Non-commercial use only, with credit to Thuum.org', licenceId: 'LicenseRef-Thuum-NonCommercial',
      terms: 'Used for non-commercial purposes only, with credit to Thuum.org. If Thuum.org or its administrator objects, this material will be removed.',
      sha256: out.thuum.sha256,
    },
    {
      id: 'wiki', file: 'wiki.json', present: true,
      title: "The wiki editors' wording and the translations of the inscriptions and dragon lines",
      source: `The Unofficial Elder Scrolls Pages (en.uesp.net): ${lexicon.meta.page}, revision ${lexicon.meta.revid}, and the word-wall and dialogue pages (${pages.length - 1} pages, revisions recorded in the pack)`,
      credit: 'The Unofficial Elder Scrolls Pages (UESP) and its editors.',
      licence: 'Creative Commons Attribution-ShareAlike 2.5', licenceId: 'CC-BY-SA-2.5',
      terms: 'Free to share and adapt with credit, under the same licence. It covers what the wiki\'s editors wrote, not the game text they quote.',
      sha256: out.wiki.sha256,
    },
    {
      id: 'game-texts', file: 'game-texts.json', present: !withoutGameTexts,
      title: "The game's own word-wall inscriptions, shouts and dragon lines",
      source: 'The Elder Scrolls V: Skyrim and its add-ons, as transcribed on the Unofficial Elder Scrolls Pages',
      credit: 'Bethesda Softworks / ZeniMax Media.',
      licence: 'No licence claimed or granted', licenceId: 'LicenseRef-Game-Text',
      terms: 'Dragon-language text from the games belongs to its owners. It is quoted here for study and commentary. This part can be left out of the app.',
      sha256: withoutGameTexts ? null : out['game-texts'].sha256,
    },
  ],
  inputs,
};
writeFileSync(join(OUT, 'manifest.json'), `${JSON.stringify(manifest, null, 1)}\n`);

if (!quiet) {
  console.log(`packs ${version}${withoutGameTexts ? ' (without game texts)' : ''}`);
  for (const [k, v] of Object.entries(out)) console.log(`  ${k}.json  ${(v.bytes / 1024).toFixed(1)} KB`);
  console.log('  entries', projectEntries.length, JSON.stringify(byLabel));
  console.log('  thuum words', thuumWords.length, ' wiki words', wiki.words.length, ' texts', gameTexts.length, ' sayings', gameSayings.length, ' shouts', gameShouts.length);
  if (problems.length) {
    console.log(`  notes (${problems.length}):`);
    for (const p of problems) console.log(`   - ${p}`);
  }
}
