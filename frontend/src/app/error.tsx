'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <h1 className="text-3xl font-semibold">Something went wrong</h1>
        <p className="lead">Please try again. You can also call us on +91 95382 30496.</p>
        <button type="button" onClick={reset} className="btn-primary mt-8">Try again</button>
      </div>
    </main>
  );
}
