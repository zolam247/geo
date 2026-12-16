// Supabase project used for accounts, leaderboards, friends and multiplayer on the public site.
// The publishable key is meant to be public; the database's row-level security rules protect the data.
export const SUPABASE_URL = 'https://ufoqkdewhqeltjjzpyjt.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_sUEtHP6wTq6kyvnhDzikBQ_1lIGxgBd';

// Terle Premium: three Stripe Payment Links (test mode — swap for the live links when Stripe is activated).
// The site adds ?client_reference_id=<player id> so the stripe-webhook function knows who paid.
export const STRIPE_LINKS = {
  trial: 'https://buy.stripe.com/test_eVqdRb8TY6Ss8v45qJ8g002',   // 7 days free, then $50 USD / year
  monthly: 'https://buy.stripe.com/test_14A4gBdaegt25iS06p8g000', // $5 USD / month
  yearly: 'https://buy.stripe.com/test_8x214pgmqekU7r03iB8g001',  // $50 USD / year
};
// Stripe's own sign-in page for the billing portal (fallback when the portal function can't be reached).
export const STRIPE_PORTAL_LOGIN = 'https://billing.stripe.com/p/login/test_14A4gBdaegt25iS06p8g000';
export const CONTACT_EMAIL = 'terlegames@gmail.com';
