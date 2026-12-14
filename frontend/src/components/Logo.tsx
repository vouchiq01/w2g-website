export function Logo({ src, light = false }: { src?: string; light?: boolean }) {
  // An uploaded logo (admin > settings) replaces the drawn wordmark.
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="Work2Gather" className="h-9 w-auto" />;
  return (
    <span className="flex items-center gap-2.5">
      <span aria-hidden className={`grid size-9 place-items-center rounded-xl text-sm font-bold ${light ? 'bg-white/15 text-white ring-1 ring-white/25' : 'bg-gradient-to-br from-slate-700 to-slate-950 text-white shadow-md'}`}>W2</span>
      <span className={`font-display text-lg font-semibold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>Work2Gather</span>
    </span>
  );
}
