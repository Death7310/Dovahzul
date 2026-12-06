// SPDX-License-Identifier: GPL-3.0-or-later
// Shared contracts of the app. ARCHITECTURE.md explains them; this file is their exact form.
// Owner: the foundation. Other agents import from here and do not edit it.

/* ====================================================================== */
/* 1. Keys, labels, small shared vocabularies                              */
/* ====================================================================== */

/** A word key: the result of wordKey(spelling). See ARCHITECTURE.md section 3. */
export type WordKey = string;

/** The id of a game text: the record id of canon-corpus.json, e.g. "ww-animal-allegiance-1". */
export type TextId = string;

export type PackId = 'project' | 'thuum' | 'wiki' | 'game-texts';

/** File names under public/packs/. */
export const PACK_FILES = {
  manifest: 'manifest.json',
  project: 'project.json',
  thuum: 'thuum.json',
  wiki: 'wiki.json',
  'game-texts': 'game-texts.json',
} as const;

/** Format number of the packs. The app refuses a manifest with another number. */
export const PACK_FORMAT = 1;

/**
 * The label every dictionary entry shows. Exactly one per entry.
 * The first six say where a word's meaning comes from; the last four say what kind of entry it is.
 */
export type Label =
  | 'game'
  | 'guide'
  | 'guide_website'
  | 'source_untraced'
  | 'later_game'
  | 'coined'
  | 'recorded_form'
  | 'variant'
  | 'name'
  | 'reserved';

/** All labels, in the order the filter shows them. */
export const LABELS: readonly Label[] = [
  'game',
  'guide',
  'guide_website',
  'source_untraced',
  'later_game',
  'coined',
  'recorded_form',
  'variant',
  'name',
  'reserved',
];

/** The short name of each label, as every screen shows it. */
export const LABEL_NAMES: Readonly<Record<Label, string>> = {
  game: 'Game',
  guide: 'Official guide',
  guide_website: 'Guide website (single source)',
  source_untraced: 'Source untraced',
  later_game: 'Later game',
  coined: 'Coined for this project',
  recorded_form: 'Recorded form',
  variant: 'Spelling variant',
  name: 'Name',
  reserved: 'Reserved',
};

/**
 * What an entry is. Fixes which labels it may carry:
 *   word, affix    -> game | guide | guide_website | source_untraced | later_game | coined
 *   recorded_form  -> recorded_form        variant -> variant
 *   name           -> name                 reserved -> reserved
 */
export type EntryKind = 'word' | 'affix' | 'recorded_form' | 'variant' | 'name' | 'reserved';

/** Which settings switch governs a piece of content. 'project' = coined words; 'game' = everything else. */
export type ContentKind = 'game' | 'project';

export type WordClass =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'pronoun'
  | 'adverb'
  | 'conjunction'
  | 'preposition'
  | 'article'
  | 'interjection'
  | 'prefix';

/** The kinds of source the Fifth Edition cites for an official definition. */
export type SourceKind = 'dialogue_file' | 'prima_guide' | 'primagames_com' | 'book' | 'shout_menu';

/** Which pack holds the text of an entry's meaning of record. */
export type MeaningSource = 'thuum' | 'wiki' | 'project';

/* ====================================================================== */
/* 2. Runes                                                                */
/* ====================================================================== */

/** The 34 runes, named by their Latin letters in upper case. */
export type RuneId =
  | 'A' | 'AA' | 'AH' | 'B' | 'D' | 'E' | 'EI' | 'EY' | 'F' | 'G' | 'H' | 'I' | 'II' | 'IR'
  | 'J' | 'K' | 'L' | 'M' | 'N' | 'O' | 'OO' | 'P' | 'Q' | 'R' | 'S' | 'T' | 'U' | 'UU' | 'UR'
  | 'V' | 'W' | 'X' | 'Y' | 'Z';

/** The 34 runes in the order of the wiki's alphabet table (dragon-alphabet.json, order_on_wiki). */
export const RUNE_IDS: readonly RuneId[] = [
  'A', 'AA', 'AH', 'B', 'D', 'E', 'EI', 'EY', 'F', 'G', 'H', 'I', 'II', 'IR',
  'J', 'K', 'L', 'M', 'N', 'O', 'OO', 'P', 'Q', 'R', 'S', 'T', 'U', 'UU', 'UR',
  'V', 'W', 'X', 'Y', 'Z',
];

