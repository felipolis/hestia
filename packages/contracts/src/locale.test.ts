import { describe, expect, it } from 'vitest';
import { chooseLocale } from './locale.js';

describe('chooseLocale', () => {
  it.each([
    ['pt-BR,pt;q=0.9,en;q=0.8', 'pt-BR'],
    ['pt-PT', 'pt-BR'],
    ['en-US,en;q=0.9,pt;q=0.8', 'en'],
    ['es-AR,pt;q=0.6,en;q=0.7', 'en'],
    ['es,pt;q=0.8', 'pt-BR'],
    ['ja', 'en'],
    ['pt;q=0, en', 'en'],
    ['*', 'en'],
    [undefined, 'en'],
  ])('reads %s as %s', (accepted, locale) => {
    expect(chooseLocale(undefined, accepted)).toBe(locale);
  });

  it('keeps what the person chose, but only a language it speaks', () => {
    expect(chooseLocale('en', 'pt-BR')).toBe('en');
    expect(chooseLocale('pt-BR', 'en')).toBe('pt-BR');
    expect(chooseLocale('xx', 'pt-BR')).toBe('pt-BR');
  });
});
