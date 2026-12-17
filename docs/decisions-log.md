# Decisions log

Proposals are put to the project owner one at a time. Each is recorded here with its outcome. "Tap" means the owner accepted the recommendation as written.

## Queue

Items 1 to 15 arise from the Dragon Language Dictionary, Fifth Edition (Thuum.org), which the owner supplied on 2026-11-15. The rest are the decisions still open from section 12 of `docs/design-proposal.md`.

| # | Proposal | Status |
|---|---|---|
| 1 | Where the dictionary is kept, and the public repository (replaces A0) | Decided 2026-11-15 |
| 2 | Re-grade each word's status from the official sources the dictionary cites (replaces A3) | Accepted 2026-11-15 |
| 3 | Words to add that the wiki dictionary lacks | Accepted 2026-11-15 |
| 4 | Words only the wiki has: keep, re-file or mark unconfirmed | Accepted 2026-11-15 |
| 5 | Spelling conflicts | Accepted 2026-11-17 |
| 6 | Meanings: official definitions in place of wiki readings | Accepted 2026-11-17, with an addition |
| 7 | Word types | Accepted 2026-11-17, flexibility chosen |
| 8 | Pronunciation convention | Accepted 2026-11-17, with a condition |
| 9 | The apostrophe and the UU rune | Ruled by the owner 2026-11-18, differently from the recommendation |
| 10 | Pronouns | Accepted 2026-11-18; 'its' and 'their' carried into 11 |
| 11 | Possession | Settled 2026-11-20 |
| 11b | Question words and how questions are formed (raised by the owner 2026-11-18) | Settled. Question order ruled 2026-11-18: all three of the game's ways are correct. Five question words accepted 2026-11-19 |
| 12 | Verb forms | Accepted 2026-11-20 |
| 13 | Articles, plurals, adjectives, "not" and commands | Accepted 2026-11-20 |
| 14 | A guard against English-centred gap-filling, and community vocabulary | Accepted 2026-11-22 |
| 15 | Corrections to the design proposal | In hand 2026-11-22; no decision needed |
| 16 | A1, the constitution | Accepted 2026-11-22 |
| 17 | A2, licences | Accepted 2026-11-22 |
| 18 | A5, installers, spending and the permanent address | Ruled 2026-11-23: standalone programs on all three systems are the end goal; a web app first is acceptable |
| 19 | A7, names | Ruled 2026-11-23: the name is Zu'u Tinvaak Dovah. No borrowing from real languages |
| 20 | A6, the game texts pack | Accepted 2026-11-23: included, as a component that can be taken out |
| 21 | A9, where invented words appear | Ruled 2026-11-23: both kinds of content on by default, with a setting to remove either |
| 22 | A10, a lawyer's review | Declined 2026-11-23: the open licences are attached and the project goes ahead |
| 23 | Go-ahead to build and release | Given by the owner 2026-11-23 |
| 24 | The first build: what it does, and what it needs from the owner | Built 2026-12-05; the owner answered all four items 2026-12-06 (section 24). Publishing waits on one setting the owner switches on |
| 25 | The programs for Windows, Mac and Android | Asked for by the owner 2026-12-07 ("give me the Android apk, windows exe, and the dmg for my specific mac"); built and tested (section 25) |
| 26 | The course: teaching the language to read, in the manner of a conversation course | Asked for by the owner 2026-12-08; built (section 26); released in version 0.2.0 at the owner's word ("yes"). The six choices made by the project tapped by the owner 2026-12-09 |
| 27 | A translator, which ruling 14.4 had ruled out | Asked for by the owner 2026-12-10 ("Let's also add a translator"); the owner chose both directions with safeguards, amending 14.4; built (section 27) |
| 28 | An update button, so each program can update itself | Asked for by the owner 2026-12-10 ("Add an update button so it can just update remotely"); built (section 28) |
| 29 on | The order of sources where the game is silent (the part of A8 still open); further rulings on the language; the tasks only the owner can do | Queued |

## 1. Where the dictionary is kept, and the public repository

**Facts.** The dictionary states no licence. This repository is public. The design proposal says nothing of Thuum.org's is copied without a written licence, and its administrator is the person the project will be asking for one.

**Done before the answer.** The dictionary was read and compared entry by entry with the wiki data, and only the comparison was stored (`research/data/fifth-edition-reconciliation.json`).

**Options.**

- (a) The owner makes the repository private. The dictionary file and its full parsed contents are then stored in it as a working reference. Nothing of its authors' own writing goes into the app until a licence is granted.
- (b) The repository stays public. The dictionary stays out of it and only checked facts are kept.
- (c) Everything is added to the public repository now. Not advised: it publishes someone else's unlicensed work, against the legal report.

**Recommendation.** (a).

**Outcome, 2026-11-15.** The owner stated that Thuum.org claims no intellectual property over the dictionary and that it is free for anyone to use for any non-commercial purpose, as stated on its website and by its administrator personally. On that basis the dictionary and its parsed contents were added to the repository, with credit and marked for non-commercial use. The basis is recorded in `research/sources/thuum/ATTRIBUTION.md`. Repository visibility was left as it is.

Two things follow. The administrator's own wording is to be added to the attribution file when the owner has it. And the non-commercial condition must be carried into the licence decision (A2), because the open licences recommended there allow selling: Thuum.org's material has to stay in its own files under its own terms, or the project's content licence has to be non-commercial too.

## 2. How each word's standing is graded

**Ruling, accepted 2026-11-15 ("tap").** A word's meaning has one of four grades, by where its official definition comes from:

1. **Game**: the game's own material (developer notes in the game files, in-game books, the Shouts menu).
2. **Guide**: the printed official guide, with no game source.
3. **Guide website**: only the guide publisher's online word list. Official, but marked as resting on a single source.
4. **Unconfirmed**: no official definition found.

Grades 1 to 3 may be used as building parts in the forge. Grade 4 may not until the owner rules on each word. Words from later games keep the wiki's reading and are labelled by game. No cited definition replaces a wiki meaning until the game source has been checked (proposal 6).

**Applied.** `research/data/word-status.json`, built by `tools/reconcile/grade_words.py`: 378 game, 166 guide, 54 guide website, 21 unconfirmed, 26 later game, 12 waiting on proposal 4. This replaces decision A3 of the design proposal.

## 3. Words the dictionary has that the wiki lacks

**Ruling, accepted 2026-11-15 ("tap").** Of the 36 Fifth Edition entries missing from the wiki dictionary:

- 10 compounds and set forms defined in the game's developer notes are added as vocabulary, graded Game, with their parts recorded.
- 2 words from the printed guide are added, graded Guide.
- 6 words found only on the guide's website are added, graded Guide website, with the single-source mark.
- 11 place names go to the list of names, not the vocabulary.
- 4 spelling variants wait for proposal 5, and 3 entries with no printed definition are recorded as forms seen, with no meaning.

**Applied.** `research/data/lexicon-additions.json`, built by `tools/reconcile/build_additions.py`. Each added word was checked against a game text where it occurs; the readings agree, except Vosaraan, noted under proposal 6.

## 4. Words the wiki has that the dictionary lacks

**Ruling, accepted 2026-11-15 ("tap").** Of the 59:

- 21 forms of words the project already has are filed under their base word as recorded forms, not as separate entries.
- 11 words from a later game, with a meaning given in that game, are kept as vocabulary, graded Game, labelled with the game, and usable in the forge. Laar, Miir and Nihnzey move here from Unconfirmed.
- 10 later-game words with no recorded meaning are reserved: recorded, never given an invented meaning, and their spellings not reused for new words.
- 7 words from the untraced list with nothing else behind them stay Unconfirmed.
- Shor goes to the list of names. Ros is kept, graded like a guide word, single source. Au is kept, graded Game, with a note that it may be a misprint of nau. Vun is kept with a doubt mark and is not built on.
- 6 spelling variants and errors wait for proposal 5.

**Applied.** `research/data/word-status.json` now reads: 390 game, 168 guide, 54 guide website, 7 unconfirmed, 10 reserved, 21 recorded forms, 1 name, 6 waiting on proposal 5.

## 5. Spelling

**Ruling, accepted 2026-11-17 ("tap").**

Part 1, four words the sources spell differently. The standard spellings are Krivaan (murderer), Tiiraaz (sad), Tovitaan (searcher, single source) and Daanik (doomed). Kriivaan, Tiiraz, Tovinaan and Daniik are recorded as variants.