/** The nine two-letter runes. Every other RuneId is a one-letter rune. The letter c has no rune. */
export const DOUBLE_RUNES: readonly RuneId[] = ['AA', 'AH', 'EI', 'EY', 'II', 'IR', 'OO', 'UU', 'UR'];

/** One step of rune text. A text in runes is a list of these, in reading order. */
export type RuneToken =
  /** One rune. `stray` marks a lone lower-case letter in the wiki's rune-case (the one case is "DiR"): read as the one-letter rune. */
  | { t: 'rune'; rune: RuneId; stray?: true }
  /** The break the apostrophe writes (a glottal stop). There is no rune for it yet: drawn as a small gap, read as "'". */
  | { t: 'break' }
  /** A gap between words. */
  | { t: 'space' }
  /** The end of a line of an inscription. */
  | { t: 'newline' }
  /** Anything with no rune: a hyphen, comma, full stop, digit, or the letter c. Shown as written. */
  | { t: 'other'; text: string };

/** The class of a spelling unit, exactly as tools/analysis/phonotactics.py units() names it. */
export type UnitClass = 'V' | 'VV' | 'Vh' | 'C' | "'";

/** One spelling unit of a word: its lower-case letters and its class. */
export interface Unit {
  text: string;
  cls: UnitClass;
}

/** What the rune chart shows for one rune. The sound is the project's rule for new words (pronunciation.json, sound_table). */
export interface RuneSound {
  rune: RuneId;
  /** The Latin letters in lower case: "a", "aa", "ah". */
  letters: string;
  /** The sound in a stressed syllable, in the International Phonetic Alphabet; for a consonant, its one sound. Null if the table has none. */
  sound: string | null;
  /** The sound in an unstressed syllable where the table gives a different one; else null. */
  unstressed: string | null;
  /** A plain-English remark, or null. */
  note: string | null;
}

/* ====================================================================== */
/* 3. The data packs (public/packs/*.json)                                 */
/* ====================================================================== */

/* ---------- 3.1 manifest.json ---------- */

export interface PackInfo {
  id: PackId;
  /** File name under public/packs/. */
  file: string;
  /** False when this build leaves the pack out (only 'game-texts' may be left out). */
  present: boolean;
  /** Plain-English name of the material: "The project's own rulings and coined words". */
  title: string;
  /** Where it comes from, with page revisions or edition where they apply. */
  source: string;
  /** The credit line to show, complete as it stands. */
  credit: string;
  /** Licence name in plain words: "Creative Commons Attribution-ShareAlike 2.5". */
  licence: string;
  /** 'CC-BY-NC-SA-4.0' | 'CC-BY-SA-2.5' | 'LicenseRef-Thuum-NonCommercial' | 'LicenseRef-Game-Text'. */
  licenceId: string;
  /** What the terms mean in one or two plain sentences (from NOTICE.md). */
  terms: string;
  /** SHA-256 of the pack file, hex; null when not present. */
  sha256: string | null;
}

export interface ManifestCounts {
  /** All project entries, and the same split by label (every label present, 0 if none). */
  entries: number;
  byLabel: Record<Label, number>;
  coined: number;
  grammarRulings: number;
  thuumWords: number;
  wikiWords: number;
  /** Translations in wiki.json. */
  wikiTexts: number;
  /** Game texts in this build: 64, or 0 when the pack is left out. */
  gameTexts: number;
}

export interface PackManifest {
  /** Always PACK_FORMAT. */
  format: number;
  /** Version of the data, equal to "version" in package.json. No build time: the packs are deterministic. */
  version: string;
  counts: ManifestCounts;
  /** Exactly four, in the order project, thuum, wiki, game-texts. */
  packs: PackInfo[];
  /** The research files read, with their SHA-256, sorted by file name. */
  inputs: { file: string; sha256: string }[];
}

/* ---------- 3.2 project.json: the project's own data (CC BY-NC-SA 4.0) ---------- */

/** One part of a recorded form or compound, in order. */
export interface FormPart {
  /** As recorded in the data, lower case: "briinah", "-ii", "se", "(plural)". */
  text: string;
  /** The key of the dictionary entry this part is, or null (endings, remarks). */
  key: WordKey | null;
  /** The id of the EndingRule this part is, or null. */
  ending: string | null;
  /** A remark recorded with the part ("vowel shortened", "ending not explained"), or null. */
  note: string | null;
}

