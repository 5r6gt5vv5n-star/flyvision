import translations from './public-translations.json';

export type PublicLocale = 'ru' | 'en';
const english: Record<string, string> = translations;

/** Translate authored public copy while keeping proper names and unknown user content intact. */
export function publicText(value: string, locale: PublicLocale): string {
  if (locale !== 'en') return value;
  if (english[value] !== undefined) return english[value];
  const trimmed = value.trim();
  const translation = english[trimmed];
  return translation === undefined ? value : value.replace(trimmed, translation);
}
