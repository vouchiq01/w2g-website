'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { Photo, Tri } from './ui';

function useSlides(length: number) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const go = useCallback((n: number) => setAt((n + length) % length), [length]);
  return { at, go, playing, toggle: () => setPlaying((p) => !p) };
}

function Progress({ count, slides, light = false }: { count: number; slides: ReturnType<typeof useSlides>; light?: boolean }) {
  const { at, go, playing, toggle } = slides;
  return (
    <div className="flex items-center gap-3">
      <button type="button" onClick={toggle} aria-label={playing ? 'Pause slides' : 'Play slides'} className={`grid size-9 shrink-0 place-items-center rounded-full border-2 ${light ? 'border-white/40 text-white' : 'border-ink'}`}>
        {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 fill-current" />}
      </button>
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" onClick={() => go(i)} aria-label={`Slide ${i + 1}`} aria-current={i === at} className="flex-1 py-3">
          <span className={`block h-1 overflow-hidden ${light ? 'bg-white/25' : 'bg-hairline'}`}>
            {i === at && <span className={`v-fill block h-full ${light ? 'bg-white' : 'bg-ink'}`} style={{ animationPlayState: playing ? 'running' : 'paused' }} onAnimationEnd={() => go(at + 1)} />}
          </span>
        </button>
      ))}
    </div>
  );
}

export function HeroPhotos({ photos }: { photos: { src: string; alt: string }[] }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => setAt((n) => (n + 1) % photos.length), 5500);
    return () => clearInterval(timer);
  }, [photos.length]);
  return (
    <>
      {photos.map((p, i) => (
        <div key={p.src} className={`v-slide absolute inset-0 ${i === at ? 'on' : ''}`}>
          <Photo src={p.src} alt={i === at ? p.alt : ''} priority={i === 0} sizes="100vw" />
        </div>
      ))}
    </>
  );
}

export type Story = { tag: string; title: string; text: string; image: string; href: string };

export function Stories({ items }: { items: Story[] }) {
  const slides = useSlides(items.length);
  const story = items[slides.at];
  const arrow = 'absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full border-2 border-ink bg-white transition hover:bg-accent md:grid';
  return (
    <div>
      <div className="relative">
        <span className="absolute -top-4 left-6 z-10 rounded-full bg-accent px-7 py-1.5 text-sm font-bold text-white md:left-16">{story.tag}</span>
        <div className="grid overflow-hidden rounded-lg bg-panel md:min-h-[27rem] md:grid-cols-2">
          <div key={slides.at} className="rise flex flex-col items-start px-6 py-10 md:px-16 md:py-16">
            <h3 className="text-3xl font-extrabold leading-tight">{story.title}</h3>
            <p className="mt-6 leading-relaxed">{story.text}</p>
            <Link href={story.href} className="mt-8 flex items-center gap-8 font-bold">Read more <Tri className="size-3.5 text-accent" /></Link>
          </div>
          <div className="relative min-h-64 md:m-0 md:mt-16"><Photo key={story.image} src={story.image} alt="" sizes="(max-width: 768px) 100vw, 600px" className="rise" /></div>
        </div>
        <button type="button" onClick={() => slides.go(slides.at - 1)} aria-label="Previous" className={`${arrow} -left-5`}><ArrowLeft className="size-4" /></button>
        <button type="button" onClick={() => slides.go(slides.at + 1)} aria-label="Next" className={`${arrow} -right-5`}><ArrowRight className="size-4" /></button>
      </div>
      <div className="mt-5"><Progress count={items.length} slides={slides} /></div>
    </div>
  );
}

export function Quotes({ items }: { items: { quote: string; name: string; role: string }[] }) {
  const slides = useSlides(items.length);
  const t = items[slides.at];
  return (
    <figure className="flex h-full flex-col justify-between gap-8 rounded-lg bg-navy p-8 text-white sm:p-10">
      <div key={slides.at} className="rise">
        <span aria-hidden className="block h-10 text-8xl font-bold leading-none text-white/20">“</span>
        <blockquote className="mt-4 text-xl leading-snug">{t.quote}</blockquote>
        <figcaption className="mt-8 text-sm font-bold">{t.name}<span className="block font-normal text-white/65">{t.role}</span></figcaption>
      </div>
      <Progress count={items.length} slides={slides} light />
    </figure>
  );
}

export type Tab = { label: string; title: string; text: string; image: string; href: string };

export function Tabs({ items }: { items: Tab[] }) {
  const [at, setAt] = useState(0);
  const tab = items[at];
  return (
    <div>
      <div role="tablist" aria-label="Who it is for" className="flex gap-2 overflow-x-auto no-scrollbar">
        {items.map((t, i) => (
          <button key={t.label} type="button" role="tab" aria-selected={i === at} onClick={() => setAt(i)}
            className={`flex-1 whitespace-nowrap border-b-[6px] px-4 pb-4 pt-2 text-lg font-bold transition ${i === at ? 'border-accent text-accent' : 'border-transparent hover:text-accent'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="relative mt-3">
        <div className="absolute inset-y-0 left-0 right-0 rounded-lg bg-panel md:right-12" />
        <div key={at} className="rise relative grid gap-6 pb-0 md:grid-cols-[1fr_2fr] md:pt-16">
          <div className="p-6 md:pb-14 md:pl-12 md:pt-0">
            <h3 className="text-2xl font-extrabold leading-tight">{tab.title}</h3>
            <p className="mt-5 leading-relaxed">{tab.text}</p>
            <Link href={tab.href} className="mt-7 inline-flex items-center gap-8 font-bold">Learn more <Tri className="size-3.5 text-accent" /></Link>
          </div>
          <div className="relative min-h-72 md:min-h-[27rem]"><Photo src={tab.image} alt="" sizes="(max-width: 768px) 100vw, 780px" /></div>
        </div>
      </div>
    </div>
  );
}

export function Showcase({ items }: { items: { image: string; title: string; text: string }[] }) {
  const slides = useSlides(items.length);
  const item = items[slides.at];
  const side = (n: number) => items[(n + items.length) % items.length].image;
  return (
    <div className="relative">
      <div className="relative mx-auto max-w-[846px]">
        {[-1, 1].map((d) => (
          <button key={d} type="button" onClick={() => slides.go(slides.at + d)} aria-label={d < 0 ? 'Previous photo' : 'Next photo'}
            className={`absolute top-8 hidden aspect-[4/3] w-64 overflow-hidden opacity-50 transition hover:opacity-90 xl:block ${d < 0 ? 'right-full mr-6' : 'left-full ml-6'}`}>
            <Photo src={side(slides.at + d)} alt="" sizes="256px" />
          </button>
        ))}
        <div className="relative aspect-[16/10] overflow-hidden"><Photo key={item.image} src={item.image} alt={item.title} sizes="(max-width: 900px) 100vw, 846px" className="rise" /></div>
        <div key={slides.at} className="rise mt-8 sm:min-h-40">
          <h3 className="text-3xl font-extrabold">{item.title}</h3>
          <p className="mt-3 leading-relaxed text-white/90">{item.text}</p>
          <Link href="/gallery" className="mt-6 inline-flex items-center gap-8 font-bold">View gallery <Tri className="size-3.5 text-lite" /></Link>
        </div>
        <div className="mt-8"><Progress count={items.length} slides={slides} light /></div>
      </div>
    </div>
  );
}
