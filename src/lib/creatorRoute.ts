export type CreatorSection =
  | 'overview'
  | 'messages'
  | 'analytics'
  | 'activity'
  | 'content'
  | 'reports'
  | 'settings';

export const CREATOR_SECTIONS: CreatorSection[] = [
  'overview',
  'messages',
  'analytics',
  'activity',
  'content',
  'reports',
  'settings',
];

/** Reads "#/creator" or "#/creator/messages". Returns null when the hash is not a creator route. */
export function parseCreatorHash(hash: string): CreatorSection | null {
  const m = hash.match(/^#\/creator(?:\/([a-z-]+))?\/?$/);
  if (!m) return null;
  const s = (m[1] ?? 'overview') as CreatorSection;
  return CREATOR_SECTIONS.includes(s) ? s : 'overview';
}

export function creatorHash(section: CreatorSection): string {
  return section === 'overview' ? '#/creator' : `#/creator/${section}`;
}
