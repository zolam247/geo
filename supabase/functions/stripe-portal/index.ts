// Opens the Stripe customer portal for the signed-in player, so they can cancel,
// switch between monthly and yearly, or change their card. Secret: STRIPE_API_KEY.
import Stripe from 'https://esm.sh/stripe@14?target=denonext';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4?target=denonext';

const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY') ?? '', { apiVersion: '2024-11-20.acacia' });
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
    const { data: { user } } = await admin.auth.getUser(token);
    if (!user) return json({ error: 'Not signed in' }, 401);
    const { data: prof } = await admin.from('profiles').select('stripe_customer').eq('id', user.id).maybeSingle();
    if (!prof?.stripe_customer) return json({ error: 'No subscription' }, 404);
    let back = 'https://geo-sable-sigma.vercel.app/';
    try { const b = (await req.json())?.returnUrl; if (typeof b === 'string' && /^https:\/\//.test(b)) back = b; } catch (_) { /* no body */ }
    const session = await stripe.billingPortal.sessions.create({ customer: prof.stripe_customer, return_url: back });
    return json({ url: session.url });
  } catch (err) {
    console.error(err);
    return json({ error: 'Could not open the billing page' }, 500);
  }
});
