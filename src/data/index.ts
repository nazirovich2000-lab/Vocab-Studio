import vocabRaw from './vocabData.json';
import passagesRaw from './passagesData.json';
import articlesRaw from './articlesData.json';
import grammarRaw from './grammarData.json';
import {
  BookMeta,
  CoreSection,
  CoreWord,
  DifficultyLevel,
  GameItem,
  GeneralWord,
  GrammarSection,
  LevelMeta,
  RawArticle,
  RawQuestion,
  TopicMeta,
  VocabEntry,
} from '../types';

export const BOOKS: BookMeta[] = vocabRaw.books as BookMeta[];
export const CORE_SECTIONS: CoreSection[] = vocabRaw.coreSections as CoreSection[];
export const CORE_WORDS: CoreWord[] = vocabRaw.coreWords as CoreWord[];
export const VOCAB_BOOK: VocabEntry[] = vocabRaw.vocabBook as VocabEntry[];
export const TOPICS: TopicMeta[] = vocabRaw.topics as TopicMeta[];
export const WORD_TOPIC_MAP: Record<string, number> = vocabRaw.wordTopicMap as Record<string, number>;
export const GENERAL_TOPICS: Record<string, GeneralWord[]> = vocabRaw.generalTopics as Record<
  string,
  GeneralWord[]
>;

export const PASSAGES: Record<string, string> = passagesRaw.passages as Record<string, string>;
export const BOOK_QUIZZES: Record<string, RawQuestion[]> = passagesRaw.quizzes as unknown as Record<
  string,
  RawQuestion[]
>;

export const ARTICLES: RawArticle[] = articlesRaw as unknown as RawArticle[];

export const GRAMMAR_SECTIONS: GrammarSection[] = grammarRaw.sections as GrammarSection[];
export const GRAMMAR_LEVELS: LevelMeta[] = grammarRaw.levels as LevelMeta[];
export const IDIOMS_QUIZ: Record<DifficultyLevel, RawQuestion[]> = grammarRaw.idioms as unknown as Record<
  DifficultyLevel,
  RawQuestion[]
>;
export const GRAMMAR_BANK: Record<string, Record<DifficultyLevel, RawQuestion[]>> =
  grammarRaw.bank as unknown as Record<string, Record<DifficultyLevel, RawQuestion[]>>;
export const EXAM_PREP: Record<DifficultyLevel, RawQuestion[]> = grammarRaw.examPrep as unknown as Record<
  DifficultyLevel,
  RawQuestion[]
>;

export const ROAD_REGIONS = [
  { code: 'UZ', name: 'Uzbekistan' },
  { code: 'TR', name: 'Türkiye' },
  { code: 'KR', name: 'South Korea' },
  { code: 'JP', name: 'Japan' },
  { code: 'SG', name: 'Singapore' },
  { code: 'DE', name: 'Germany' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
];

export const ARTICLE_TYPES = ['PDF', 'Mini', 'Fact'] as const;

export const ALL_BOOK_INDICES: number[] = VOCAB_BOOK.map((_, idx) => idx);

export function getBookName(bookId: number): string {
  return BOOKS[bookId]?.name ?? 'Deck';
}

export function getBookShort(bookId: number): string {
  return BOOKS[bookId]?.short ?? 'Deck';
}

export function getBookSets(bookId: number): number[] {
  const setNums = new Set<number>();
  for (const entry of VOCAB_BOOK) {
    if (entry.book === bookId) setNums.add(entry.set);
  }
  return Array.from(setNums).sort((a, b) => a - b);
}

export function getBookWordIndices(bookId: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < VOCAB_BOOK.length; i++) {
    if (VOCAB_BOOK[i].book === bookId) out.push(i);
  }
  return out;
}

export function getSetIndices(bookId: number, setNum: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < VOCAB_BOOK.length; i++) {
    if (VOCAB_BOOK[i].book === bookId && VOCAB_BOOK[i].set === setNum) out.push(i);
  }
  return out;
}

export function getTopicOfWord(word: string): number {
  const v = WORD_TOPIC_MAP[word.toLowerCase()];
  return v === undefined ? -1 : v;
}

