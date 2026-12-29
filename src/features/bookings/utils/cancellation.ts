// features/bookings/utils/cancellation.ts: reads the API's cancellation policy and charge answers.
import { get, isObj, num, str } from "@/shared/utils/pick";
import { rupees } from "@/shared/utils/format-currency";
import { readList } from "./read-booking";

/**
 * The policy for one trip type: the one made for it, else the one for "every other service" (no serviceType).
 * Returns it as sentences to show, or an empty list when there is no readable policy.
 */
export function policyLines(data: unknown, serviceType: string | null | undefined): string[] {
  const policies = readList(data).filter(isObj);
  const policy = policies.find((p) => serviceType && p.serviceType === serviceType) ?? policies.find((p) => !str(p.serviceType));
  const list = get(policy, "windows");
  if (!Array.isArray(list)) return [];

  const windows = list
    .map((w) => ({ hours: num(get(w, "minHoursBefore")), percent: num(get(w, "chargePercent")), fixed: num(get(w, "fixedCharge")) ?? 0 }))
    .flatMap((w) => (w.hours === null || w.percent === null ? [] : [{ hours: w.hours, percent: w.percent, fixed: w.fixed }]))
    .sort((a, b) => b.hours - a.hours);

  const lines = windows.map((w, i) => {
    const before = windows[i - 1]?.hours;
    const when = before === undefined ? (w.hours > 0 ? `${w.hours} hours or more before pickup` : "at any time before pickup") : w.hours > 0 ? `${w.hours} to ${before} hours before pickup` : `less than ${before} hours before pickup`;
    const charge = [w.percent > 0 ? `${w.percent}% of the fare` : "", w.fixed > 0 ? rupees(w.fixed) : ""].filter(Boolean).join(" + ");
    return charge ? `${charge} if you cancel ${when}.` : `Free if you cancel ${when}.`;
  });

  const noShow = num(get(policy, "noShowChargePercent"));
  return noShow === null || lines.length === 0 ? lines : [...lines, `${noShow}% of the fare if you do not show up.`];
}

/** What cancelling now would cost, from GET /bookings/{reference}/cancellation. */
export function readCharge(data: unknown) {
  return {
    cancellable: get(data, "cancellable") !== false,
    paid: num(get(data, "paid")),
    charge: num(get(data, "charge")),
    percent: num(get(data, "chargePercent")),
    refund: num(get(data, "refund")),
  };
}
