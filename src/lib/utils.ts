import { FormattedQuestion, RawQuestion } from '../types';

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function formatQuestion(raw: RawQuestion): FormattedQuestion {
  const [q, origOpts, ansIdx, why, keepOrder] = raw;
  const correct = origOpts[ansIdx];
  let opts: string[];
  if (keepOrder) {
    opts = [...origOpts];
  } else if (origOpts[0] === 'NO CHANGE') {
    opts = ['NO CHANGE', ...shuffle(origOpts.slice(1))];
  } else {
    opts = shuffle(origOpts);
  }
  return {
    q,
    o: opts,
    a: opts.indexOf(correct),
    w: why || '',
  };
}

export function stripEmojis(str: string): string {
  return str
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speakWord(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.92;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export interface TextSegment {
  text: string;
  highlighted: boolean;
}

export function parseMarkedText(raw: string): TextSegment[] {
  const segments: TextSegment[] = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: raw.slice(lastIndex, match.index), highlighted: false });
    }
    segments.push({ text: match[1], highlighted: true });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < raw.length) {
    segments.push({ text: raw.slice(lastIndex), highlighted: false });
  }
  return segments;
}

export interface UnderlineSegment {
  text: string;
  underlined: boolean;
}

export function parseUnderlinedText(raw: string): UnderlineSegment[] {
  const segments: UnderlineSegment[] = [];
  const regex = /__([^_].*?)__/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: raw.slice(lastIndex, match.index), underlined: false });
    }
    segments.push({ text: match[1], underlined: true });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < raw.length) {
    segments.push({ text: raw.slice(lastIndex), underlined: false });
  }
  return segments;
}
