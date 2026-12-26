export type TabId =
  | 'home'
  | 'roadmap'
  | 'vocabook'
  | 'grammar'
  | 'games'
  | 'tasks'
  | 'profile';

export type ThemeMode = 'dark' | 'light';

export interface BookMeta {
  id: number;
  name: string;
  short: string;
  subtitle: string;
}

export interface CoreSection {
  id: number;
  name: string;
  accent: string;
}

export interface CoreWord {
  id: number;
  word: string;
  ru: string;
  def: string;
  example: string;
  section: number;
}

export interface VocabEntry {
  id: number;
  word: string;
  def: string;
  example: string;
  antonym: string;
  book: number;
  set: number;
}

export interface TopicMeta {
  id: number;
  name: string;
}

export interface GeneralWord {
  ru: string;
  en: string;
  topic?: string;
}

export interface GrammarSection {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  remember: string;
}

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface LevelMeta {
  id: DifficultyLevel;
  label: string;
  description: string;
}

export type RawQuestion = [string, string[], number, string?, boolean?];

export interface FormattedQuestion {
  q: string;
  o: string[];
  a: number;
  w: string;
}

// [id, type(0=PDF,1=Mini,2=Fact), title, tags[], teaser]
export type RawArticle = [number, number, string, string[], string];

export interface TaskItem {
  t: string;
  d: number;
}

export interface StreakData {
  d?: string;
  c?: number;
  l?: string;
  n?: number;
}

export interface QuizStat {
  l: number;
  w: number;
}

export interface GameItem {
  id: string;
  ru: string;
  en: string;
  t: string;
  def?: boolean;
  key?: string;
}

export interface FlashcardLaunch {
  title: string;
  subtitle?: string;
  indices: number[];
  returnTo: 'vocabook' | 'set' | 'cards' | 'home' | 'roadmap';
  returnSetKey?: string;
}

export interface ReaderLaunch {
  title: string;
  passageText: string;
  questions: FormattedQuestion[];
  sourceLabel?: string;
  returnTo: 'set' | 'vocabook' | 'roadmap';
}

export interface QuizLaunch {
  kind: 'g' | 's';
  setKeys?: string[];
  title?: string;
  returnTo: TabId;
  returnSetKey?: string;
}
