"use client";

import { useActionState } from "react";
import { Loader2, ThumbsDown, ThumbsUp } from "lucide-react";

import { voteFundi, type VoteFundiResult } from "@/app/fundis/actions";
import { cn } from "@/lib/utils";

interface FundiVoteProps {
  fundiId: string;
  fundiName: string;
  initialScore: number;
}

/**
 * "Showed up" / "didn't show up" voting.
 *
 * Two submit buttons share one form; the clicked button's `value` (+1 / -1)
 * is sent to the `voteFundi` server action, which identifies the voter by a
 * salted hash of their IP and rate-limits per IP. The server returns the new
 * cached score, which replaces the initial value once the action settles.
 */
export function FundiVote({ fundiId, fundiName, initialScore }: FundiVoteProps) {
  const [state, formAction, pending] = useActionState<VoteFundiResult | null, FormData>(
    voteFundi,
    null,
  );

  const result = state as VoteFundiResult | null;
  const score = result?.score ?? initialScore;
  const error = result?.errors
    ? Object.values(result.errors).flat()[0]
    : undefined;

  return (
    <div className="rounded-2xl border border-night/8 bg-white p-6 shadow-[0_8px_30px_rgb(11_42_60/0.06)]">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-lg font-semibold text-night">
            Did {fundiName.split(" ")[0]} show up?
          </h2>
          <p className="mt-1 text-sm text-night/70">
            One vote per neighbour — rate-limited and tied to a hashed
            identifier, never your IP address.
          </p>
        </div>
        <span
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-sun/20 px-3 py-1.5 font-semibold text-night"
          aria-label={`Community score: ${score}`}
          aria-live="polite"
        >
          <ThumbsUp aria-hidden className="size-4 text-lagoon" />
          {score > 0 ? `+${score}` : score}
        </span>
      </div>

      <form action={formAction} className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input type="hidden" name="fundiId" value={fundiId} />
        <button
          type="submit"
          name="value"
          value="1"
          disabled={pending}
          className={cn(
            "inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-mangrove px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgb(46_158_107/0.3)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-mangrove/90",
            pending && "cursor-not-allowed opacity-60",
          )}
        >
          {pending ? (
            <Loader2 aria-hidden className="size-4 animate-spin" />
          ) : (
            <ThumbsUp aria-hidden className="size-4" />
          )}
          Showed up
        </button>
        <button
          type="submit"
          name="value"
          value="-1"
          disabled={pending}
          className={cn(
            "inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-coral/40 bg-white px-5 py-3 text-sm font-semibold text-coral-deep transition-colors duration-200 hover:bg-coral/10",
            pending && "cursor-not-allowed opacity-60",
          )}
        >
          {pending ? (
            <Loader2 aria-hidden className="size-4 animate-spin" />
          ) : (
            <ThumbsDown aria-hidden className="size-4" />
          )}
          Didn&apos;t show up
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-3 text-sm text-coral">
          {error}
        </p>
      )}
      {result?.ok && !result.saved && (
        <p role="status" className="mt-3 text-sm text-night/70">
          Voting is in preview mode — connect Supabase to record votes.
        </p>
      )}
      {result?.ok && result.saved && (
        <p role="status" className="mt-3 text-sm text-mangrove">
          Thanks — your vote was recorded.
        </p>
      )}
    </div>
  );
}
