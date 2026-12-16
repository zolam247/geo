// Stripe webhook for Terle Premium ($5 USD / month, $50 USD / year, or a 7-day free trial of the yearly plan).
// Stripe calls this after checkout and on every subscription change; it sets profiles.premium_until.
// Secrets (set in Supabase): STRIPE_API_KEY, STRIPE_WEBHOOK_SIGNING_SECRET.
import Stripe from 'https://esm.sh/stripe@14?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4?target=denonext';

const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY') ?? '', { apiVersion: '2024-11-20' });
const crypto = Stripe.createSubtleCryptoProvider();
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const until = (sub: Stripe.Subscription) => {
  if (!['active', 'trialing', 'past_due'].includes(sub.status)) return null;
  const end = sub.status === 'trialing' && sub.trial_end ? sub.trial_end : (sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end);
  return end ? new Date(end * 1000).toISOString() : null;
};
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
      await admin.from('profiles').update(event.type === 'customer.subscription.deleted' ? { premium_until: null, premium_plan: null } : fields(sub)).eq('stripe_customer', String(sub.customer));
    } else if (event.type === 'invoice.paid') {
      const inv = event.data.object as Stripe.Invoice;
      if (inv.subscription) {
        const sub = await stripe.subscriptions.retrieve(String(inv.subscription));
        await admin.from('profiles').update(fields(sub)).eq('stripe_customer', String(inv.customer));
      }
    }
  } catch (err) {
    console.error(err);
    return new Response('Update failed', { status: 500 });
  }
  return new Response(JSON.stringify({ received: true }), { headers: { 'Content-Type': 'application/json' } });
});
