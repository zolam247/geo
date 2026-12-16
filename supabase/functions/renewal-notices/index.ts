// Daily job: emails yearly subscribers 60 to 90 days before their plan renews (Québec Consumer Protection Act, s. 214.4).
// Runs from pg_cron. Does nothing until the secrets RESEND_API_KEY and EMAIL_FROM (e.g. "Terle <billing@yourdomain>") are set.
// Each subscription is emailed once per renewal: the renewal date is stored in its Stripe metadata.
import Stripe from 'https://esm.sh/stripe@14?target=denonext';

const stripe = new Stripe(Deno.env.get('STRIPE_API_KEY') ?? '', { apiVersion: '2024-11-20.acacia' });
const SITE = 'https://geo-sable-sigma.vercel.app/';
const DAY = 86400;
const json = (o: unknown) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });

function email(date: Date, amount: string) {
  const en = date.toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
  const fr = date.toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric' });
  return {
    subject: `Your Terle Premium renews on ${en} · Votre abonnement Terle Premium se renouvelle le ${fr}`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:560px;line-height:1.55;color:#111">
<h2>Terle Premium</h2>
<p>Your yearly plan renews automatically on <b>${en}</b> at <b>${amount}</b> plus applicable taxes, charged to the card on file.</p>
<p>Nothing to do if you want to keep it. To cancel, open your account on <a href="${SITE}">Terle</a> → Manage subscription. You can cancel at any time, even after the renewal: every whole month left is refunded automatically.</p>
<hr style="border:0;border-top:1px solid #ddd;margin:20px 0">
<p>Votre forfait annuel se renouvelle automatiquement le <b>${fr}</b> au prix de <b>${amount}</b> plus les taxes applicables, prélevé sur la carte enregistrée.</p>
<p>Rien à faire pour le garder. Pour l’annuler, ouvrez votre compte sur <a href="${SITE}">Terle</a> → Gérer l’abonnement. Vous pouvez annuler en tout temps, même après le renouvellement : chaque mois complet restant est remboursé automatiquement.</p>
<p style="color:#666;font-size:13px">Terle · terlegames@gmail.com · <a href="${SITE}terms.html">Terms / Conditions</a> · <a href="${SITE}refunds.html">Refunds / Remboursements</a></p></div>`,
  };
}

Deno.serve(async () => {
  const key = Deno.env.get('RESEND_API_KEY'), from = Deno.env.get('EMAIL_FROM');
  if (!key || !from) return json({ skipped: 'RESEND_API_KEY / EMAIL_FROM not set' });
  const now = Math.floor(Date.now() / 1000);
  let sent = 0, checked = 0;
  for await (const sub of stripe.subscriptions.list({ status: 'active', limit: 100, expand: ['data.customer'] })) {
    const item = sub.items.data[0], price = item?.price;
    if (price?.recurring?.interval !== 'year' || price?.metadata?.app !== 'terle') continue; // Terle's yearly plan only
    checked++;
    const end = sub.current_period_end ?? item.current_period_end, days = (end - now) / DAY;
    if (days < 60 || days > 90 || sub.cancel_at_period_end || sub.cancel_at || sub.metadata?.renewal_notice === String(end)) continue;
    const to = (sub.customer as Stripe.Customer)?.email;
    if (!to) continue;
    const amount = `$${((price.unit_amount ?? 5000) / 100).toFixed(2)} ${(price.currency ?? 'usd').toUpperCase()}`;
    const { subject, html } = email(new Date(end * 1000), amount);
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to, subject, html }) });
    if (!r.ok) { console.error('email failed', sub.id, r.status, await r.text()); continue; }
    await stripe.subscriptions.update(sub.id, { metadata: { ...sub.metadata, renewal_notice: String(end) } });
    sent++;
  }
  return json({ checked, sent });
});
