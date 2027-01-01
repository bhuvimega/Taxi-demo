// BROWSER service: the only place that knows how to call the driver portal. Calls the GoCabxi API directly with the
// driver portal's own token (the "driver" scope), never the customer or admin one.
import { ApiError } from "@/shared/api/api-error";
import { gocabxi } from "@/shared/api/gocabxi-client";
import { endSession } from "@/shared/auth/end-session";
import { tokens } from "@/shared/auth/token-store";
import { pickTokens } from "@/shared/auth/tokens";
import { GOCABXI_API } from "@/shared/endpoints";
import type { LocationPoint } from "../utils/location";

export const NOT_A_DRIVER = "This mobile number is not registered as a driver account. Ask your vendor to add you as a driver.";

/**
 * POST /auth/otp/verify, then asks the API itself whether this account may use driver calls (GET /driver/profile);
 * we never guess from role names. Only a driver's tokens are kept.
 */
export async function driverVerifyOtp({ mobile, code }: { mobile: string; code: string }) {
  const data = await gocabxi.post<unknown>(GOCABXI_API.auth.verifyOtp, { mobile, code }, { scope: "none" });
  const pair = pickTokens(data);
  if (!pair) throw new ApiError(502, "Signed in, but the answer could not be read. Please try again.");

  try {
    await gocabxi.get(GOCABXI_API.driver.profile, { scope: "none", headers: { Authorization: `Bearer ${pair.access}` } });
  } catch (e) {
    // End the login we just made, so its refresh token is not left valid.
    await gocabxi.post(GOCABXI_API.auth.logout, { refreshToken: pair.refresh }, { scope: "none" }).catch(() => null);
    if (e instanceof ApiError && [401, 403, 404].includes(e.status)) throw new ApiError(403, NOT_A_DRIVER);
    throw new ApiError(502, "We could not check your driver account. Please request a new code and try again.");
  }

  tokens.set("driver", pair);
}

export const getDriverProfile = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.driver.profile, { scope: "driver", signal });

/** Ends the driver session (POST /auth/logout, then forgets the driver tokens). Never throws. */
export const driverLogout = () => endSession("driver");

export const listDriverTrips = (signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.driver.trips, { scope: "driver", signal });

export const getDriverTrip = (reference: string, signal?: AbortSignal) =>
  gocabxi.get<unknown>(GOCABXI_API.driver.trip(reference), { scope: "driver", signal });

export type TripAction = "confirm" | "en-route" | "arrived" | "start" | "complete" | "exception";

/** Moves a trip along, or reports a problem with it. The API decides whether the step is allowed. */
export const postDriverTrip = (reference: string, action: TripAction, body?: unknown) =>
  gocabxi.post<unknown>(GOCABXI_API.driver.tripAction(reference, action), body, { scope: "driver" });

/** 1 to 100 points of where the trip's car is now. */
export const postDriverLocation = (reference: string, points: LocationPoint[]) =>
  gocabxi.post<unknown>(GOCABXI_API.driver.tripLocation(reference), { points }, { scope: "driver" });