/** One entry of the dictionary: the spine every other pack joins to. */
export interface ProjectEntry {
  key: WordKey;
  /** The spelling shown, with its capital letter and apostrophe: "Thu'um". For kind 'affix' with its hyphen: "Vo-". */
  display: string;
  kind: EntryKind;
  label: Label;
  content: ContentKind;
  /** May new words be built on it (forge-policy.json)? Null where the question does not arise. */
  mayBuildOn: boolean | null;
  /** True where the meaning rests on a single source. */
  singleSource: boolean;
  /** The later game the word comes from ("The Elder Scrolls Online"), for labels later_game and reserved; else null. */
  laterGame: string | null;
  /** Which pack holds the meaning of record. Null: no meaning is recorded (reserved words, forms seen without a meaning) or kind is 'variant'. */
  meaningFrom: MeaningSource | null;
  /** The meaning itself, only when meaningFrom is 'project' (the coined words); else null. */
  meaning: string | null;
  /** The word type, only where the project itself assigned it (the coined words); else null (see ThuumWord.wordClass). */
  wordClass: WordClass | null;
  /** How the meaning was settled (meanings.json how_settled), as recorded; or null. */
  settled: string | null;
  /** Whether the cited source has been checked (meanings.json checked), as recorded; or null. */
  checked: string | null;
  /** A recorded doubt about the entry, or null. */
  doubt: string | null;
  /** A recorded note about the entry, or null. */
  note: string | null;
  /** Kind 'variant' only: the key of the standard word. Else null. */
  variantOf: WordKey | null;
  /** Kind 'variant' only: what the data says about the variant (where it occurs, on what basis). Else null. */
  variantBasis: string | null;
  /** The other spellings of the same word where the owner ruled the spellings dialect forms, each one correct
   *  (spelling.json dialect_forms); else null. Unlike a variant, a dialect form is not marked as less standard. */
  dialectForms: WordKey[] | null;
  /** How the form divides into words and endings; for recorded forms and recorded compounds. Else null. */
  parts: FormPart[] | null;
  /** The heading of the wiki dictionary row the entry comes from, as written there ("Bahlaan, Balaan"); null if not from the wiki. */
  wikiRow: string | null;
}

/** An ending, prefix or linker the analyser recognises on game words. Each rests on a grammar ruling or a documented rule. */
export interface EndingRule {
  /** Stable id. Required ids: 'plural', 'poss-my', 'poss-your', 'poss-his', 'poss-our', 'aan', 'linker-se'. Others as the data supports. */
  id: string;
  position: 'suffix' | 'prefix' | 'linker';
  /** 'literal': one of `written` is attached. 'double-last-letter-e': the stem's last letter is doubled and e added (the plural). */
  pattern: 'literal' | 'double-last-letter-e';
  /** The standard spelling, with its hyphen: "-i'i", "-aan", "vo-"; "se" for the linker; "-e" for the plural. */
  standard: string;
  /** The spellings game text uses, lower-case letters only, longest first: ["ii"] for -i'i. Empty for the plural pattern. */
  written: string[];
  /** Plain English: "his, her or its". */
  meaning: string;
  /** The GrammarRuling this rests on, or null. */
  ruling: string | null;
  /** False where the ending is recognised and explained but not taught for new writing (-a, -ha). */
  taught: boolean;
  /** A remark, or null. */
  note: string | null;
}

/** One row of a paradigm in a grammar ruling. */
export interface GrammarForm {
  /** What the row is: "I / me", "his servant". */
  label: string;
  /** The form as the game writes it, or the form taught: "zu'u", "aarii". */
  form: string;
  /** The standard spelling where it differs from `form`: "aari'i". Else null. */
  standard: string | null;
  /** A remark recorded with the row, or null. */
  note: string | null;
}

/** An example attached to a ruling. Only the project's own examples are packed; lines quoted from the game are not (ARCHITECTURE.md section 4.5). */
export interface GrammarExample {
  text: string;
  meaning: string;
  shows: string | null;
}

/** One grammar ruling of the owner, in a form the app can show. */
export interface GrammarRuling {
  /** "G07-possessive-endings". */
  id: string;
  /** "G07 Possession: the endings on the noun". */
  area: string;
  /** Date of the ruling, YYYY-MM-DD. */
  decided: string;
  /** "provisional" and so on, as recorded. */
  status: string;
  /** The proposal number in docs/decisions-log.md, as text. */
  proposal: string | null;
  /** The rules, one plain sentence each, as recorded. */
  rules: string[];
  forms: GrammarForm[];
  examples: GrammarExample[];
  /** The evidence in one paragraph, or null. */
  basis: string | null;
  /** Why the ruling was made, or a note recorded with it; or null. */
  note: string | null;
}

