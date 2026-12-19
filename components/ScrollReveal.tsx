"use client";
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function ScrollReveal() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.startsWith('/admin') || pathname.startsWith('/backstage')) return;
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const nodes = document.querySelectorAll<HTMLElement>('main > section:not(.fv-hero):not(.hero-2026):not(.china-home-panel), main > article, .fv-home-intro, .fv-home-news, .fv-home-feature, .fv-city, .fv-archive, .fv-archive-story, .fv-archive-gallery, .about-block, .fv-history-card, .journey-map, .journey-history, .fv-media-card, .signature-editorial-card');
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('fv-revealed');
        observer.unobserve(entry.target);
      }
    }, { threshold: .12 });
    nodes.forEach(node => { node.classList.add('fv-reveal'); observer.observe(node); });
    return () => { observer.disconnect(); nodes.forEach(node => node.classList.remove('fv-reveal', 'fv-revealed')); };
  }, [pathname]);
  return null;
}
