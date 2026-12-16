// Stripe webhook for Terle Premium ($5 USD / month, $50 USD / year, or a 7-day free trial of the yearly plan).
// Stripe calls this after checkout and on every subscription change; it sets profiles.premium_until.
// Secrets (set in Supabase): STRIPE_API_KEY, STRIPE_WEBHOOK_SIGNING_SECRET.
import Stripe from 'https://esm.sh/stripe@14?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4?target=denonext';

const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY') ?? '', { apiVersion: '2024-11-20.acacia' });
const crypto = Stripe.createSubtleCryptoProvider();
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const periodEnd = (sub: Stripe.Subscription) => sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end;
const until = (sub: Stripe.Subscription) => {
  if (!['active', 'trialing', 'past_due'].includes(sub.status)) return null;
  let end = sub.status === 'trialing' && sub.trial_end ? sub.trial_end : periodEnd(sub);
  if (sub.cancel_at && (!end || sub.cancel_at < end)) end = sub.cancel_at; // ends early after a refunded cancellation
  return end ? new Date(end * 1000).toISOString() : null;
};

// Refund rules (see refunds.html):
//  - the first payment (including the first yearly charge after a free trial) is refunded in full if the player cancels within 14 days of it;
//  - after that, a yearly plan is refunded for every whole month left (Premium stays on until the end of the current month),
//    and a monthly plan for every whole day left (Premium ends right away) — Québec's Consumer Protection Act, ss. 214.6–214.7.
const DAY = 86400, MONTH = 365.25 / 12 * DAY;
async function refundOnCancel(sub: Stripe.Subscription) {
  if (!sub.cancel_at_period_end || sub.metadata?.refund_done) return;
  const invId = typeof sub.latest_invoice === 'string' ? sub.latest_invoice : sub.latest_invoice?.id;
  if (!invId) return;
  const inv = await stripe.invoices.retrieve(invId);
  const paid = inv.amount_paid ?? 0, paidAt = inv.status_transitions?.paid_at ?? inv.created, now = Math.floor(Date.now() / 1000);
  if (inv.status !== 'paid' || paid <= 0) return; // nothing was charged (e.g. still in the free trial)
  const pi = typeof inv.payment_intent === 'string' ? inv.payment_intent : inv.payment_intent?.id;
  const charge = typeof inv.charge === 'string' ? inv.charge : inv.charge?.id;
  if (!pi && !charge) return;
  const paidInvoices = await stripe.invoices.list({ subscription: sub.id, status: 'paid', limit: 3 });
  const firstPayment = paidInvoices.data.filter(i => (i.amount_paid ?? 0) > 0).length <= 1;
  const refund = (amount: number, reason: string) => stripe.refunds.create({ ...(pi ? { payment_intent: pi } : { charge: charge! }), amount, metadata: { app: 'terle', reason } }, { idempotencyKey: `terle-refund-${sub.id}-${invId}` }); // a retried webhook never refunds twice
  if (firstPayment && now - paidAt <= 14 * DAY) {
    await refund(paid, 'cancelled within 14 days of first payment');
    await stripe.subscriptions.update(sub.id, { metadata: { ...sub.metadata, refund_done: 'full' } });
    await stripe.subscriptions.cancel(sub.id);
    return;
  }
  const interval = sub.items?.data?.[0]?.price?.recurring?.interval;
  const end = periodEnd(sub);
  if (!end) return;
  if (interval === 'year') { // refund every whole month left; Premium stays on until the end of the current month
    const monthsLeft = Math.floor((end - now) / MONTH);
    if (monthsLeft <= 0) return;
    await refund(Math.floor(paid * monthsLeft / 12), `${monthsLeft} unused months of a yearly plan`);
    await stripe.subscriptions.update(sub.id, { cancel_at_period_end: false, cancel_at: Math.round(end - monthsLeft * MONTH), metadata: { ...sub.metadata, refund_done: String(monthsLeft) } });
  } else { // monthly: refund every whole day left; Premium ends now
    const start = sub.current_period_start ?? sub.items?.data?.[0]?.current_period_start ?? paidAt;
    const daysLeft = Math.floor((end - now) / DAY), daysTotal = Math.max(1, Math.round((end - start) / DAY));
    if (daysLeft <= 0) return;
    await refund(Math.floor(paid * daysLeft / daysTotal), `${daysLeft} unused days of a monthly plan`);
    await stripe.subscriptions.update(sub.id, { metadata: { ...sub.metadata, refund_done: String(daysLeft) + 'd' } });
    await stripe.subscriptions.cancel(sub.id);
  }
}
const plan = (sub: Stripe.Subscription) => sub.status === 'trialing' ? 'trial' : sub.items?.data?.[0]?.price?.recurring?.interval === 'year' ? 'yearly' : 'monthly';
const fields = (sub: Stripe.Subscription) => ({ premium_until: until(sub), premium_plan: until(sub) ? plan(sub) : null, ...(sub.trial_end ? { trial_used: true } : {}) });

Deno.serve(async (req) => {
  const sig = req.headers.get('Stripe-Signature');
  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig!, Deno.env.get('STRIPE_WEBHOOK_SIGNING_SECRET')!, undefined, crypto);
  } catch (err) {
    return new Response(`Bad signature: ${(err as Error).message}`, { status: 400 });
  }
  try {
    if (event.type === 'checkout.session.completed') {
      // the site opens the payment link with ?client_reference_id=<player id>
      const s = event.data.object as Stripe.Checkout.Session;
      const userId = s.client_reference_id;
      if (userId && s.subscription) {
        const sub = await stripe.subscriptions.retrieve(String(s.subscription));
        await admin.from('profiles').update({ ...fields(sub), stripe_customer: String(s.customer) }).eq('id', userId);
      }
    } else if (event.type.startsWith('customer.subscription.')) {
      const sub = event.data.object as Stripe.Subscription;
      if (event.type === 'customer.subscription.updated') await refundOnCancel(sub);
      await admin.from('profiles').update(event.type === 'customer.subscription.deleted' ? { premium_until: null, premium_plan: null } : fields(sub)).eq('stripe_customer', String(sub.customer));
    } else if (event.type === 'invoice.paid') {
      const inv = event.data.object as Stripe.Invoice & { parent?: { subscription_details?: { subscription?: string } } };
      const subId = inv.subscription ?? inv.parent?.subscription_details?.subscription; // newer API versions moved it under parent
      if (subId) {
        const sub = await stripe.subscriptions.retrieve(String(subId));
        await admin.from('profiles').update(fields(sub)).eq('stripe_customer', String(inv.customer));
      }
    }
  } catch (err) {
    console.error(err);
    return new Response('Update failed', { status: 500 });
  }
  return new Response(JSON.stringify({ received: true }), { headers: { 'Content-Type': 'application/json' } });
});
