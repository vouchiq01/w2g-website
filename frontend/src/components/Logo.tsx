export function Logo({ src, light = false }: { src?: string; light?: boolean }) {
  // An uploaded logo (admin > settings) replaces the drawn wordmark.
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="Work2Gather" className="h-9 w-auto" />;
  return (
    <span className={`flex items-center gap-2.5 ${light ? 'text-white' : 'text-navy'}`}>
      <svg viewBox="0 0 64 44" className="h-9 w-auto" aria-hidden>
        <g fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="23" cy="22" r="20" />
          <circle cx="41" cy="22" r="20" />
        </g>
        <text x="32" y="27" textAnchor="middle" fontSize="13" fontWeight="800" fill="currentColor">W2G</text>
      </svg>
      <span className="text-xl font-bold tracking-tight sm:text-2xl">Work<span className="font-light">2</span>Gather</span>
    </span>
  );
}
