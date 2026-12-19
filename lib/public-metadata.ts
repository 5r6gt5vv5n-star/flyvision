import type { Metadata } from 'next';
import { publicText, type PublicLocale } from './public-language';

export function localizePublicMetadata(metadata: Metadata, locale: PublicLocale): Metadata {
  if (locale === 'ru') return metadata;
  const translate = (value: string | null | undefined) => typeof value === 'string' ? publicText(value, locale) : value;
  const title = typeof metadata.title === 'string' ? translate(metadata.title) : metadata.title && {
    ...metadata.title,
    ...('default' in metadata.title ? {default: publicText(metadata.title.default, locale)} : {}),
    ...('absolute' in metadata.title ? {absolute: publicText(metadata.title.absolute, locale)} : {}),
  };
  return {
    ...metadata,
    title,
    description: translate(metadata.description),
    ...(metadata.openGraph ? {openGraph: {...metadata.openGraph, locale: 'en_US', title: typeof metadata.openGraph.title === 'string' ? publicText(metadata.openGraph.title, locale) : metadata.openGraph.title, description: typeof metadata.openGraph.description === 'string' ? publicText(metadata.openGraph.description, locale) : metadata.openGraph.description}} : {}),
    ...(metadata.twitter ? {twitter: {...metadata.twitter, title: typeof metadata.twitter.title === 'string' ? publicText(metadata.twitter.title, locale) : metadata.twitter.title, description: typeof metadata.twitter.description === 'string' ? publicText(metadata.twitter.description, locale) : metadata.twitter.description}} : {}),
  };
}
