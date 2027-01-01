import { describe, expect, it, vi } from "vitest";
import { isActivePaidMembership, requireSubscriber } from "../../supabase/functions/_shared/subscriberAccess";

const now = Date.parse("2027-01-01T12:18:00Z");
const membership = (code = "basic", end: string | null = "2027-02-01T00:00:00Z", status = "active") => ({ status, current_period_end: end, pricing_plans: { code, price_usd: code === "free" || code === "trial" ? 0 : 19 } });
function client(rows: any[] = [], options: { guest?: boolean; admin?: boolean; sports?: boolean; error?: boolean } = {}) {
  const chain: any = { select: vi.fn(() => chain), eq: vi.fn(() => chain), then: (resolve: any) => Promise.resolve({ data: rows, error: options.error ? new Error("unavailable") : null }).then(resolve) };
  return { auth: { getUser: vi.fn(async () => ({ data: { user: options.guest ? null : { id: "member" } }, error: null })) }, from: vi.fn(() => chain), rpc: vi.fn(async (name: string, args: any) => ({ data: name === "has_role" ? !!options.admin && args._role === "admin" : !!options.sports, error: null })) };
}

describe("subscriber-only AI tools", () => {
  it.each(["free", "trial"])("does not grant AI tools to an active %s account", code => expect(isActivePaidMembership(membership(code), now)).toBe(false));
  it.each(["starter", "basic", "vip", "standard", "elite"])("recognizes active paid %s membership", code => expect(isActivePaidMembership(membership(code), now)).toBe(true));
  it("rejects expiry at the exact end time", () => expect(isActivePaidMembership(membership("vip", new Date(now).toISOString()), now)).toBe(false));
  it("rejects pending payments", () => expect(isActivePaidMembership(membership("basic", null, "pending_payment"), now)).toBe(false));
  it("blocks guests before any membership query", async () => {
    const api = client([], { guest: true }); const result = await requireSubscriber(api, {});
    expect(result).toBeInstanceOf(Response); expect((result as Response).status).toBe(401); expect(api.from).not.toHaveBeenCalled();
  });
  it("blocks trial accounts on the server", async () => {
    const result = await requireSubscriber(client([membership("trial", null)]), {});
    expect((result as Response).status).toBe(403);
  });
  it("allows paid chart requests", async () => expect(await requireSubscriber(client([membership("basic", null)]), {})).toEqual({ userId: "member", isStaff: false }));
  it("does not accept a sports grant without paid membership", async () => {
    const api = client([], { sports: true }); expect((await requireSubscriber(api, {}, true) as Response).status).toBe(403);
    expect(api.rpc).not.toHaveBeenCalledWith("has_sports_betting_access", expect.anything());
  });
  it("retains sports plan entitlement checks", async () => expect((await requireSubscriber(client([membership("basic", null)]), {}, true) as Response).status).toBe(403));
  it("allows subscribed sports members with sports access", async () => expect(await requireSubscriber(client([membership("vip", null)], { sports: true }), {}, true)).toEqual({ userId: "member", isStaff: false }));
  it("preserves authorized admin management", async () => expect(await requireSubscriber(client([], { admin: true }), {}, true)).toEqual({ userId: "member", isStaff: true }));
  it("fails closed when membership lookup fails", async () => expect((await requireSubscriber(client([membership("vip", null)], { error: true }), {}) as Response).status).toBe(403));
});