Part 2, the rule for slips in the game's own text:

- Each word has one standard spelling: the one the developer notes or the guide give, or failing that the most frequent in game text.
- The course teaches only the standard, and the forge checker accepts only the standard in new writing.
- Game texts are never altered. They are shown as written, and a rare spelling is marked as a variant of its standard word.
- A variant is not a separate word. Nall, Thurri and Quethsegol stop being entries of their own; Quethsegol stays as written inside the place name Quethsegol Ahrol.
- Hinde is left as an unexplained form and is not taught.

**Applied.** `research/data/spelling.json` (11 standard spellings with their variants and counts, the unexplained form, and eight further cases the Fifth Edition reports, to be checked against game text). The six waiting rows of `word-status.json` are now marked as variants. Krivaan, Tiiraaz and Tovitaan are added to `lexicon-additions.json`, which now has 21 vocabulary entries.

## 6. Which meaning counts

**Ruling, accepted 2026-11-17 ("tap"), with an addition from the owner.**

The rule:

1. The meaning of record is the official definition from the best source: the game's own material, then the printed guide, then the guide website.
2. Where the wiki only words it differently, its wording is kept as a note.
3. Where two games give a word different senses, both are kept, each labelled with its game.
4. Thuum.org's commentary (expanded definitions, connotations, notes) is shown as commentary, credited to Thuum.org, never as the meaning of record.
5. Nothing is replaced blind. A definition the copy misprints is not used, and one that rests only on the printed guide or the guide website is marked as taken on the Fifth Edition's word.

The seven words: Bel "summon", Mindol "thought", Mindok "think", Mindoraan "understanding", Vosaraan "do not wait", Sov "spent" with "shock" as a later-game sense, Kun "moonlight" with "light" as an unconfirmed inference.

**The owner's addition.** Bel, Mindol and Mindok are fine to keep, and: "we can keep things created by the community... that's how language naturally evolves." Applied here by keeping the older meanings of those three words ("foul", "trick", "know") as a second, labelled sense beside the meaning of record. Where those older meanings came from is not known; the wiki cites a list it calls an official Bethesda dictionary, hosted on a fan archive.

**Owner's principle, recorded for later proposals.** Things created by the community can be kept. This is carried into proposal 14 and decision A4, and it raises the question of the seven words still graded Unconfirmed.

**Applied.** `research/data/meanings.json`, built by `tools/reconcile/build_meanings.py`: 570 words where the sources agree, 14 where the official wording is taken and the wiki wording kept as a note, 7 ruled individually (the seven above, counting Rok, whose sense "word" the Fifth Edition calls the guide's mistake for rot, in place of Vosaraan, which is in the added words), and 6 where the copy misprints the definition and the wiki reading stands until the publisher's file is re-read.

## 7. Word types

**Ruling, 2026-11-17.** The owner's answer: "opt for the flexibility a language is."

- The Fifth Edition's word types are the project's starting types, credited to Thuum.org.
- Each word has a class and, for verbs and adjectives, a note of whether it can also serve as a noun (strong) or not (weak, because a separate noun exists).
- **Flexibility.** A word may be used in every role the system allows, whether or not the game shows that use. Uses attested in game text are recorded as information, not as a limit.
- In the forge a new verb or adjective is strong unless a separate noun for the same idea exists.
- Known errors are fixed: zu'u is a pronoun, not a verb as this copy prints it.

**Applied.** `research/data/word-types.json`, built by `tools/reconcile/build_word_types.py`: 646 entries (274 nouns, 172 verbs, 128 adjectives, 21 pronouns, 19 adverbs, 16 prepositions, 11 conjunctions, 3 articles, 1 interjection, 1 prefix); 255 strong and 41 weak. The 26 types that could not be read at first were read from the table layout. Twenty-one words the Fifth Edition does not cover have no type yet and are listed in the file.

**Not done.** The types were not checked against how each word is used in game text. That check belongs with the sentence checker; under this ruling any use the game shows is allowed in any case.

**Consequence noted.** The more roles a word may take, the fewer mistakes a sentence checker can catch, since more word sequences count as correct.

## 8. Pronunciation

**Ruling, accepted 2026-11-17 ("tap"), with a condition from the owner.**

1. The Fifth Edition's per-word pronunciations are this project's reading convention, credited to Thuum.org.
2. Where its table and its entries disagree, the entries are followed: e as in "bed", ei as in "eye", q as "kw", u'u as one long "oo" or two syllables with no catch.
3. Where an entry lists several pronunciations, the first is taught and the rest are accepted.
4. Stress is taught as marked in the entries and described as a tendency.
5. It is labelled everywhere as a convention, not official.
6. For new words the pronunciation is worked out from the spelling by rule.

**The owner's condition.** "The assumption here is that at some point people will go and listen to the game." So the convention stays open to that evidence. What is heard in the game is recorded per word, with the speaker and the line. A form heard in the game is accepted. Where the game consistently contradicts the taught form, the taught form changes in a numbered release. The listening pass is no longer needed before lessons are written.

**Applied.** `research/data/pronunciation.json`, built by `tools/analysis/pronunciation_rule.py`: the taught and accepted pronunciations of 644 entries, an empty `heard_in_game` list on each for listening reports, and the rule for new words.

**How well the rule for new words works**, by five-fold cross-validation over the 644 entries (learned from four fifths, tried on the rest):

- Every sound right when the stress is known: 92 percent.
- Every sound right with stress put on the first syllable: 89 percent; 90 percent counting any pronunciation the entry lists.
- Stress cannot be worked out from spelling. Of 305 words of two or more syllables, the first syllable is stressed in 63 percent (71 percent counting any listed pronunciation); no simple rule tried does more than three points better, and 54 words list more than one stress position. The dictionary ties stress to a word's root. In the forge the coiner declares a new word's parts, so stress goes on the root; for a new root the default is the first syllable.
- The commonest misses are unstressed a (full or weak), oo (two values in the dictionary: koor, toor, joor against pook, folook, loost), and a few words where the dictionary gives a an "ah" quality.

## 9. The apostrophe

**The owner's ruling, 2026-11-18**, in place of the recommendation. In the owner's words: where there is a glottal stop between the two u's, "put an apostrophe. Even if they don't do it in the game or inscription, we're doing this from linguistic principles, so we want there to be a level and a degree of consistency. If a person just doesn't write it that way, that's fine, but the standard will be with an apostrophe in between the two U's."

So:

- The apostrophe between two u's writes a break in the voice, a glottal stop. Where that sound is made, the standard spelling has the apostrophe, whatever the game or an inscription writes.
- Two u's with no break are one long u, written uu.
- Writing a word without its apostrophe is accepted, but is not the standard.

**Which words.** Six have the apostrophe: zu'u, thu'um, su'um, du'ul, strundu'ul, tu'um. Gravuun and Volunruud do not: the reading convention gives each one long u, and the Fifth Edition says of gravuun that it "should not be spoken as three syllables or with a glottal stop".

**What follows from the ruling, as applied.**

- Pronunciation. The Fifth Edition lists the one-syllable form of the six words first ("thoom"). For the spelling and the sound to agree, the form with the break is now the one taught, and the one-syllable form stays accepted. This changes how proposal 8 applies to these six words.
- New words. The forge accepts an apostrophe only between two u's, and only where the coiner declares a break.
- Runes. A break is written with two separate U runes; the single double-U rune is one long u. The runes have no sign for the apostrophe, so a break mark joins the list of new signs to design. The Throw Voice word wall and a High Hrothgar banner write these words with the double-U rune; both are recorded as variants and shown as written.
- Not decided: whether a break may be written between other vowels (a'a, i'i). The games have no such word.

**Applied.** `research/data/spelling.json` (section `apostrophe`) and `research/data/pronunciation.json` (the six words, and the rule for new words).

## 10. Pronouns

**Ruling, 2026-11-18.** The owner went through the proposal point by point and accepted each:

1. One form serves as both subject and object: zu'u is "I" and "me"; likewise mu, hi, rok, rek, nii.
2. Nust is "they" and niin is "them".
3. Hi is "you" for one person or many, "in the same way" as English.
4. An object pronoun may be left out where the meaning is clear.
5. Reflexives use the plain pronoun. Nimaar is kept for "itself".
6. Dovah for "me" is for role play. The owner: "It doesn't mean yourself. You're not a dragon, you're a person."

On the seventh point the owner did not leave "its" and "their" as gaps. The owner proposed coining **niist** for "their", by analogy with nust and niin, if no such word exists, and asked whether there is a rule for possession. Both are carried into proposal 11. Checked: niist is not an existing word, occurs in no text, has no word one letter away, and its shape is attested (kriist, nust).

**Applied.** `research/data/grammar-rulings.json`, the first entry of the project's grammar rulings, marked provisional, with each form's counts as subject and object in game text and a note of which uses are the project's convention.

## 11. Possession

**Settled 2026-11-18: the word for "their" is niist.** The owner weighed ust, which follows the pattern of ok and ek, and chose niist: "I basically made a combination, where it's ni, and then the st from nust. So we're gonna go with NIIST." It is the first word coined for the project, recorded in `research/data/forge-words.json` as ratified in the founding batch. It is said "neest", in one syllable.

**Answered for the owner.** The doubled i is one long "ee" sound with its own single rune. None of the 80 words that contain it has a break inside it, so by the ruling on proposal 9 it takes no apostrophe. Zaamiil is two syllables: zaa-miil.

**Ruled 2026-11-19: the doubled i in the endings.** Asked whether i and ii should sound different (leave them alike, or hold a doubled vowel longer), the owner chose neither: "we're going to treat the i'i like thu'um, like a glottal stop." How far this reaches was put back to the owner, because the two readings differ greatly. Applied only to the possessive endings, -ii becomes -i'i and -iil becomes -i'il, and my, his and your differ by ear; 13 forms in game text are affected and stay shown as the game wrote them. Applied to every doubled i, it would respell 80 dictionary words and about one word in ten of all game text, and 20 of the 136 words of power, which are all one syllable today, would become two syllables.

**Settled 2026-11-20: it reaches the endings only.** The owner: "let's go with 1." The possessive endings are now -i (my), -i'il (your), -i'i (his, her, its) and -u (our), with a glottal stop between the two i's and the apostrophe written in the standard spelling. Inside a word the doubled i is unchanged. A noun ending in ii takes the stop and the rest of the ending (zii, zii'il). The 13 forms in game text stay shown as the game wrote them and are accepted variants. Recorded in `research/data/grammar-rulings.json` (G07-possessive-endings), with the standard spelling of each of the 13 forms; the apostrophe rule in `spelling.json` and the reading convention in `pronunciation.json` are updated to match.

