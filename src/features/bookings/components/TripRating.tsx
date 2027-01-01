"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Star } from "lucide-react";
import { useRating, useRatingOptions, useSaveRating } from "../hooks/use-bookings";
import { hold, release, useHeld } from "../hooks/use-rating-hold";
import { isUnsure } from "../utils/reschedule";
import type { Choice, Rating } from "../utils/rating";
import { Button } from "@/components/common/Button";
import { FormError } from "@/components/common/FormError";
import { TextArea } from "@/components/form";
import { errorMessage, isApiError } from "@/shared/api/api-error";
import { labelFromKey } from "@/shared/utils/format-text";

const LOOK = "h-11 rounded-full px-5";

/** Five 44px stars. Without `onPick` they only show the value. */
function Stars({ label, value, onPick }: { label: string; value: number; onPick?: (n: number) => void }) {
  const star = (n: number) => <Star className={`size-7 ${n <= value ? "fill-highlight text-highlight" : "text-muted-foreground/50"}`} aria-hidden="true" />;
  if (!onPick)
    return (
      <div className="flex gap-1" role="img" aria-label={`${label}: ${value} of 5`}>
        {[1, 2, 3, 4, 5].map((n) => <span key={n}>{star(n)}</span>)}
      </div>
    );
  return (
    <div className="flex gap-1" role="group" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${label}: ${n} of 5`} aria-pressed={n === value} onClick={() => onPick(n)} className="focus-ring flex size-11 items-center justify-center rounded-xl bg-muted">
          {star(n)}
        </button>
      ))}
    </div>
  );
}

/** The choices on offer, plus any the saved rating has that are no longer listed. */
const withSaved = (offered: Choice[], saved: string[]) => [
  ...offered,
  ...saved.filter((key) => !offered.some((o) => o.value === key)).map((key) => ({ value: key, label: labelFromKey(key) })),
];

type FormProps = { reference: string; saved: Rating | null; onClose: () => void };

function RatingForm({ reference, saved, onClose }: FormProps) {
  const options = useRatingOptions(); // without them, stars and a comment still work
  const save = useSaveRating(reference);
  const [error, setError] = useState("");
  const { control, handleSubmit, setValue } = useForm<Rating>({ defaultValues: saved ?? { stars: 0, aspects: {}, tags: [], comment: "" } });
  const [stars, aspects, tags] = useWatch({ control, name: ["stars", "aspects", "tags"] });
  const aspectChoices = withSaved(options.data?.aspects ?? [], Object.keys(saved?.aspects ?? {}));
  const tagChoices = withSaved(options.data?.tags ?? [], saved?.tags ?? []);

  /** Tapping the chosen value again clears an aspect. */
  const pickAspect = (key: string, n: number) => {
    const next = { ...aspects };
    if (next[key] === n) delete next[key];
    else next[key] = n;
    setValue("aspects", next);
  };

  const submit = handleSubmit(async (values) => {
    if (!values.stars || save.isPending) return;
    setError("");
    const comment = values.comment.trim();
    // A change sends every part, so what was cleared is cleared.
    const body = {
      stars: values.stars,
      ...(saved || Object.keys(values.aspects).length ? { aspects: values.aspects } : {}),
      ...(saved || values.tags.length ? { tags: values.tags } : {}),
      ...(saved || comment ? { comment } : {}),
    };
    try {
      await save.mutateAsync(body);
      onClose();
    } catch (e) {
      if (isApiError(e) && isUnsure(e)) hold(reference);
      else setError(errorMessage(e));
    }
  });

  return (
    <form onSubmit={submit} noValidate className="mt-3 space-y-4">
      <Stars label="Your rating" value={stars} onPick={(n) => setValue("stars", n)} />
      {aspectChoices.map((a) => (
        <div key={a.value} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium">{a.label}</p>
          <Stars label={a.label} value={aspects[a.value] ?? 0} onPick={(n) => pickAspect(a.value, n)} />
        </div>
      ))}
      {tagChoices.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Tags">
          {tagChoices.map((t) => {
            const on = tags.includes(t.value);
            return (
              <Button key={t.value} variant={on ? "solid" : "light"} size="none" className={`${LOOK} ${on ? "" : "bg-muted text-foreground hover:bg-border"}`} aria-pressed={on} onClick={() => setValue("tags", on ? tags.filter((k) => k !== t.value) : [...tags, t.value])}>
                {t.label}
              </Button>
            );
          })}
        </div>
      )}
      <TextArea control={control} name="comment" label="Comment (optional)" rows={3} />
      <FormError>{error}</FormError>
      <div className="flex flex-col gap-2 md:flex-row">
        <Button type="submit" size="none" className={LOOK} disabled={!stars || save.isPending}>
          {save.isPending ? "Sending..." : "Submit rating"}
        </Button>
        {saved && (
          <Button variant="light" size="none" className={`${LOOK} bg-muted text-foreground hover:bg-border`} disabled={save.isPending} onClick={onClose}>
            Keep my rating
          </Button>
        )}
      </div>
    </form>
  );
}

/** "Rate your trip", for a completed trip: the form, or the rating already given. */
export function TripRating({ reference }: { reference: string }) {
  const q = useRating(reference);
  const options = useRatingOptions();
  const held = useHeld(reference); // a rating may have gone through: no second try until it has been read again
  const [changing, setChanging] = useState(false);
  const saved = q.data ?? null;
  const name = (list: Choice[] | undefined, key: string) => list?.find((c) => c.value === key)?.label ?? labelFromKey(key);

  const check = async () => {
    const answer = await q.refetch();
    if (answer.isError) return;
    setChanging(false);
    release(reference);
  };

  return (
    <section className="panel min-w-0 p-5 max-md:shadow-sm">
      <h2 className="font-bold">{saved && !changing && !held ? "Your rating" : "Rate your trip"}</h2>
      {held ? (
        <div role="alert" className="mt-3 space-y-3 text-sm">
          <p>Your rating may have been saved. Check it before trying again.{q.isError && ` ${errorMessage(q.error)}`}</p>
          <Button size="none" className={`${LOOK} max-md:w-full`} disabled={q.isFetching} onClick={() => void check()}>
            {q.isFetching ? "Checking..." : "Check my rating"}
          </Button>
        </div>
      ) : q.isPending ? (
        <p className="mt-2 text-sm text-muted-foreground">Loading...</p>
      ) : q.isError && q.data === undefined ? (
        <div role="alert" className="mt-3 space-y-3 text-sm">
          <p>{errorMessage(q.error)}</p>
          <Button size="none" className={`${LOOK} max-md:w-full`} onClick={() => void q.refetch()}>Try again</Button>
        </div>
      ) : saved && !changing ? (
        <div className="mt-3 space-y-3 text-sm">
          <Stars label="Your rating" value={saved.stars} />
          {Object.entries(saved.aspects).map(([key, value]) => (
            <div key={key} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-medium">{name(options.data?.aspects, key)}</p>
              <Stars label={name(options.data?.aspects, key)} value={value} />
            </div>
          ))}
          {saved.tags.length > 0 && <p className="break-words text-muted-foreground">{saved.tags.map((t) => name(options.data?.tags, t)).join(" · ")}</p>}
          {saved.comment && <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{saved.comment}</p>}
          <Button size="none" className={`${LOOK} max-md:w-full`} onClick={() => setChanging(true)}>Change rating</Button>
        </div>
      ) : (
        <RatingForm reference={reference} saved={saved} onClose={() => setChanging(false)} />
      )}
    </section>
  );
}
