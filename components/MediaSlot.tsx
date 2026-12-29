"use client";
import Image from "next/image";
import { useState } from 'react';
import {useSiteImage} from './VisualContent';
import { useLocale } from './LocaleProvider';
import { publicText } from '@/lib/public-language';
import { usePathname } from 'next/navigation';
import { ImageSquare, Plus, VideoCamera } from '@phosphor-icons/react';

type Props = { sizes?:string; position?:string; src?: string | null; alt?: string; kind?: 'photo' | 'video'; ratio?: string; className?: string; locale?: 'ru' | 'en'; contentId?:string };
export default function MediaSlot({ sizes, position, src, alt = '', kind = 'photo', ratio = '4 / 3', className = '', locale, contentId }: Props) {
  const pathname=usePathname();
  const contextLocale=useLocale();
  const language=locale??(pathname.startsWith('/admin')||pathname.startsWith('/backstage')?'ru':contextLocale);
  const actual=useSiteImage(src,contentId);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const missing = !actual || failedSource === actual;
  const editable = pathname.startsWith('/admin');
  const label = !editable
    ? language === 'en' ? (kind === 'photo' ? 'Photo coming soon' : 'Video coming soon') : (kind === 'photo' ? 'Фото появится позже' : 'Видео появится позже')
    : language === 'en' ? (kind === 'photo' ? 'Add photo' : 'Add video') : (kind === 'photo' ? 'Добавить фото' : 'Добавить видео');
  const Icon = kind === 'photo' ? ImageSquare : VideoCamera;
  return <div className={`fv-media-slot ${missing ? 'fv-media-slot--placeholder' : ''} ${className}`} style={{ aspectRatio: ratio }} data-visual-content-id={contentId} data-media-state={!actual ? 'missing' : missing ? 'failed' : 'available'}>
    {missing ? <div className="fv-media-slot-label" role="img" aria-label={label}><span className="fv-media-slot-icon"><Icon size={36} weight="thin" aria-hidden="true"/>{editable && <Plus size={16} weight="light" aria-hidden="true"/>}</span><span>{label}</span></div> : /^\/images\/[a-zA-Z0-9_./-]+\.(jpe?g|png|webp)$/i.test(actual) && !editable ?
      <Image fill src={actual} alt={publicText(alt,language)} style={{objectPosition:position}}
        sizes={sizes ?? (className.includes("tile-bg") ? "(max-width: 700px) 95vw, (max-width: 990px) 46vw, 410px" : "(max-width: 760px) 100vw, (max-width: 1350px) 65vw, 960px")}
        onError={() => setFailedSource(actual)} /> : <img style={{objectPosition:position}} src={actual} alt={publicText(alt,language)} loading="lazy" onError={() => setFailedSource(actual)} />}
  </div>;
}
