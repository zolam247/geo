// Supabase project used for accounts, leaderboards, friends and multiplayer on the public site.
// The publishable key is meant to be public; the database's row-level security rules protect the data.
export const SUPABASE_URL = 'https://ufoqkdewhqeltjjzpyjt.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_sUEtHP6wTq6kyvnhDzikBQ_1lIGxgBd';

// Terle Premium ($5 USD / month). Paste your Stripe Payment Link here (a subscription link for $5/month).
// The site adds ?client_reference_id=<player id> so the stripe-webhook function knows who paid.
export const STRIPE_PAYMENT_LINK = 'https://buy.stripe.com/test_14A4gBdaegt25iS06p8g000';
