/**
 * Root loading UI. Shown while a route segment streams in (e.g. navigation
 * to a `dynamic` / blocking page). Kept light so mid-range phones on weak
 * data get a fast, skeleton-first experience.
 */
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="h-8 bg-night/10 rounded-lg w-3/4 mb-4" />
      <div className="h-4 bg-night/10 rounded-lg w-1/2 mb-4" />
      <div className="h-4 bg-night/10 rounded-lg w-1/3" />
    </div>
  );
}
