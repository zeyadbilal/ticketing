import Stripe from 'stripe';

let stripeClient: Stripe | undefined;

export const getStripe = () => {
  const key = process.env.STRIPE_KEY;
  if (!key) {
    throw new Error('STRIPE_KEY must be configured before processing payments');
  }

  stripeClient ??= new Stripe(key, {
    apiVersion: '2025-02-24.acacia',
  });
  return stripeClient;
};
