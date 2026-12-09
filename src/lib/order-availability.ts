import { isRegion } from "./site";

/** Records must be maintained separately for each receiving market.
 * Do not add a record until the product authorization and dispensing route
 * have both been verified. An absent, expired, or incomplete record blocks orders.
 */
type Approval = { authorization: string; dispensingRoute: string; validThrough: string };
const approvals: ReadonlyMap<string, Approval> = new Map();

export const ORDER_UNAVAILABLE = "Not available for purchase in your region.";

export function canOrderProduct(slug: string, region: unknown): boolean {
  if (!isRegion(region)) return false;
  const approval = approvals.get(`${region}:${slug}`);
  const until = approval && Date.parse(approval.validThrough);
  return Boolean(approval?.authorization.trim() && approval.dispensingRoute.trim() &&
    until && until >= Date.now());
}

export function canOrderItems(items: readonly { slug: string }[], region: unknown) {
  return items.length > 0 && items.every(({ slug }) => canOrderProduct(slug, region));
}
