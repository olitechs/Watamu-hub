"use client";

/**
 * Root error boundary. Catches unexpected runtime errors in route segments
 * (pages, layouts below it) and offers a retry. Errors from server
 * components include a `digest` that matches the server-side log.
 */
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 text-center">
      <h2 className="font-heading text-3xl font-semibold text-night">
        Something went wrong
      </h2>
      <p className="mt-3 text-night/70">
        We had a temporary problem. Try again to refresh the page.
      </p>
      <button
        onClick={reset}
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-coral px-7 py-3 font-semibold text-night transition-transform duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white"
      >
        Try again
      </button>
    </div>
  );
}
