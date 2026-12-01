import { sumitCreds, listValidPayments, addDays, nowIL, round2, VAT_RATE } from './guestBooking.ts';

// Credit packages from the main price list in the contracts. Prices before VAT.
export const PACKAGES = [
  { hours: 10, price: 1440, discount: 10 },
  { hours: 20, price: 2720, discount: 15 },
  { hours: 30, price: 3840, discount: 20 },
  { hours: 40, price: 4800, discount: 25 },
];
export const VALID_DAYS = 365;
export const grossOf = (net) => round2(net * (1 + VAT_RATE));

// Activates packages whose payment Sumit confirmed. Safe to run often.
export async function confirmPackages(sr) {
  const since = new Date(Date.now() - 2 * 86_400_000).toISOString();
  const open = (await sr.entities.CreditPackage.filter({ status: 'awaiting_payment', created_date: { $gte: since } }, { limit: 200 })).items;
  const creds = sumitCreds();
  if (!creds || !open.length) return { packages_checked: open.length, packages_paid: 0 };
  const payments = await listValidPayments(creds, since, new Date(Date.now() + 86_400_000).toISOString());
  const byNumber = new Map(payments.filter((p) => p.ExternalIdentifier).map((p) => [p.ExternalIdentifier, p]));
  let paid = 0;
  for (const k of open) {
    const p = byNumber.get(k.number);
    if (!p || p.ValidPayment !== true || Number(p.Amount) + 0.01 < k.price_gross) continue;
    await sr.entities.CreditPackage.update(k.id, {
      status: 'active', paid_at: new Date().toISOString(), expires_at: addDays(nowIL().date, VALID_DAYS), payment_external_id: String(p.ID),
    });
    paid++;
  }
  return { packages_checked: open.length, packages_paid: paid };
}