/** One of the six words coined for this project, in full (forge-words.json). */
export interface CoinedWord {
  key: WordKey;
  /** How it is used: "a separate possessive word before the noun, like ok (his) and ek (her)". */
  use: string;
  builtFrom: string[];
  coinedBy: string;
  /** Date, YYYY-MM-DD. */
  coined: string;
  status: string;
  /** The proposal number in docs/decisions-log.md, as text. */
  proposal: string | null;
  /** The owner's reasoning in the owner's words, or null. */
  reasoning: string | null;
  /** How it is said, as recorded: 'nist ("neest"), one syllable, by the rule for new words'. */
  said: string;
  /** Its standard rune spelling. */
  runes: RuneId[];
  /** The note of the checks made (checks.note and checks.sound_pattern), or null. */
  checksNote: string | null;
}

/** The standard-spelling and apostrophe rules (spelling.json). */
export interface SpellingRules {
  /** The four sentences of the spelling rule. */
  rules: string[];
  apostrophe: {
    /** The ruling in full. */
    ruling: string;
    /** The words whose standard spelling has u'u. */
    words: { key: WordKey; display: string; meaning: string }[];
    /** Words with one long u, written uu, and why. */
    longU: { display: string; meaning: string; basis: string }[];
    /** How a break is written in runes: the sentences as recorded. */
    inRunes: string[];
    /** The ruling on -i'i and -i'il. */
    possessiveEndings: string;
    /** Where the forge accepts an apostrophe. */
    inNewWords: string;
    /** What is not decided. */
    notDecided: string;
  };
  /** Forms left unexplained and not taught ("hinde"). */
  unexplained: { form: string; note: string }[];
  /** Words with two correct spellings, as dialect forms, by the owner's ruling. */
  dialectForms: {
    ruling: string;
    whatItMeans: string[];
    groups: { wikiRow: string; meaning: string; forms: { key: WordKey; display: string; inGameText: number }[]; sourcesSay: string }[];
  };
}

export interface ProjectPack {
  pack: 'project';
  version: string;
  /** Sorted by key. Keys are unique. */
  entries: ProjectEntry[];
  /** The six coined words in full, sorted by key. Each key is also an entry with label 'coined'. */
  coined: CoinedWord[];
  endings: EndingRule[];
  spelling: SpellingRules;
  /** The ten rulings, in the order of grammar-rulings.json. */
  grammar: GrammarRuling[];
  /** One row per rune, in the order of RUNE_IDS. */
  runeSounds: RuneSound[];
  /** What each label means, in one plain sentence (word-status.json meta.grades, and the project's wording for later_game and coined). */
  labelNotes: Record<Label, string>;
}

/* ---------- 3.3 thuum.json: data compiled by Thuum.org (non-commercial, credit) ---------- */

/** How a word is said. International Phonetic Alphabet; a space separates syllables; ˈ marks the main stress. */
export interface Pronunciation {
  /** The form taught. */
  taught: string;
  /** Other forms accepted. */
  alsoAccepted: string[];
  /** Forms heard in the game's voice acting, where recorded. */
  heardInGame: string[];
  /** The Fifth Edition's first form where the project teaches another (the six words with u'u); else null. */
  dictionaryForm: string | null;
  /** A note recorded with it, or null. */
  note: string | null;
}

/** A further sense of a word beside its meaning of record. */
export interface OtherSense {
  meaning: string;
  /** Where the sense comes from and its standing, as recorded: "from the untraced word list; kept as a second sense by the owner's ruling". */
  label: string;
}

/** Thuum.org's own commentary. Never the meaning of record; always shown as commentary credited to Thuum.org. */
export interface ThuumCommentary {
  marker: 'commentary';
  expandedDefinition: string | null;
  connotations: string | null;
  notes: string | null;
}

