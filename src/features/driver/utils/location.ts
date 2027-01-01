// features/driver/utils/location.ts: a position from the browser, as POST /driver/trips/{reference}/location takes it.
// The limits are from the backend source (the live server may differ). Positions are never logged or saved.

export type LocationPoint = { latitude: number; longitude: number; accuracy?: number; speed?: number; heading?: number; recordedAt: string };

const within = (v: number | null, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : undefined);

/** null when the browser gives no usable place. Speed goes from metres per second to km/h. */
export function toPoint({ coords, timestamp }: GeolocationPosition): LocationPoint | null {
  const latitude = within(coords.latitude, -90, 90);
  const longitude = within(coords.longitude, -180, 180);
  if (latitude === undefined || longitude === undefined) return null;
  const accuracy = within(coords.accuracy, 0, Number.MAX_SAFE_INTEGER);
  const speed = within(coords.speed === null ? null : coords.speed * 3.6, 0, 300);
  const heading = within(coords.heading, 0, 360);
  return {
    latitude,
    longitude,
    ...(accuracy === undefined ? {} : { accuracy }),
    ...(speed === undefined ? {} : { speed }),
    ...(heading === undefined ? {} : { heading }),
    recordedAt: new Date(timestamp).toISOString(),
  };
}

/** Google Maps directions to "latitude,longitude" or an address. */
export const directionsUrl = (destination: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
