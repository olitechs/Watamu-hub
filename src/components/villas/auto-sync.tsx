"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { syncNowAction } from "@/app/villas/actions";

/**
 * Triggers a throttled sync when the owner dashboard opens. The server skips
 * sources attempted within the last 10 minutes, so remounts/navigations don't
 * hammer Airbnb/Booking. Refreshes the route only when a fetch actually ran.
 */
export function AutoSync() {
  const router = useRouter();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    const formData = new FormData();
    formData.set("mode", "auto");
    syncNowAction(null, formData)
      .then((result) => {
        if (result.attempted) router.refresh();
      })
      .catch(() => {
        // Background convenience only — errors surface on the manual button.
      });
  }, [router]);

  return null;
}