export interface ThuumWord {
  /** wordKey(heading). Always the key of a ProjectEntry. */
  key: WordKey;
  /** The Fifth Edition's heading as printed. */
  heading: string;
  /** The official definition as the Fifth Edition quotes it. Null where it prints none, or where the copy misprints it. */
  definition: string | null;
  /** A remark printed inside the official definition, or null. */
  definitionRemark: string | null;
  /** What the copy prints where that is a known misprint, or null. */
  misprintInCopy: string | null;
  /** The kinds of source the Fifth Edition cites. */
  sourceKinds: SourceKind[];
  /** The citations as printed. */
  citations: string[];
  wordClass: WordClass | null;
  /** The type as the Fifth Edition prints it: "strong verb". */
  typeAsPrinted: string | null;
  /** True for a strong verb or adjective, false for a weak one, null where it does not say. */
  canAlsoBeNoun: boolean | null;
  /** The roles the word may take (word-types.json roles_allowed). */
  roles: WordClass[];
  pronunciation: Pronunciation | null;
  /** Further senses that rest on the Fifth Edition. */
  otherSenses: OtherSense[];
  /** A recorded doubt about the Fifth Edition's entry, or null. */
  doubt: string | null;
  /** Null where the entry has no commentary. */
  commentary: ThuumCommentary | null;
}

export interface ThuumPack {
  pack: 'thuum';
  version: string;
  /** Title, publisher and edition, for credit. */
  edition: { title: string; publisher: string; terms: string };
  /** Sorted by key. Keys are unique. */
  words: ThuumWord[];
}

/* ---------- 3.4 wiki.json: text of the UESP wiki's editors (CC BY-SA 2.5) ---------- */

export interface WikiPage {
  /** "Lore:Dragon Language". */
  title: string;
  /** The revision the text was read from. */
  revid: number;
}

export interface WikiWord {
  /** Always the key of a ProjectEntry. A wiki row with several spellings gives one WikiWord per spelling. */
  key: WordKey;
  /** The row heading as the wiki writes it: "Bahlaan, Balaan". */
  row: string;
  /** The wiki editors' wording of the meaning. The meaning of record where the entry's meaningFrom is 'wiki'; otherwise a note, present only where it differs. */
  wording: string | null;
  /** Meanings only the wiki gives, each with its standing. */
  otherSenses: OtherSense[];
  /** Index into WikiPack.pages. */
  page: number;
}

export interface WikiText {
  /** The id of the GameText this translates. */
  id: TextId;
  /** The translation, one string per line as the wiki breaks it. */
  translation: string[];
  /** True only where the game itself gives the translation (the in-game book). */
  givenByGame: boolean;
  /** Where the translation comes from, as recorded: "translation as given on the wiki page". */
  source: string;
  /** The English of the taught word or words, as the wiki gives it. */
  teachesMeanings: string[];
  /** The wiki's note on the text, or null. */
  note: string | null;
  /** Index into WikiPack.pages. */
  page: number;
}

export interface WikiPack {
  pack: 'wiki';
  version: string;
  site: { name: string; licence: string; credit: string };
  pages: WikiPage[];
  /** Sorted by key. Keys are unique. */
  words: WikiWord[];
  /** Sorted by id. One per game text. */
  texts: WikiText[];
  /** Words of game text the wiki reads as names that the dictionary does not list. Sorted by token. */
  names: { token: string; note: string }[];
}

/* ---------- 3.5 game-texts.json: the game's own texts (removable component) ---------- */

export interface GameText {
  id: TextId;
  kind: 'word_wall';
  /**
   * The inscription in the wiki's rune-case, one string per line, exactly as recorded:
   * upper case = one rune, lower-case pair = one two-letter rune ("DOVahKiiN"). Never altered.
   */
  runeCase: string[];
  /** The source's own Latin-letter line where it gives one that differs from the runes (the in-game book); else null. */
  latin: string[] | null;
  /** The shout the wall teaches, by its game name: "Animal Allegiance". Null where none. */
  shout: string | null;
  /** Which word of the shout the wall teaches (1, 2 or 3), or null where not recorded. */
  teachesIndex: number | null;
  /** The word or words taught, as recorded: ["Raan"]. */
  teaches: string[];
  /** The taught words as they stand in runeCase: ["RaaN"]. */
  highlighted: string[];
  /** Where the wall stands, as recorded; or null. */
  location: string | null;
  /** "Skyrim", "Skyrim: Dawnguard", "Skyrim: Dragonborn"; or null. */
  game: string | null;
  /** True: seen in play. False: found only in the game files. Null: not recorded. */
  seenInPlay: boolean | null;
}

export interface GameTextsPack {
  pack: 'game-texts';
  version: string;
  /** The notice that goes with game text (NOTICE.md). */
  notice: string;
  /** The 64 distinct inscriptions, sorted by id. */
  texts: GameText[];
}

/* ---------- 3.6 the packs as loaded ---------- */

