'use client';

// Reopens the first-visit notice so a visitor can change their answer.
export function PrivacySettings({ className = '' }: { className?: string }) {
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event('w2g:consent-open'))}>Privacy settings</button>;
}
