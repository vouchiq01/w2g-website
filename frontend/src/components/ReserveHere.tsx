'use client';

// Picks this centre in the booking box at the top of the home page and scrolls up to it.
export function ReserveHere({ locationId, name }: { locationId: number; name: string }) {
  return (
    <button
      type="button"
      className="rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-white transition hover:bg-accent-dark"
      data-track={`Centre card: Reserve ${name}`}
      onClick={() => {
        window.dispatchEvent(new CustomEvent('w2g:centre', { detail: locationId }));
        document.getElementById('book')?.scrollIntoView({ block: 'center' });
      }}
    >
      Reserve a day pass
    </button>
  );
}
