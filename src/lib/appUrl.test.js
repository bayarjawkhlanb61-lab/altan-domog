import { describe, expect, it } from 'vitest';
import { appUrl } from '@/lib/appUrl';

describe('appUrl', () => {
  it('prefixes app routes with the configured deployment base', () => {
    expect(appUrl('/games/quotes/live/ABC123', 'https://example.test', '/altan-domog/'))
      .toBe('https://example.test/altan-domog/games/quotes/live/ABC123');
  });

  it('keeps query strings and avoids prefixing an already-based route', () => {
    expect(appUrl('/altan-domog/duel/123?from=game', 'https://example.test', '/altan-domog/'))
      .toBe('https://example.test/altan-domog/duel/123?from=game');
  });

  it('leaves absolute external URLs unchanged', () => {
    expect(appUrl('https://other.test/join', 'https://example.test', '/altan-domog/'))
      .toBe('https://other.test/join');
  });
});