export interface LoadedPacks {
  manifest: PackManifest;
  project: ProjectPack;
  thuum: ThuumPack;
  wiki: WikiPack;
  /** Null when the build leaves the game texts out. Every screen must work with null. */
  gameTexts: GameTextsPack | null;
}

/* ====================================================================== */
/* 4. The dictionary as joined by the engine                               */
/* ====================================================================== */

/** The two content switches of the settings. */
export interface ContentSwitches {
  showGame: boolean;
  showProject: boolean;
}

/** One dictionary entry with everything the packs say about it. */
export interface DictEntry {
  key: WordKey;
  display: string;
  kind: EntryKind;
  label: Label;
  content: ContentKind;
  /** The meaning of record, resolved through project.meaningFrom. For a variant: the meaning of its standard word. Null where none is recorded. */
  meaning: string | null;
  /** Which pack the text of `meaning` comes from (for credit); null with a null meaning. */
  meaningFrom: MeaningSource | null;
  /** thuum.wordClass, or project.wordClass for a coined word; for a variant, that of its standard word. */
  wordClass: WordClass | null;
  /** Keys of the entries that are variants of this one, sorted. */
  variants: WordKey[];
  /** Keys of the recorded forms that have this entry among their parts, sorted. */
  forms: WordKey[];
  project: ProjectEntry;
  thuum: ThuumWord | null;
  wiki: WikiWord | null;
  coined: CoinedWord | null;
}

/** The joined dictionary. Holds only entries the content switches allow. */
export interface Dictionary {
  /** Sorted by key. */
  entries: DictEntry[];
  byKey: ReadonlyMap<WordKey, DictEntry>;
  endings: EndingRule[];
  /** The keys whose standard spelling has an apostrophe, mapped from the same spelling without it ("thuum" -> "thu'um"). */
  withoutApostrophe: ReadonlyMap<string, WordKey>;
  /** Names the wiki reads in game text that are not entries (WikiPack.names), token -> note. Empty when the game content is off. */
  names: ReadonlyMap<string, string>;
}

/** The standard word behind a spelling. */
export interface StandardMatch {
  /** The standard entry (never of kind 'variant'). */
  entry: DictEntry;
  /** 'exact': the spelling is the standard. 'variant': a recorded variant. 'no_apostrophe': the standard has an apostrophe the spelling lacks. */
  via: 'exact' | 'variant' | 'no_apostrophe';
  /** The variant entry, when via is 'variant'; else null. */
  variant: DictEntry | null;
}

/* ====================================================================== */
/* 5. Analysis of a word from a text                                       */
/* ====================================================================== */

/**
 * word: a dictionary word as it stands.        variant: a recorded variant or a spelling without its apostrophe.
 * recorded_form: a form the data records, with its parts.
 * inflected: a word plus one or more endings, by rule.   prefixed: a prefix plus a word, by rule.
 * compound: two to four dictionary words written together (with or without the linker se).
 * name: a proper name.                          unknown: none of these.
 */
export type AnalysisKind =
  | 'word'
  | 'variant'
  | 'recorded_form'
  | 'inflected'
  | 'prefixed'
  | 'compound'
  | 'name'
  | 'unknown';

export interface AnalysisPart {
  /** The letters of the token this part covers, lower case, as written. */
  text: string;
  role: 'word' | 'ending' | 'prefix' | 'linker';
  /** The dictionary entry this part is (the standard entry, for a variant spelling); null for endings and unknown parts. */
  entry: DictEntry | null;
  /** The rule this part follows, for role ending, prefix or linker; else null. */
  ending: EndingRule | null;
  /** The meaning of this part in plain English, or null where none is recorded. */
  meaning: string | null;
}

export interface Analysis {
  /** The token as written, lower-cased Latin letters: "bormahii". */
  token: string;
  kind: AnalysisKind;
  /** The main dictionary entry: the word itself, its standard word, the recorded form, or the stem. Null for compound, unknown, and a name that is not an entry. */
  entry: DictEntry | null;
  /** The standard spelling of the whole token where it differs from the token as written ("bormahi'i", "thu'um"); else null. */
  standard: string | null;
  /** In order, covering the whole token. One part for kind word, variant, name; empty for unknown. */
  parts: AnalysisPart[];
  /** 'recorded': the data records this reading. 'rule': it follows a ruling or documented rule. 'guess': a mechanical cut into words; say so. */
  certainty: 'recorded' | 'rule' | 'guess';
  /** One to three plain-English sentences, complete without anything added by the screen. */
  explanation: string;
}

