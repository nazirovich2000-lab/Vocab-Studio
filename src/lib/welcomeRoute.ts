export type WelcomePage = 'landing' | 'register' | 'signin';

/**
 * true  = visitors may skip the welcome page with "Continue without an account"
 *         (keeps the website usable the way it was before accounts existed).
 * false = everyone must sign in with Google before using the website.
 */
export const ALLOW_GUEST_ACCESS = true;

export const ENTERED_KEY = 'vsEntered';

/** Reads #/welcome, #/register or #/signin. Returns null for any other hash. */
export function parseWelcomeHash(hash: string): WelcomePage | null {
  if (hash === '#/welcome') return 'landing';
  if (hash === '#/register') return 'register';
  if (hash === '#/signin') return 'signin';
  return null;
}

export function welcomeHash(page: WelcomePage): string {
  return page === 'landing' ? '#/welcome' : page === 'register' ? '#/register' : '#/signin';
}
