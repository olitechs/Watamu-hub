import Link from "next/link";

/**
 * Branded root 404. Rendered when a route segment calls `notFound()` or a
 * URL matches no route. Kept a server component so it ships with zero JS.
 */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 text-center">
      <h2 className="font-heading text-3xl font-semibold text-night">
        Not found
      </h2>
      <p className="mt-3 text-night/70">
        We could not find what you were looking for.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/"
          className="rounded-full bg-coral px-7 py-3 font-semibold text-night transition-transform duration-200 hover:-translate-y-0.5 hover:bg-coral-deep hover:text-white"
        >
          Go home
        </Link>
        <Link
          href="/properties"
          className="rounded-full border border-night/15 bg-white px-7 py-3 font-semibold text-night transition-colors hover:bg-night/5"
        >
          Browse properties
        </Link>
      </div>
    </div>
  );
}