/** One piece of a line of game text. */
export type TextSegment =
  | {
      t: 'word';
      /** As written in rune-case: "RaaN". A hyphenated word that is one dictionary entry stays one segment. */
      written: string;
      /** Lower-cased: "raan". */
      latin: string;
      runes: RuneToken[];
      analysis: Analysis;
      /** True where this is a word the wall teaches. */
      taught: boolean;
    }
  | {
      t: 'sep';
      /** Spaces, hyphens, commas and full stops between words, as written. */
      text: string;
      runes: RuneToken[];
    };

export interface AnalysedText {
  id: TextId;
  /** One list of segments per line of GameText.runeCase. */
  lines: TextSegment[][];
}

/* ====================================================================== */
/* 6. Search                                                               */
/* ====================================================================== */

export interface SearchOptions {
  /** Keep only entries with one of these labels. Empty or absent: all labels. */
  labels?: readonly Label[];
  /** 'dragon': match dragon spellings only. 'english': meanings only. Default 'both'. */
  field?: 'both' | 'dragon' | 'english';
  /** At most this many hits. Default: no limit. */
  limit?: number;
}

export interface SearchHit {
  entry: DictEntry;
  /** What matched: the entry's own spelling, the meaning of record, a further sense, or the wiki's wording. */
  matched: 'spelling' | 'meaning' | 'sense' | 'wording';
  /** 0 exact, 1 starts with the query, 2 a whole word inside, 3 anywhere. Hits are sorted by rank, then by key. */
  rank: 0 | 1 | 2 | 3;
}

/* ====================================================================== */
/* 7. The engine API (src/engine/index.ts must satisfy this)                */
/* ====================================================================== */

export interface EngineApi {
  /** The key of one spelling. The one rule of ARCHITECTURE.md section 3. */
  wordKey(spelling: string): WordKey;
  /** Cut a word into spelling units, exactly as phonotactics.py units() does. */
  units(word: string): Unit[];
  /** Standard Latin spelling (any case, several words and lines allowed) -> rune tokens. */
  latinToRunes(text: string): RuneToken[];
  /** Rune tokens -> standard Latin spelling in lower case. Two separate U or I runes in a row are a break: "u'u", "i'i". */
  runesToLatin(tokens: readonly RuneToken[]): string;
  /** The wiki's rune-case transcription -> rune tokens, rune by rune as written. */
  parseRuneCase(text: string): RuneToken[];
  /** The wiki's rune-case transcription -> the Latin letters as written: lower-cased, nothing added or removed. */
  runeCaseToLatin(text: string): string;
  /** Join the packs into one dictionary, leaving out what the switches turn off. */
  buildDictionary(packs: LoadedPacks, switches: ContentSwitches): Dictionary;
  /** The standard word behind a spelling, or null if the dictionary has none. */
  findStandard(spelling: string, dict: Dictionary): StandardMatch | null;
  /** Explain one word of a text. Never throws; an unexplained token gives kind 'unknown'. */
  analyseToken(token: string, dict: Dictionary): Analysis;
  /** Cut a game text into words and separators and explain every word. */
  analyseText(text: GameText, dict: Dictionary): AnalysedText;
  /** Search by dragon word or English meaning. An empty query gives every entry the labels allow, sorted by key. */
  searchDictionary(dict: Dictionary, query: string, options?: SearchOptions): SearchHit[];
}

/* ====================================================================== */
/* 8. The rune components (src/glyphs/index.ts exports Rune and RuneText)   */
/* ====================================================================== */

export interface RuneProps {
  rune: RuneId;
  /** Height as a CSS length. Default "1em". */
  size?: string;
  /**
   * The accessible name. Default: the rune's Latin letters in lower case ("aa").
   * Null hides the rune from assistive technology: only for a rune inside an element that already carries the name.
   */
  label?: string | null;
  class?: string;
}

export interface RuneTextProps {
  tokens: readonly RuneToken[];
  /** The accessible name of the whole text: its Latin letters. Required. */
  label: string;
  /** Height of one rune as a CSS length. Default "1em". */
  size?: string;
  class?: string;
}

/* ====================================================================== */
/* 9. Routes (hash routing; src/ui/shell/router.ts)                         */
/* ====================================================================== */

export type Route =
  | { name: 'home' }
  | { name: 'dictionary'; q: string; label: Label | null }
  | { name: 'word'; key: WordKey }
  | { name: 'runes' }
  | { name: 'convert' }
  | { name: 'practice' }
  | { name: 'read' }
  | { name: 'text'; id: TextId }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'not-found'; hash: string };

