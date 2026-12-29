"use client";

import { useOptimistic, startTransition } from "react";
import { toggleRegistration } from "@/app/(app)/actions";

// Apuntarse / desapuntarse: el botón cambia en el acto y se guarda por detrás
export function RegisterToggle({
  eventId, personId, on, label, onText,
}: { eventId: string; personId: string; on: boolean; label: string; onText: string }) {
  const [optimisticOn, setOptimisticOn] = useOptimistic(on);
  return (
    <form
      action={(fd) => {
        startTransition(async () => {
          setOptimisticOn(!on);
          await toggleRegistration(fd);
        });
      }}
    >
      <input type="hidden" name="event_id" value={eventId} />
      <input type="hidden" name="person_id" value={personId} />
      <input type="hidden" name="on" value={on ? "0" : "1"} />
      <button
        type="submit"
        aria-pressed={optimisticOn}
        className={`btn min-h-11 px-3.5 text-[15px] ${optimisticOn ? "btn-primary" : "btn-outline"}`}
      >
        {optimisticOn ? "✓ " : ""}
        {label}
        {optimisticOn ? onText : ""}
      </button>
    </form>
  );
}
