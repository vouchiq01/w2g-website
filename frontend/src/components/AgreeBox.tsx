import Link from 'next/link';

// Tick box shown above every form that sends us personal details.
export function AgreeBox({ dark = false, className = '' }: { dark?: boolean; className?: string }) {
  const link = `font-medium underline underline-offset-2 ${dark ? 'text-white' : 'text-ink'}`;
  return (
    <label className={`flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed ${dark ? 'text-white/75' : 'text-muted'} ${className}`}>
      <input type="checkbox" name="agree" required className="mt-0.5 size-4 shrink-0 cursor-pointer accent-accent" />
      <span>
        I agree to the <Link href="/terms" target="_blank" className={link}>Terms &amp; Conditions</Link>, <Link href="/privacy" target="_blank" className={link}>Privacy Policy</Link> and <Link href="/cancellation-refund" target="_blank" className={link}>Cancellation &amp; Refund Policy</Link>.
      </span>
    </label>
  );
}