/* ====================================================================== */
/* 10. The store (src/store/index.ts must satisfy StoreApi)                 */
/* ====================================================================== */

export const APP_ID = 'zuu-tinvaak-dovah';

/** localStorage keys. Nothing else is written to the device. */
export const STORAGE_KEYS = {
  settings: 'ztd.settings.v1',
  progress: 'ztd.progress.v1',
} as const;

export interface Settings extends ContentSwitches {
  schema: 1;
  /** "The game's own content". Default true. */
  showGame: boolean;
  /** "This project's additions". Default true. */
  showProject: boolean;
  /** True once the unofficial-project notice of the first run has been closed. Default false. */
  noticeSeen: boolean;
  /** When the last backup file was made, ISO 8601; null if never. */
  lastBackup: string | null;
}

/** Practice record of one rune. */
export interface RuneProgress {
  /** Times shown. */
  seen: number;
  /** Times answered correctly. */
  correct: number;
  /** Correct answers in a row, now. */
  streak: number;
  /** Review box 0 to 5: 0 new or just missed, 5 well known. */
  box: number;
  /** When last answered, ISO 8601. */
  last: string;
}

export interface PracticeProgress {
  schema: 1;
  /** Only runes that have been practised appear. */
  runes: Partial<Record<RuneId, RuneProgress>>;
  /** When last changed, ISO 8601; null if never. */
  updated: string | null;
}

/** The backup file. JSON, UTF-8, named zuu-tinvaak-dovah-backup-YYYY-MM-DD.json. */
export interface BackupFile {
  app: typeof APP_ID;
  kind: 'backup';
  /** 1. A file with a higher number is refused with a plain message. */
  schema: 1;
  /** When the file was made, ISO 8601. */
  created: string;
  /** "version" of package.json at the time. */
  appVersion: string;
  settings: Settings;
  progress: PracticeProgress;
}

/** 'granted': the browser has promised to keep the data. 'not-granted': it may clear it. 'unsupported': the browser cannot say. */
export type PersistenceStatus = 'granted' | 'not-granted' | 'unsupported';

export interface StoreApi {
  /** The settings of a first run: both switches on, notice not seen, no backup. */
  defaultSettings(): Settings;
  /** Read the settings from the device; defaults where nothing or something unreadable is stored. Never throws. */
  loadSettings(): Settings;
  /** Write the settings to the device. Returns false if the browser refused. */
  saveSettings(settings: Settings): boolean;
  /** Empty progress. */
  emptyProgress(): PracticeProgress;
  /** Read practice progress from the device; empty where nothing or something unreadable is stored. Never throws. */
  loadProgress(): PracticeProgress;
  /** Write practice progress to the device. Returns false if the browser refused. */
  saveProgress(progress: PracticeProgress): boolean;
  /** Pure: the progress after one answer. Correct moves the rune up one box (5 at most); wrong sends it to box 0. */
  recordAnswer(progress: PracticeProgress, rune: RuneId, correct: boolean, now: Date): PracticeProgress;
  /** Pure: the backup file for these settings and this progress. */
  makeBackup(settings: Settings, progress: PracticeProgress, now: Date): BackupFile;
  /** Pure: the file name for a backup made at `now`. */
  backupFileName(now: Date): string;
  /** Pure: read a backup file's text. Throws an Error whose message is plain English if the text is not a usable backup. */
  parseBackup(text: string): BackupFile;
  /** Write a backup's settings and progress to the device. Returns false if the browser refused. */
  restoreBackup(backup: BackupFile): boolean;
  /** Has the browser granted persistent storage? */
  getPersistence(): Promise<PersistenceStatus>;
  /** Ask the browser for persistent storage and report the result. */
  requestPersistence(): Promise<PersistenceStatus>;
  /** Fetch the packs from the app's own files (relative to the page; no other network use). Rejects with a plain-English Error. */
  loadPacks(): Promise<LoadedPacks>;
}

/** What every screen reads through useApp() (src/store/app.ts). */
export interface AppState {
  packs: LoadedPacks;
  /** The dictionary joined under the current content switches. */
  dict: Dictionary;
  settings: Settings;
  /** Change settings; saved to the device at once; `dict` follows the switches. */
  setSettings(patch: Partial<Settings>): void;
  progress: PracticeProgress;
  /** Replace the practice progress; saved to the device at once. */
  setProgress(progress: PracticeProgress): void;
}