export function dedupeBookIndices(indices: number[]): number[] {
  const seen = new Set<string>();
  const out: number[] = [];
  for (const idx of indices) {
    const key = VOCAB_BOOK[idx].word.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(idx);
  }
  return out;
}

export interface WordGroup {
  id: string;
  name: string;
  subtitle?: string;
  indices: number[];
}

export function getTopicGroups(): WordGroup[] {
  return TOPICS.map((t) => ({
    id: `topic-${t.id}`,
    name: t.name,
    indices: ALL_BOOK_INDICES.filter((i) => getTopicOfWord(VOCAB_BOOK[i].word) === t.id),
  })).filter((g) => g.indices.length > 0);
}

export function getChunkedGroups(): WordGroup[] {
  const groups: WordGroup[] = [];
  for (const t of TOPICS) {
    const ix = ALL_BOOK_INDICES.filter((i) => getTopicOfWord(VOCAB_BOOK[i].word) === t.id);
    if (!ix.length) continue;
    const chunks = Math.ceil(ix.length / 25);
    const size = Math.ceil(ix.length / chunks);
    for (let j = 0; j < chunks; j++) {
      groups.push({
        id: `group-${t.id}-${j}`,
        name: `${t.name} ${j + 1}`,
        subtitle: t.name,
        indices: ix.slice(j * size, (j + 1) * size),
      });
    }
  }
  return groups;
}

export interface RoadNodeInfo {
  book: number;
  set: number;
  key: string;
  globalIndex: number;
  total: number;
  mastered: number;
  ratio: number;
  regionIndex: number;
}

export interface RoadState {
  nodes: RoadNodeInfo[];
  currentIndex: number;
  completedCount: number;
}

export function computeRoadState(bdone: Set<string>): RoadState {
  const raw: Array<[number, number]> = [];
  for (let b = 0; b < BOOKS.length; b++) {
    for (const s of getBookSets(b)) {
      raw.push([b, s]);
    }
  }
  const totalNodes = raw.length;
  const K = ROAD_REGIONS.length;
  const nodes: RoadNodeInfo[] = raw.map(([book, set], idx) => {
    const indices = getSetIndices(book, set);
    const mastered = indices.filter((i) => bdone.has(VOCAB_BOOK[i].word.toLowerCase())).length;
    const ratio = indices.length ? mastered / indices.length : 0;
    const regionIndex = Math.min(K - 1, Math.floor((idx * K) / totalNodes));
    return {
      book,
      set,
      key: `${book}:${set}`,
      globalIndex: idx,
      total: indices.length,
      mastered,
      ratio,
      regionIndex,
    };
  });
  const firstIncomplete = nodes.findIndex((n) => n.ratio < 0.8);
  const completedCount = nodes.filter((n) => n.ratio >= 0.8).length;
  return {
    nodes,
    currentIndex: firstIncomplete === -1 ? Math.max(0, nodes.length - 1) : firstIncomplete,
    completedCount,
  };
}

export function buildGeneralItems(extra: GeneralWord[]): GameItem[] {
  const out: GameItem[] = [];
  for (const [topic, list] of Object.entries(GENERAL_TOPICS)) {
    for (const item of list) {
      out.push({
        id: `g:${item.en}`,
        ru: item.ru,
        en: item.en,
        t: topic,
      });
    }
  }
  for (const item of extra) {
    out.push({
      id: `g:${item.en}`,
      ru: item.ru,
      en: item.en,
      t: item.topic || 'Custom',
    });
  }
  return out;
}

export function buildSatItems(fullSetScoped: boolean): GameItem[] {
  const seen = new Set<string>();
  const out: GameItem[] = [];
  for (const entry of VOCAB_BOOK) {
    const lower = entry.word.toLowerCase();
    const uid = fullSetScoped ? `${lower}@${entry.book}:${entry.set}` : lower;
    if (seen.has(uid)) continue;
    seen.add(uid);
    out.push({
      id: `s:${uid}`,
      ru: entry.def,
      en: entry.word,
      t: `${getBookShort(entry.book)} · Set ${entry.set}`,
      def: true,
      key: `${entry.book}:${entry.set}`,
    });
  }
  return out;
}
