/** In-app Ambassador copy. The application form stays on the website. */

export const AMBASSADOR_APPLY_URL = 'https://www.shoponlythefinest.com/ambassador';

export const AMBASSADOR_PERKS = [
  'First look at drops',
  'A public profile on the brand site',
  'Commission on sales from your link',
] as const;

export const AMBASSADOR_FAQ = [
  {
    q: 'What does an ambassador do?',
    a: 'Wear the brand, share your link, and bring people to the shop. Commission is paid from the website program, not inside this app.',
  },
  {
    q: 'Where do I apply?',
    a: 'The application form stays on the website because it needs the brand account service. This app does not collect that form.',
  },
  {
    q: 'Is membership the same thing?',
    a: 'No. Inner Circle is an in-app subscription. Ambassador and affiliate sign-up stay on the website.',
  },
] as const;

export const AMBASSADOR_LINKS = [
  {
    icon: 'diamond' as const,
    title: 'Inner Circle',
    sub: 'The private community. Membership is an in-app subscription, not a website checkout.',
    route: '/membership' as const,
  },
  {
    icon: 'card' as const,
    title: 'Membership',
    sub: 'Open the tier list to subscribe or restore a purchase. The store products are not configured yet.',
    route: '/membership' as const,
  },
  {
    icon: 'trending-up' as const,
    title: 'Affiliate Dashboard',
    sub: 'Track your links, referrals, and payouts on the website.',
    url: 'https://www.shoponlythefinest.com/affiliate-dashboard',
  },
] as const;
