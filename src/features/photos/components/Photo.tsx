"use client";

/* eslint-disable @next/next/no-img-element -- next/image would put the private photo link into an address of ours. */
import { useRef, useState } from "react";
import { CarFront, UserRound } from "lucide-react";
import { cn } from "@/shared/utils/cn";
import { driverInitials } from "../utils/photo";

type Props = {
  kind: "driver" | "vehicle";
  name: string;
  /** An https link, or "" when there is no photo. */
  url: string;
  /** Reads the record again for a fresh link, when the picture cannot be loaded. */
  reload: () => void;
  className?: string;
};

/** A driver's photo (round) or a vehicle's (wide). Without one: the driver's initials or a car. */
export function Photo({ kind, name, url, reload, className }: Props) {
  const [broken, setBroken] = useState("");
  const retried = useRef(false); // one fresh link per failure, never a loop
  const driver = kind === "driver";
  const box = cn("shrink-0 overflow-hidden bg-brand-light text-brand-text", driver ? "size-24 rounded-full" : "aspect-video w-full max-w-sm rounded-xl", className);

  if (url && url !== broken)
    return (
      <img
        src={url}
        alt={`Photo of ${name}`}
        referrerPolicy="no-referrer"
        className={cn(box, "object-cover")}
        onLoad={() => {
          retried.current = false;
        }}
        onError={() => {
          setBroken(url);
          if (retried.current) return;
          retried.current = true;
          reload();
        }}
      />
    );

  return (
    <span role="img" aria-label={`No photo of ${name}`} className={cn(box, "flex items-center justify-center text-lg font-bold")}>
      {driver ? driverInitials(name) || <UserRound className="size-6" aria-hidden="true" /> : <CarFront className="size-10" aria-hidden="true" />}
    </span>
  );
}
