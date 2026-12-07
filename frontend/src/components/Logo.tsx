export function Logo({ src, light = false }: { src?: string; light?: boolean }) {
  // An uploaded logo (admin > settings) replaces the drawn wordmark.
  // eslint-disable-next-line @next/next/no-img-element
  if (src) return <img src={src} alt="Work2Gather" className="h-9 w-auto" />;
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 48 32" className="h-8 w-12" aria-hidden>
        <circle cx="16" cy="16" r="15" fill="#7a3fb0" />
        <circle cx="32" cy="16" r="15" fill="#e0454d" fillOpacity="0.88" />
        <g fontFamily="Arial, sans-serif" fontWeight="700" fill="#fff" textAnchor="middle">
          <text x="11" y="21" fontSize="13">W</text>
          <text x="24" y="20" fontSize="11">2</text>
          <text x="37" y="21" fontSize="13">G</text>
        </g>
      </svg>
      <span className={`font-display text-xl font-semibold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
        Work<span className="text-coral">2</span>Gather
      </span>
    </span>
  );
}