**Accepted 2026-11-20 ("this seems fine"): the rest.** Both ways of showing possession are standard, the separate word before the noun or the ending on it. "Its" is the ending -i'i, with no separate word. Hin is the standard "your" and him a rare variant. For "of" between two nouns do is the general word, and se joins the parts of a compound. Recorded in `research/data/grammar-rulings.json` (G07-possession) with examples.

## 11b. Questions

**Ruled 2026-11-18: how a question is formed.** The owner: "all three methods." A question may be formed in any of the three ways the game shows, and all are correct: a question word first; the verb moved in front of the subject; or a statement said with a questioning tone. Recorded in `research/data/grammar-rulings.json`.

**Accepted 2026-11-19 ("tap"): five question words.** Waar what, wil where, wuz when, wul why, wed how. Each is the game's own answer word with w in front (daar this, til there, ruz then, ful so, med like), to sit beside the game's wo (who) and wen (whose). None was an existing word or occurred in a game text. They are recorded in `research/data/forge-words.json` as ratified in the founding batch, with the words each is one letter from. The game's fod and rul (when) and kolos (in which) stay as joining words.

## 12. Verbs and time

**Ruling, accepted 2026-11-20 ("this also seems good").**

1. A verb has one form; it does not change for person or number.
2. Marking time is optional. The plain verb can mean present, past or ongoing, and the checker never marks an unmarked verb wrong.
3. Past: drey + verb. Future: fen + verb. Solemn future: fent + verb.
4. "Have done" may be said with lost + verb or with the ending -aan; the game uses both.
5. A new -aan form simply adds -aan. The game's irregular forms (kriaan, mahlaan, naako) are kept.
6. "To" before a verb is wah + verb.
7. Los ("is", "are") may be left out where the meaning is clear; kos is "be" after fen and fent.
8. The ending -a or -ha for "to" is not taught for new sentences. Vokriiha and funta are recognised and explained.

Recorded in `research/data/grammar-rulings.json` (G09-verbs-and-time) with a game example for each point.

## 13. The small rules

**Ruling, accepted 2026-11-20 ("this also all works").**

