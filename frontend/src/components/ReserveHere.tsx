'use client';

// Picks this centre in the booking box at the top of the home page and scrolls up to it.
export function ReserveHere({ locationId, name }: { locationId: number; name: string }) {
  return (
    <button
      type="button"
      className="pointer-events-auto rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink shadow transition hover:bg-teal-100"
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