- Articles. "The" and "a" are optional and usually left out; fin and aan when wanted; faal for names and reverence.
- Plural. Optional. To mark it, double the last letter and add e. A noun ending in a vowel stays unchanged (the project's convention; the game shows none). Muz is taught as it is; bruniike and hinde are recorded as written and not taught as patterns.
- Describing words go before the noun; after it is accepted.
- Ni is "not", before the verb, or after drey, dreh or fen. Nid is "no" before a noun.
- A command is the plain verb. "Don't" is verb + ni or dreh ni + verb; both are correct.

Recorded in `research/data/grammar-rulings.json` as five provisional rulings, each with game examples.

## 14. How new words get made, and community vocabulary

**Ruling, accepted 2026-11-22 ("This seems acceptable").**

How a new word is made:

1. A new word starts from a sentence, not from a word list. A proposal must include the dragon-language sentence the word is needed for.
2. Before coining, try what the language already has. Where English has two words for what the language treats as one idea, no new word is made.
3. A coined word is defined by how it is used, with an explanation and examples, not by a single English word.
4. The app has no automatic sentence translator. Dictionary lookup stays.
   *Amended by the owner 2026-12-10 (item 27):* the app reads any dragon-language text word by word, and drafts English into the dragon language by rule from the dictionary and the rulings, labelled as a draft. It never makes a word: an English word the dictionary lacks is shown as a gap. Dictionary lookup stays.
5. The first batch of missing words comes from the course's own conversation scenes. Lists of basic English concepts are a cross-check.

Community vocabulary:

6. The retired Thuum.org fan vocabulary is a source of candidates, not a set of accepted words. A fan word comes in through the same door as any other, with credit to its maker. This replaces decision A4 of the design proposal.
7. The seven words that were graded Unconfirmed (naas, raal, um, unraak, viint, vindahlheim, vos) are kept and usable, labelled "source untraced".

**Applied.** `research/data/forge-policy.json` gathers the forge's rules from this and earlier rulings. `word-status.json` now reads: 390 game, 168 guide, 54 guide website, 7 source untraced, 10 reserved, 21 recorded forms, 6 variants, 1 name; 618 of the 657 entries may be built on.

**Decisions of the design proposal now settled or replaced:** A0 (the repository stays public; the dictionary is included with credit, for non-commercial use), A3 (replaced by proposal 2), A4 (replaced by point 6 above), A8 (the sources for filling gaps: covered by points 1 to 6), C7 (the comparison with Thuum.org's dictionary: done). C3, the listening pass, is no longer needed before lessons (proposal 8).

## 16. The constitution

**Accepted 2026-11-22 ("tap").** Points 1 to 8: game text is the base; every word carries a visible label of where it comes from; checks decide what may be proposed and only the owner ratifies; a new word needs a sentence it is used in, the founding batch excepted; each ruling is published with its reason; grammar rulings are provisional until one release in use; a ratified word never changes its form or meaning and can only be retired; only the owner can change the rules of the official edition. Point 9, succession, is to be written before the first release.

Until the first numbered release, everything decided so far can still be changed. The text is `docs/constitution.md`.

## 17. Licences

**Accepted 2026-11-22 ("tap").** Three kinds of material, three answers:

- Files built from the wiki editors' text stay under the wiki's share-alike licence, with credit. Not a choice.
- Files built from Thuum.org's dictionary are for non-commercial use only, with credit, on the basis the owner reported.
- The project's own work: lessons, rulings and coined words under Creative Commons Attribution-NonCommercial-ShareAlike 4.0; program code under the GPL, version 3 or later; the font, when made, under the Open Font License with its name reserved.

This replaces the fully open licence recommended in the design proposal. The reasons: Thuum.org's material is non-commercial only, and the owner wants nobody to make money from the project. The costs put to the owner: other share-alike projects cannot merge the content; "commercial" is not sharply defined in law; the code alone could still be sold. Until someone else contributes, the owner can change this; afterwards not without the contributors' agreement.

**Applied.** `NOTICE.md` says which terms cover which files, including the files that draw on more than one source; the licence texts are in `LICENSES/`; the README is updated.

## 18. Installing and the end goal

**The owner's ruling, 2026-11-23.** "We want this to be a standalone program on Mac, on Windows, on Android. We want it to work and function on all three of them independently without an internet connection. And so if you have to do that with a web address first or web app first, fine, we can do that. But the end goal is what I stated."

So: standalone programs for Mac, Windows and Android that run with no connection are the committed end goal, not an optional later stage. A web app may come first as a step toward it. The same program is the core of both: the web app is wrapped to make the standalone programs.

What this commits the project to, by system (research report 13; checked in review in November 2026): on Windows, a free listing in the Microsoft Store, which needs an identity check, or an installer from the project's own site that shows a security warning; on Android, a developer account with identity documents and a one-time fee of 25 dollars, or a file from the project's own site that a user must allow by hand; on Mac, 99 dollars a year to Apple for an installer with no warning, or an installer that the user must approve in System Settings. The owner has not yet said what to spend or which accounts to open; those choices come when the programs are packaged.

The address question (a free GitHub address or the owner's own) was not answered. With standalone programs as the goal the address matters less, because an installed program does not depend on it.

**Corrections to earlier entries.** Decision A8 was recorded under item 14 as settled. Only part of it was: that what the language already has is tried first, and how fan vocabulary is treated. The order of sources where the game is silent (analogy inside the language, then simplified English structure, then Old Norse and Old English patterns for word-building and style) and the rule that word forms are never borrowed from real languages have not been put to the owner and are back in the queue. On the High Hrothgar banner: the Fifth Edition says it spells tu'um with the double-U rune; the project's own record of the banner does not show which runes it uses. On kogaan: the developer's note "blessings (thankfully)" is quoted in the Fifth Edition's usage section for a line of Paarthurnax; the official definition itself is "Blessing".

## 19. The name, and borrowing

**The owner's ruling, 2026-11-23.** "We will go with 'Zu'u Tinvaak Dovah' as the name. We don't borrow words from English or other real languages. Maybe daedric but no borrowing from real languages."

- **The name is Zu'u Tinvaak Dovah, "I speak dragon".** All three words are the game's: zu'u (I), tinvaak (speak), dovah (dragon). It was the owner's own, offered in place of the three candidates.
- **Checked.** A web search found no app or product of that name or named Tinvaak; fans use the compound Dovahtinvaak, "dragon-speech", for the language. A search of trademark listings found registrations for "The Elder Scrolls" and none for a term beginning Dovah, but those listings were third-party copies, not the registers themselves. A search of the registers themselves is still to be done before release.
- **No word is borrowed from English or any other real language.** This settles that part of decision A8 and is recorded in `research/data/forge-policy.json`.
- **Borrowing from the game world's own languages** is not ruled out and not yet decided. Daedric in the games is an alphabet used to write English, not a stock of words.

Still open from A8: the order of sources where the game is silent on how a sentence is built.

## 20. The game's own texts

**The owner's ruling, 2026-11-23.** "Everything about this app is non-commercial use, so it's completely free. We're never going to charge anything, so you can use the scripts, make it a component that can be taken out. Eventually I'll try and develop a script that can replace it."

- The game's inscriptions, dialogue lines and songs are included in the app.
- They are a separate component that can be taken out, and the app must work without it.
- The app is and stays free of charge.
- The owner intends in time to write original texts that can replace the game's.

Taken as accepted with it, since the owner raised no objection: a game text is always shown with its words explained or inside an exercise, never as bare text; and there is a routine for complaints, with a public contact, an answer within two days, and a one-step way to publish the app without the component. The two-day answer is a commitment on the owner's part and was pointed out as such.

Said to the owner in reply: being free of charge lowers the risk and does not remove it. It is one thing a court weighs, and rights holders tolerate free fan work more readily, but it is not a permission. The removable component is the protection.

## 21. Where invented words appear

**The owner's ruling, 2026-11-23**, in place of the recommendation (which was to ask on first launch). "You can just have a button in settings that removes one or the other content, but by default they're both on."

- Both kinds of content are on by default: what the games contain, and what this project adds.
- A setting lets the user remove either kind.
- Everything the project adds stays labelled as such whether or not the setting is used (constitution, rule 2).

## 22 and 23. No lawyer's review; the go-ahead to build

**The owner's words, 2026-11-23.** "Its an open license that needs to be attached. Go ahead and build an release unless there is anything else needed for approval."

- **No lawyer's review.** The licences the owner chose are attached (`LICENSES/`, `NOTICE.md`), and the project goes ahead on that. Said to the owner earlier and still true: those licences cover the project's own work, not the game's material, which the project uses without a licence from its publisher.
- **The go-ahead.** Building starts, with the first release being the reader and reference described in the design proposal (stage A): the dictionary with its labels, the rune chart and converter, the 64 inscriptions with every word explained, rune practice, backup and restore, and the notices.
- **The reversible defaults of the design proposal are taken as accepted** with the go-ahead, and can be changed at any time: lesson texts drafted by the assistant and approved by the owner; submissions through a free GitHub account, with a file route; a weekly target in place of streaks; at most two words per concept and no brand-new stems for modern concepts; the four items left out of the first version; the course written for English-speaking learners; no new letter-runes for now.
- **Access granted the same day:** the wiki's image server, so that reference pictures of the 34 runes can be viewed. The pictures are for measuring only and are not put in the repository; the project's runes are drawn fresh.

**What still needs the owner**, none of it holding up the start of building: the macOS and Android versions of the owner's devices; turning on the website for the repository when the first version is ready, which is the act that makes it public; testing on the owner's own devices; and, for standalone programs later, the accounts and fees set out under item 18.

## 24. The first build (stage A)

**Built 2026-12-05** under `app/`; `app/ARCHITECTURE.md` describes it. It is the reader and reference of the go-ahead: the dictionary (711 entries, each with its label and where its meaning comes from), the rune chart and converter, the 64 word-wall inscriptions with every word explained, settings with the two content switches on by default, backup and restore, and the notices. It installs from the browser and works with no connection. Unit tests (46) and a browser test at phone and desktop width, including a reload with the network off, pass. A build without the game texts also works.

How the rulings were applied, where the data needed a reading:
- **Spelling variants.** The ten cases in `spelling.json`, the six variant rows of `word-status.json`, and Him as a variant of Hin (ruling G07-possession) are shown as variants that point to their standard word. Thuri, which `spelling.json` makes the standard of thurri but which has no wiki row, is shown as a recorded form of thur with the ending -i.
- **The meaning of record** is the one in `meanings.json`, credited to the Fifth Edition or the wiki where its text matches theirs, and otherwise shown as the project's choice from the sources listed.
- **Inscription words.** Of 1,122 words in the 64 inscriptions, 1,108 are read straight from the dictionary, 9 by the rulings on endings, and 5 are shown as "not yet explained" rather than guessed: ahtiir, bormahil, draa (how the book Myth no More writes drey in runes), moron, unlaad. Names the wiki reads in the inscriptions but the dictionary lacks are shown as names.

**What needed the owner, and the owner's answers (2026-12-06):**
1. **Reference pictures of the 34 runes.** The access granted under item 23 was not enough: the wiki's image server answers automated requests with a bot check, which this project does not try to get around. *Answered:* the owner supplied a screenshot of the rune table on the wiki's Lore:Dragon Alphabet page. **Done.** Each rune is now drawn by the project from six kinds of claw mark (`app/src/glyphs/shapes.ts`); only where each mark sits and which way it runs was measured from the screenshot. The wiki draws that table with its own web font; no font file and no outline data were opened. The screenshot is not in the repository. Practice is open.
2. **Seven wiki rows that hold two spellings with no ruling on which is standard.** *Ruled:* "just treat them as dialectical differences." **Done.** In `spelling.json` (`dialect_forms`), as an exception to the one-standard-spelling rule for these seven words only: each spelling is correct, neither is a variant, both share the row's meaning, and the course and forge accept either. Each word page links the other spelling. Found while applying it, and shown on the word pages: three of the fourteen spellings never occur in game text (Hadrim, Midrot, Vokri; they come from the guide and the wiki row); the wiki calls Pahklok a typo, and the Fifth Edition has no heading for Pahklok, Hadrim, Daanii, Vazah or Vokri. The owner may want to look again at Pahklok in particular.

   | Row | Meaning | In game text |
   |---|---|---|
   | Daan, Daanii | doom | 3, 2 |
   | Hadrim, Hahdrim | mind | 0, 1 |
   | Midrot, Midun | loyalty | 0, 1 |
   | Pahklok, Pahlok | arrogance, arrogant | 1, 3 |
   | Unslaad, Unahzaal | unending, ceaseless, eternal | 18, 1 |
   | Vahzah, Vazah | true | 2, 1 |
   | Vokri, Vokrii | restore | 0, 4 |
3. **The remark run into the meaning of Unslaad, Unahzaal.** *Ruled:* "fix it." **Done, at the source.** The fault was in the wiki parser: a remark the wiki prints in small type straight after a footnote was joined to the word before it. That happened on seven rows (Un, Unslaad, Us, Vaal, Vaaz, Voth, Wah). `tools/ingest/parse_lexicon.py` now keeps such a remark apart, and its independent check in `verify_counts.py` applies the same rule. `tools/reconcile/build_meanings.py` keeps a small-print note out of a meaning of record and records it as `wiki_note`; only Unslaad, Unahzaal is affected: "Unending/Ceaseless/Eternal", with the note "Unslaad is the more common form." Every other derived research file was regenerated and compared: none changed except the input hash recorded in `canon-phonotactics.json`.
4. **Publishing.** *Ruled:* "make it public." The repository is already public. The site is published by `.github/workflows/pages.yml`: on every push to the default branch it runs the tests, builds the app and puts it on GitHub Pages. **Waiting on one setting:** GitHub lets only the owner turn Pages on, and this project's access cannot change the setting. The owner opens the repository on GitHub, Settings, Pages, and under "Build and deployment" sets Source to "GitHub Actions"; then re-runs the workflow (Actions, "Publish the app", Run workflow). The app's address will then be https://death7310.github.io/Dovahzul/.

Also fixed while finishing: in practice, answering a question could change the question being answered, because recording the answer picked a new rune. The question now stays fixed until "Next". Unit tests: 51; the browser test now also checks practice and a dialect word page.

## 25. The programs for Windows, Mac and Android

**Asked 2026-12-07:** the owner asked the project to switch on the website itself and to deliver an Android package, a Windows program and a Mac disk image "for my specific mac".

**The website.** Not possible from the project's side. GitHub's setting that switches Pages on can be changed only by the owner: the project's access refuses it, and pushing a `gh-pages` branch is no longer a reliable way to switch it on. It stays with the owner: Settings, Pages, Source: GitHub Actions.

**The programs** are built from the same app on GitHub's own machines by `.github/workflows/programs.yml`, tested there, and published on the repository's Releases page, once per version (`app/ARCHITECTURE.md`, section 11).
- *Windows:* an installer for 64-bit Windows 10 and 11 (Electron). It installs for the person's account only.
- *Mac:* one disk image for both Apple silicon and Intel Macs, macOS 13 or later. The owner's Mac could not be looked at from here, so one file was built that runs on either kind.
- *Android:* Android 7.0 or later. It asks for no permissions, so it cannot use the internet. (Amended by item 28: it now asks for internet access and for permission to install its own updates, both used only by the update button.)
- *Tests:* each desktop program opens the main screens on Linux, Windows and macOS and checks that nothing is fetched from another site. The Android program is checked on an Android 15 emulator.

**What the owner should know:**
- *Unsigned programs.* None of the three is signed with a paid developer certificate (Apple $99 a year; Windows code-signing certificates cost more), so each system warns once on first opening. The release notes say how to get past each warning. Signing can be added later without changing the programs.
- *The Android signing key.* Until the repository has a permanent key (the secrets `ANDROID_KEYSTORE_B64` and `ANDROID_KEYSTORE_PASSWORD`), each build is signed with a key made for that build. A later version then installs only after the earlier one is removed, and removing it deletes the program's progress unless a backup was saved first. A permanent key has been made and given to the owner privately; it is not in the repository. (Amended 2026-12-17: that key was lost with a session's machine before any release used it. A new permanent key was made, kept by the owner, and is described in `android/SIGNING.md`.)
- *The icon* is still the placeholder letter Z.

## 26. The course

**Asked 2026-12-08:** "add a portion where you're using the most up-to-date linguistical methods in order to teach a person the language. In a format that's like similar to Mango, if that is the best framework and dynamic, we don't necessarily need an audio component, but using the runes, reading them natively, and then having the translation."

**Is Mango's format the best framework?** Not on the evidence. Mango's own evidence of effect is one efficacy study it commissioned, run by outside academics but not peer reviewed, and with no comparison against another method. What Mango does on screen, though, lines up with findings that are well tested: a real sentence built up word by word, each word and its meaning in the same colour, then the whole sentence with its translation, then recall. The course keeps that presentation and builds the teaching from the research in `research/09`, `research/10` and `research/15`, not from Mango's claims.

**What was built** (`app/src/engine/course.ts`, `exercises.ts`, `schedule.ts`; screens in `app/src/ui/learn/`; `app/ARCHITECTURE.md` section 12). A new **Learn** section: 99 lessons in 13 units, all from the game's own material, nothing written by the project.
- *Unit 1, the runes (7 lessons).* Five runes a lesson, each with its letters and sound, then up to four real words made only of runes met so far, then practice. Teaching a new script as an explicit letter-to-sound code is what made adults read and generalise in trials with artificial scripts (Taylor, Davis & Rastle 2017; Rastle et al. 2021).
- *Lessons 8 to 99, real lines.* Each lesson reads up to three lines of a word wall, then shouts and lines dragons speak, with at most six new words (mean 5.6), then two lines from earlier lessons with no new words, for fluency (Nation 2007). Each line is shown in runes, built up one word at a time with the word's meaning beneath it in the word's own colour, a card for each new word, and a grammar card where one of the owner's rulings first applies; then the whole line with its English. 542 words are taught; by the end every one of the 64 walls, 163 dragon lines and 56 shouts with known meanings has been read.
- *Practice.* Questions mixed: rune to letters and back, with the most similar runes as the wrong choices (Brunmair & Richter 2019); word to meaning; meaning to word, built from rune tiles when the word is short (Webb 2009); a line's words put in order; a line read in runes alone and matched to its English. The answer is shown after every miss and the question asked again later (Pashler et al. 2005).
- *Read it natively.* Every lesson ends with its lines in runes only, no letters, no glosses; a word can be tapped for its meaning and the English shown on request.
- *Review, spaced over days.* Each rune and word met comes back the next day, then after 3, 7, 14, 30, 60, 120 and 240 days while it is recalled; a miss sends it back to one day (Kim & Webb 2022; Rawson, Dunlosky & Sciartelli 2013).
- *Progress as capability* (design proposal 5.5): words met and known, and word walls the learner can read.
- Progress is kept on the device and goes into backups; older backups still restore. Unit tests: 69. The browser test now works through lesson 1 to the end at phone and desktop width and checks the backup holds the course; the desktop and Android self-tests open a lesson.

**Six choices the project made, each reversible. Tapped, all six, by the owner 2026-12-09 ("tap all six"):**
1. **A plain review schedule, not FSRS.** The design proposal (5.3) named FSRS. The project used fixed growing gaps instead: no trial shows FSRS produces more learning, expanding and equal gaps do not differ on average (Latimier et al. 2021), and the evidence that matters is gaps of days and relearning on several days. FSRS can replace it later without touching the lessons.
2. **The order is computed.** Lessons go by how common their new words are in the game's dragon text, and a wall once begun is finished before another is begun. No person chose the order.
3. **Fus Ro Dah opens the lines (lesson 8)**, out of that order, because most learners already know it.
4. **"Known" and "readable".** A word is known after correct recall on three separate days, the last at least a week after the one before (the starting value in 5.3). A wall counts as readable once every rune and word in it has been recalled on two days.
5. **Latin letters fade.** Letters show under a word until each of its runes has been recalled on two days (or reached box 3 in rune practice); a setting can keep them always or drop them from the start (van de Pol, Volman & Beishuizen 2010).
6. **What a gloss is.** Under each word, the first sense of its meaning of record, shortened; endings are shown by their meaning ("-s", "my"). The English of a dragon's line is the UESP editors' translation (CC BY-SA, credited). A shout has no translation of record, so its English is its three meanings in order, labelled as the dictionary's meanings word by word. Lines whose recorded text holds editorial marks ("Rek/Rok") or a word with no known meaning are left out.

**Limits, plainly.**
- The course has not been tried by a single learner. The design proposal's pass mark for this stage (pilot testers read an unseen inscription unaided) is untested. **Proposed next:** three to five testers take lessons 1 to 20 over two weeks; measure review accuracy at 7 and 30 days and reading of a wall not yet taught.
- No audio, as asked; pronunciation is shown in IPA where the project has it.
- The game's corpus is small: many words are met in only one or two real lines, fewer than the eight to ten meetings that reliable learning from reading needs (`research/15`). Graded text written for the course (design proposal 5.7) would fix this; it is not written.
- How much of a text a reader must know is less settled than often claimed: Hu & Nation (2000) proposed 98%, a larger study found no threshold (Schmitt, Jiang & Grabe 2011), and a 2025 replication found no reliable difference between 90, 95 and 98% (Webb, Pellicer-Sánchez & Wang 2025). The course avoids the question by teaching every word before its line.
- Not yet done from stage C of the build order: a sentence checker for writing, and a weekly target the learner sets (design proposal 5.5).

**Released 2026-12-08 as version 0.2.0**, on the owner's "yes": the programs for Windows, Mac and Android with the course. Version 0.1.0 for Android was signed with a key made for that build, so on Android 0.1.0 must be removed before 0.2.0 is installed (the release notes say so, with the backup step).

## 27. The translator

**Asked 2026-12-10:** "Let's also add a translator."

**The conflict, put to the owner first.** Ruling 14.4 said the app has no automatic sentence translator. The reason was Thuum.org's history: a submission system built around a word-for-word translator fed about 6,000 fan words that were later abandoned (section 14; design proposal, research note 2). The owner was offered three courses: Dragon to English only, which 14.4 allows; both directions with safeguards, which amends 14.4; or no translator. **The owner chose both directions with safeguards (2026-12-10).** Ruling 14.4 is amended to match (section 14).

**Why by rule, and not a trained translator.** All the dragon-language text in the game, as packed here, is about 2,000 words: 1,109 on the 64 word walls, 699 in dragons' spoken lines and 186 in shouts. Translators that learn from examples need far more parallel text than that. Neural translation does worse than older statistical systems when training data is scarce, and needs much more of it to catch up (Koehn & Knowles 2017, "Six challenges for neural machine translation", the challenge of the amount of training data; doi:10.18653/v1/W17-3204). Where a language has no such corpus, the established approach is rule-based transfer: a bilingual dictionary and written rules, as in the Apertium platform (Forcada et al. 2011, *Machine Translation* 25(2), 127–144; doi:10.1007/s10590-011-9090-0). The translator here is a small instance of that approach. It is limited to the owner's rulings, and every step can be checked.

**What was built** (`app/src/engine/translate.ts`; screen `app/src/ui/translate/`; `app/ARCHITECTURE.md` section 13). A new **Translate** section, `#/translate`.
- *Dragon to English, any text.* Each word is read by the same analyser as the Read section and the course, and the result is a literal reading made from each word's first meaning in order. The screen shows:
  - each line in runes with Latin letters;
  - a list of the words, each with its label, its explanation and a link to the dictionary;
  - which words could not be explained;
  - when a line is one of the game's own, that it is, with the line's translation of record and its credit.
- *English to Dragon, a draft by rule.*
  - *Contractions and endings.* Contractions are opened ("don't" becomes "do not"). English endings are traced back to the plain word, so "wolves" is found under "wolf" and "fought" under "fight".
  - *Dictionary words.* Each English word or phrase of up to four words is looked up through an index of the dictionary's meanings, which holds 725 English words and phrases. Game words rank first, then the printed guide and the project's ratified words, then the rest. Among equals, words that are more common in the game's text come first.
  - *The rulings applied:*

    | Ruling | What it covers |
    |---|---|
    | G06 | pronouns |
    | G07 | "my", "your" and the rest as separate words; "its" as the ending -i'i; "the dragon's wing" turned into "wing of dragon" with do |
    | G08 | the plural, by doubling the last letter and adding e |
    | G09 | drey for the past, fen and fent for the future, lost for "have done", los and lost for "is" and "was", the -aan form after them, and wah before a verb |
    | G11 | the question words |
    | G12 | ni before the verb, and nid |
    | G14 | articles left out |
    | G20 | "don't" as a command |

  - *How the draft is shown.*
    - It is drawn in runes, with Latin letters under each word and the English beneath.
    - It is labelled **"A draft by rule, not a line from the game … checked for form, not for meaning"**.
    - Each piece is explained, with the ruling it follows.
    - Where the dictionary or a ruling offers more than one word, the reader can choose another (ek or rek for "her"; fod, rul or wuz for "when"). The draft keeps that choice.
  - *Read back.* The draft is read back word by word by the analyser, which knows nothing of the English. This is a check that every word is a dictionary word or a form the rulings make, and the tests require it of every draft they make.
- *The safeguards.*
  1. **It never makes a word.** An English word the dictionary has no word for is shown as a gap ("[computer]"), drawn as an empty box, and left out of the runes and of the copied letters. The screen says why and links to the dictionary.
  2. **Names.**
     - A word the dictionary has as a name is used as recorded.
     - A capitalised word inside a sentence is kept as written as a name. Since "Alduin is the World-Eater" gives "[Alduin] los Lein [eater]", a word after a hyphen is never taken as a name.
     - At the start of a sentence a capital proves nothing, so the word is a gap until the reader marks it as a name.
  3. **Gaps are not a word list.** The gaps are not collected, counted or sent anywhere. The app has no submission channel. Ruling 14.1 is unchanged: a new word starts from the dragon-language sentence it is needed for, and only the owner ratifies it.
  4. **Labels everywhere.** Every word in a draft shows its label (game, guide, coined and so on). The draft as a whole is labelled as not from the game.
- *Tests.* 29 unit tests in `app/tests/translate.test.ts`:
  - 14 English sentences with their expected drafts;
  - gaps and names;
  - choices that stay on their English word;
  - a check that the analyser explains every word in every draft.

  The browser test drafts sentences at phone and desktop width, chooses another word, marks a name and reads a shout. The desktop and Android self-tests open a draft.

**Learners and translators.** Studies of learners writing in a second language found that machine translation helps when they compare its output with their own and are told its limits (Lee 2020, *Computer Assisted Language Learning* 33(3), 157–175; doi:10.1080/09588221.2018.1553186). Those studies used English and a commercial translator, so they bear on this design only by analogy. The piece-by-piece explanations and the read-back are meant to do the job of that comparison.

**Limits, plainly.**
- **Form, not meaning.** A draft can be well formed and still not say what was meant. Nobody who knows the language checks it, and the game has no native speaker to ask.
- **English word order.** Apart from possessives and ni, the draft keeps the English order. The rulings settle no other order, so the draft does not invent one.
- **Idioms are translated word for word.** "Give up" gives "ofan [up]". Words with no ruling, such as "can", "would" and "must", are gaps unless the dictionary has them.
- **Sense.** The draft takes the dictionary word ranked first for an English word, which may be the wrong sense. The others are offered.
- **Small coverage.** Common English words such as "know", "go", "sleep", "can" and "because" have no word in the dictionary, so most everyday sentences have gaps. The gaps are the honest result: the game's vocabulary is small. Filling them is the forge's work, one sentence at a time, and the translator does not do it.
- **Literal readings.** The Dragon to English reading is literal. It does not reorder words or smooth the English.

## 28. The update button

**Asked 2026-12-10:** "Add an update button so it can just update remotely."

**What was built** (`desktop/update.cjs`, `desktop/main.cjs`, `desktop/preload.cjs`; `android/.../Updater.java`; `app/src/platform/update.ts`, `app/src/ui/settings/UpdateSection.tsx`; `app/ARCHITECTURE.md` section 14). Settings, under **Version and updates**, has a **Check for updates** button. Nothing is checked until it is pressed. When it is pressed, the program asks GitHub for the repository's latest release and says either that this is the newest version or which version is available and how big it is, with a link to what is new. A second button then does the update, after the screen has said what will happen.
- *Windows:* the program downloads the installer, checks it, closes, and runs it silently with the installer's own update switches. The installer replaces the program and opens it again. The program is installed for the person's account only, so no administrator prompt appears.
- *Mac:* Electron's built-in updater on the Mac (Squirrel.Mac) works only with programs signed with a paid Apple certificate, and this one is not (section 25). So the program downloads the disk image, checks it, and closes; a small script then waits for it to close, mounts the image, copies the new app beside the old one and swaps them, putting the old one back if any step fails. Then it opens the new app. If the app is running from the disk image, from a temporary location macOS moved it to, or from a folder the person cannot change, it cannot replace itself. It then downloads the image, opens it, and the person drags the app onto Applications as on first install.
- *Android:* the app downloads the package and checks it. It also checks that the package is this app, that its version number is higher, and that it is signed with the same key as the copy installed. Then it hands the package to Android's installer, which asks the person to confirm. The first time, Android asks the person to allow the app to install updates ("Allow from this source"); the screen says where that setting is.
- *The web version* asks its own site for a newer version through its service worker. When one has been fetched, a button reloads the page to use it.
- Settings, practice and course progress are kept, because they are stored apart from the program's files.

**Safeguards.**
1. **Only when pressed.** No program checks at start or in the background. Every program works with no connection, as ruling 18 requires. The update button is the only thing that uses the internet, and only when the person presses it.
2. **Only this repository.** The programs ask one address, `api.github.com/repos/Death7310/Dovahzul/releases/latest`, and download only from `github.com/Death7310/Dovahzul/releases/download/`. A file is taken only if its name carries the release's version and the right ending for the system.
3. **A checksum on every download.** GitHub records a SHA-256 checksum for each release file. The download is checked against it and against its size, and is deleted if either differs.
4. **The page cannot choose the file.** The page can ask the program only to check, and to install what the check offered. The program decides which file, from where and how. It answers only its own page.
5. **On Android, the signer.** The app refuses a package not signed with its own key, and so does Android's installer.

**What the checksum does not do.** The checksum comes from GitHub, the same place as the file. It catches a download that is broken or altered on the way. It does not protect against someone who takes over the repository and publishes a release: they would publish the checksum too. Research on software updaters treats that as the main risk, and the defence it proposes is signatures made with keys kept away from the server (Cappos et al. 2008, "A look in the mirror: attacks on package managers", *Proceedings of the 15th ACM Conference on Computer and Communications Security*, 565–574, doi:10.1145/1455770.1455841; Samuel et al. 2010, "Survivable key compromise in software update systems", *Proceedings of the 17th ACM CCS*, 61–72, doi:10.1145/1866307.1866315). On Android, the signer check is that defence: a release made without the private key, which is not in the repository, is refused. The Windows and Mac programs have no signing key, so on those two the repository owner's GitHub account is the only safeguard. It should be protected with two-factor sign-in. Signing the desktop programs (section 25) would close this gap.

**Privacy.** Pressing the button sends one request to GitHub, and a second when the person chooses to update. GitHub sees the internet address and the program's name ("zuu-tinvaak-dovah-updater"). Nothing about the person, their settings or their progress is sent. The screen says this beside the button.

**What changed in the programs.**
- *Android* now asks for internet access and for permission to request installs. Both are used only by the button. The page still loads only the files packed inside the app, and every other request it makes is refused, as before. The WebView's Safe Browsing and usage reports are switched off, so the WebView makes no connections of its own.
- *Windows and Mac:* the desktop self-tests on GitHub's machines now press the button. They check that the only outside requests go to `api.github.com`.
- *Tests on GitHub's machines:*
  - Windows: the release installer is installed silently, then updated over itself.
  - Mac: the swap is run with the real disk image and the system's own tools, and the result must pass `codesign --verify`. Other tests make each step fail and check that the old app is kept.
  - Android: the emulator presses the button and reads the answer on screen.
  - Unit tests: 12 in `desktop/test/update.test.cjs` and 6 in `app/tests/update.test.ts`.

**Limits, plainly.**
- **The first update is by hand.** Version 0.2.0 has no button, so the next version has to be downloaded and installed the old way. From then on, each program can update itself.
- **Android needs the permanent key.** Android installs an update only if it is signed with the same key as the copy installed. Versions 0.1.0 and 0.2.0 were each signed with a key made for that build (checked: the 0.2.0 certificate is not the permanent key's), so on Android they must be removed before the next version is installed, with a backup saved first. The permanent key was made 2026-12-17 at the owner's request (`android/SIGNING.md`; certificate SHA-256 `44:41:83:04:…:EE:AA:81`). The owner keeps it privately, and the build reads it from the repository secrets `ANDROID_KEYSTORE_B64` and `ANDROID_KEYSTORE_PASSWORD`. The build stops if the secrets hold any other key, and the release job refuses to publish a package signed with a key made for that build alone.
- **Not yet tried from one real release to the next.** Only one release exists, so no program has updated itself end to end. The tests cover each part on GitHub's machines. The first real test is the release after next.
- **The Mac swap is new code.** It has been tested only on GitHub's Mac with a stand-in old app, not on the owner's Mac. If it fails, the old app is kept and reopened, and the release page still works.
- **GitHub's limit.** GitHub answers about 60 requests an hour from one internet address without sign-in (GitHub's REST API documentation). Past that, the button says so.
- **No automatic checks.** Someone who never presses the button stays on their version. Studies of how people update software find that many delay or skip updates (Vaniea & Rashidi 2016, "Tales of software updates: the process of updating software", *Proceedings of the 2016 CHI Conference on Human Factors in Computing Systems*, 3215–3226, doi:10.1145/2858036.2858303). Here that was weighed against ruling 18 and against sending nothing anywhere unasked. A check at start could be added at the owner's word.

## Evidence notes for the queued proposals

Checked on 2026-11-15 by an independent second parse of the dictionary and by testing its grammar summary against the game texts. These are facts about what the dictionary contains, in this project's own words.

**2. Status.** Of the wiki's 657 entries, 598 have a Fifth Edition heading. For the definition, the Fifth Edition cites: game files, in-game books or the Shouts menu for 378; the printed guide but no game source for 166; only the guide publisher's website for 54. By wiki class: of 392 game-text entries, 321 / 23 / 14, with 34 absent; of 163 guide-only entries, 41 / 115 / 4, with 3 absent; of 91 untraced-list entries, 11 / 25 / 34, with 21 absent. The Fifth Edition treats the printed guide and the guide website as official.

**3. Words to add.** 36 Fifth Edition headings are not wiki dictionary rows. Eleven are names of places (eight from the in-game book Holdings of Jarl Gjalund, plus Alikr, Oblivion and Sovngarde; six are already in the wiki's place list). Ten are compounds or set forms defined in the game's developer notes (Alok-Dilon, Bormahu, Dovahsebrom, Gaaffesejul, Sossedov, Tiid-Ahraan, Ulse, Vomir, Vosaraan, Wuldsetiid). Eight are words from the guide or its website (Rahgron and Suleykaar in the printed guide; Kras, Saan, Sahsun, Sik, Viidost and Vu on the website only). Four are spelling variants of wiki words (Daniik, Krivaan, Tiiraaz, Tovitaan) and belong to proposal 5. Three print no official definition (Dohaviin, Sadonvum, Tu'um).

**4. Wiki-only words.** 59, in six groups.

- Forms of words the project already has, 21: Dezu, Dinokii, Dovahzin, Fenjuntiid, Gronsezin, Juntiid, Nikrent, Sosmir (later games); Briinahii, Duaan, Frini, Junnesejer, Ziil, Zindro (Skyrim and the guide); Funta, Stinselok, Voqostiid, Naaktiid, Pelaan, Fahlah, Qahnaaran (untraced list). Sixteen occur in game text; Juntiid, Naaktiid, Pelaan, Fahlah and Qahnaaran do not occur as spelt.
- Later-game words with a meaning given in game material, 11: Dey, Fey, Jiid, Jol, On, Ron, Roth, Wiix (the in-game book Wisdom of the Flying Gods, The Elder Scrolls Online), and Laar, Miir, Nihnzey, which the wiki cites only to the untraced list but which occur with translations in that book, in a dragon's shout and in a name.
- Later-game words with no recorded meaning, 10: Han, Hof, Jaag, Kohg, Liik, Moh, Nel, Riis, Thaan, Tosh.
- Untraced words with nothing else behind them, 7: Naas, Raal, Um, Unraak, Viint, Vindahlheim, Vos. None occurs in any game text.
- Singles, 4: Au (occurs once in an in-game book, where the line is translated "on"; possibly a misprint of nau), Shor (a god's name), Ros (from a Bethesda article), Vun (cited to the printed guide; the Fifth Edition says the word for voice was once vun and is now zul).
- Spelling variants and errors, 6, for proposal 5: Kriivaan, Tovinaan, Tiiraz, Quethsegol, Nall, Thurri.

**5. Spelling.** Four pairs one letter apart, wiki form first, with occurrences in game text: Kriivaan 0 / Krivaan 1 (printed guide); Tiiraz 1 / Tiiraaz 1 (the developer note has tiiraaz; the Fifth Edition calls tiiraz a misspelling in the dialogue); Tovinaan 0 / Tovitaan 0 (guide website only); Daanik 3 / Daniik 0 (website spelling; the Fifth Edition's own examples are spelt daanik). Rare spellings beside a common one, rare first: quethsegol 3 / qethsegol 26; nall 1 / naal 11; thurri 3 / thuri 12; niid 1 / nid 7; miraad 1 / miiraad 1; bahlaan 1 / balaan 2; tuum 1 / thu'um 5; hinde 1 (the regular plural would be hinne, which does not occur). The Fifth Edition also marks as errors: quethsegol (for qethsegol), nall, thurri, hinde, dohaviin, miraad, niid, bahlaan, tu'um, aan in the sense "slave", rok in the sense "word", jun in the sense "light".

**6. Meanings.** Seven real differences between a wiki meaning and the cited official definition. Bel: wiki "foul" (untraced list), website "summon"; no occurrence in game text. Mindol: wiki "trick" (untraced list), website "thought"; no occurrence. Mindok: wiki "know" (the wiki cites a dialogue, but the word does not occur in the texts), website "think". Mindoraan: wiki "knowledgeable" (untraced list), website "understanding"; occurs once in dialogue, rendered "as you know". Vosaraan: wiki editors read the line as "(your) opposite awaits", the developer note says "do not wait / do not delay". Sov: "shock" in a later game's shout, "spent" on a Skyrim word wall and in the printed guide; both are attested. Kun: "moonlight" twice in a later game's material; "light" is the Fifth Edition's inference, and the Skyrim line it cites reads jun. The copy misprints some definitions (Krah, Krii, Sosaal, Gron, Unslaad, Niid), so no cited definition should replace a wiki meaning without a look at the game source. Kogaan carries the developer gloss "blessings (thankfully)", which bears on "thank you". Vosaraan is defined in the developer notes as "do not wait / do not delay", while the wiki reads the same line as "(your) opposite awaits".

**7. Word types.** A type is printed on nearly every entry under the dictionary's own strong and weak system, which it calls unofficial. Zu'u is printed as a verb in this copy, which is an error.

**8. Pronunciation.** A table of 34 runes with typical values, and a pronunciation on 644 entries. The dictionary calls them recommended, says most words have no recording and that voice actors vary greatly. The table and the entries disagree on e, ei, q and u'u. Entries also use th, sh, ng and a reduced vowel that the table lacks. Stress is given as a tendency: root stressed, endings not.

**9. Apostrophe.** Six words have u'u: zu'u, thu'um, su'um, du'ul, tu'um, strundu'ul. The dictionary's table gives one rune for "uu or u'u" and lists no apostrophe among the 34 runes, yet its own headings spell those words with two U runes and an apostrophe. In the game, text in Latin letters (dialogue, the song book) writes the apostrophe. The one rune inscription of such a word, the Throw Voice word wall, writes thu'um with the single UU rune, the same rune used in gravuun, sigruuf and volunruud. No rune text has an apostrophe. A banner is transcribed THUUM TUUM, but the record does not show which runes it uses.

**10. Pronouns.** Official definitions exist for: zu'u I; mu we; hi you; rok he; rek she; nii it; nust they or those; niin them; nimaar itself; dii mine or my; un our ("not commonly used"); hin your (formal); him your; ok his; ek her. The Fifth Edition's own notes say hi is "only observed" as an object and that niin is the only pronoun with a separate object form, which contradicts its summary table. Its entry for dovah (dragon) carries the official remark that it also means "me" when a dragon speaks. The summary table makes object equal subject except nust/niin. In game text: zu'u, mu, rok and rek are never objects; hi is an object in Skyrim and a subject once, in Blades; no reflexive use of any pronoun is attested; nimaar occurs once as an emphatic.

**11. Possession.** Separate words: dii my or mine (9), hin your (21; official definition "your (formal)"), him your (1), ok his (25), ek her (4; official remark "used equally with the ii form of the possessive"), un our (1; "not commonly used"). Endings on the noun: -i "my" 20 tokens, no counter-example (thuri); -ii "his" or "her" 15 tokens (bormahii, ahmulii), "its" unattested; -iil "your" one token (zaamiil), and ziil "your soul" shows the ending merging after ii; -u "our" five tokens (thu'umu, bormahu), one glossed differently by the wiki. A pattern inside the separate words: his and her are the pronoun without its first sound (rok, ok; rek, ek). Applied to nust it gives ust, which is one letter from nust, us (before) and unt (try); applied to nii it gives ii, the same as the ending. Between two nouns: do is the general "of" (82 tokens; official remark "often unused in sentence formation"), se joins compounds and its official definition says it "should be used when new words are formed".

**11b. Questions.** The game asks five questions in the dragon language, and none uses a word for what, where, why or how. (1) Wo meyz wah dii vul junaar? "Who comes to my dark kingdom?": the question word comes first. (2) Boaan tiid vokriiha suleyksejun kruziik? The developer's note translates it "Has the time arrived to restore your ancient dominion?"; the statement elsewhere is Tiid boaan, "The time has come", so in the question the verb stands before the subject. (3) Ful, losei Dovahkiin? "So, you're the Dragonborn?": a statement said as a question; the Fifth Edition says losei is used only in questions. (4) Aam? "Serve?": one word. (5) Faal Kel...?! an exclamation. When the game's dragons ask why, what, where or how, they do it in English with dragon words dropped in, for example Paarthurnax: "What brings you to my strunmah... my mountain?" and "Why do you intrude here, if not for tinvaak?" Existing words: wo who, wen whose; fod and rul "when" and kolos "in which" only as joining words. Candidates put to the owner, each the game's answer word with w in front: waar what (daar this), wil where (til there), wuz when (ruz then), wul why (ful so), wed how (med like); none is an existing word or occurs in a game text. An earlier statement to the owner that the game keeps statement order in questions was only half right, since (2) shows the verb moved forward.

**12. Verbs.** fen plus verb (future) and drey plus verb (past) are well attested. The perfect is made three ways: -aan, lost plus verb, and both together. The -a or -ha infinitive rests on two tokens that do not show the same construction; the four example forms in the summary are unattested.

**13. Articles, plurals, adjectives, "not" and commands.** Articles are usually omitted: fin "the" 39 tokens, aan "a" 8, faal "the" 10, while the wiki's translators had to supply "the" 87 times and "a" 10 times; official remarks call aan "not generally used", fin "not commonly used in regular sentence structure" and faal "rare, only used with specific proper nouns or as a sign of reverence". Plural by doubling the last letter plus e in 14 types (dovahhe, sille, meyye, aanne), with exceptions (muz "men", hinde, bruniike) and unchanged plurals (hokoron "enemies" twice, frod "battlefields"); no plural of a noun ending in a vowel is attested. Adjectives stand before the noun about five times as often as after (krin raan, sadon gravuun, vul junaar). Not: ni before the verb in 25 of 27 cases (Zu'u ni faas); after drey or dreh in two (Kel drey ni viik; Dreh ni nahkip). Nid is "no" before a noun (nid balaan klov, "no worthy head"). Commands use the plain verb (Alok; krii daar joorre; Aam uv dir); negative commands occur as verb + ni (Faas ni, "Fear not") and as dreh ni + verb (Dreh ni nahkip, "Do not feed").

**14. English-centred gap-filling.** The introduction gives two reasons for abandoning about 6,000 fan words: the cost of constant revision, and a submission system that "promoted finding missing English translations", with a word-for-word translator, which bred an English-centred approach. It also says the fan vocabulary was built before the language was understood. This bears on the forge's concept list, on English structure as a source, and on reusing the retired fan vocabulary.

**15. Corrections to the design proposal.** The retirement is now confirmed first-hand, with no year given (the text says six years after Skyrim). The dictionary states no licence and gives no contact address. Listening to the game cannot settle most sound values. "No word for thank you" needs qualifying.
