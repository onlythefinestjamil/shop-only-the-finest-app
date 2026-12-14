/**
 * Customer policies ported from the website legal pages at fix/launch-2027.
 * The live pages still render from only-the-finest-app until that site changes.
 */

import { FREE_SHIPPING_THRESHOLD } from './config';

export type PolicyBlock =
  | { kind: 'p'; text: string }
  | { kind: 'h'; text: string }
  | { kind: 'li'; text: string };

export type StorePolicy = {
  path: string;
  title: string;
  updated: string;
  blocks: PolicyBlock[];
};

const SUPPORT = 'support@shoponlythefinest.com';
const RETURNS_MAIL = 'jamiljohnson@illustratorsent.com';

export const SHIPPING_POLICY: StorePolicy = {
  path: '/shipping-policy',
  title: 'Shipping Policy',
  updated: '2026',
  blocks: [
    { kind: 'p', text: 'Thank you for shopping with Only The Finest. Please review our shipping policy below.' },
    { kind: 'h', text: 'Processing time' },
    { kind: 'p', text: 'All orders are processed within 2–5 business days (excluding weekends and holidays) after the order confirmation email. You will receive another notification when the order has shipped.' },
    { kind: 'h', text: 'Domestic shipping (United States)' },
    { kind: 'li', text: 'Standard shipping — 5–8 business days' },
    { kind: 'li', text: 'Expedited shipping — 2–3 business days' },
    { kind: 'li', text: `Free shipping on orders over $${FREE_SHIPPING_THRESHOLD}` },
    { kind: 'p', text: 'Shipping charges are calculated and displayed at checkout.' },
    { kind: 'h', text: 'International shipping' },
    { kind: 'p', text: 'We ship internationally. Rates and delivery estimates vary by destination and are calculated at checkout.' },
    { kind: 'p', text: 'Import duties and taxes, including VAT, may be charged when a shipment reaches the destination country. Only The Finest is not responsible for those charges.' },
    { kind: 'h', text: 'Order tracking' },
    { kind: 'p', text: 'When an order ships, the shipping confirmation email includes the tracking number. Allow 48 hours after that email for tracking to become available. Carrier tracking inside this app is not connected yet.' },
    { kind: 'h', text: 'P.O. boxes' },
    { kind: 'p', text: 'We ship to P.O. boxes via standard carriers. Expedited shipping may not be available for those addresses.' },
    { kind: 'h', text: 'Lost or stolen packages' },
    { kind: 'p', text: `Only The Finest is not responsible for lost or stolen packages confirmed as delivered to the address on the order. Contact the carrier first. If the issue remains unresolved, email ${SUPPORT}.` },
    { kind: 'h', text: 'Contact' },
    { kind: 'p', text: `Shipping questions go to ${SUPPORT}. We respond within 1–2 business days.` },
  ],
};

export const RETURN_POLICY: StorePolicy = {
  path: '/return-policy',
  title: 'Return and refund policy',
  updated: '2026',
  blocks: [
    { kind: 'p', text: 'We have a 30-day return policy. You have 30 days after receiving an item to request a return.' },
    { kind: 'p', text: 'The item must be unworn or unused, with tags, and in its original packaging. You also need the receipt or proof of purchase.' },
    { kind: 'p', text: `To start a return, email ${RETURNS_MAIL}. If the return is accepted, we send a return shipping label and instructions. Items sent back without a request are not accepted.` },
    { kind: 'h', text: 'Damages and issues' },
    { kind: 'p', text: 'Inspect the order when it arrives and contact us immediately if an item is defective, damaged, or incorrect.' },
    { kind: 'h', text: 'Exceptions' },
    { kind: 'p', text: 'Perishable goods, custom or personalized products, personal care goods, hazardous materials, flammable liquids, and gases cannot be returned. Sale items and gift cards cannot be returned.' },
    { kind: 'h', text: 'Exchanges' },
    { kind: 'p', text: 'Return the item you have. After the return is accepted, place a separate order for the new item.' },
    { kind: 'h', text: 'European Union — 14-day cooling off' },
    { kind: 'p', text: 'If merchandise is shipped into the European Union, you may cancel or return the order within 14 days, for any reason. The item must still be unworn or unused, with tags, in its original packaging, and you need proof of purchase.' },
    { kind: 'h', text: 'Refunds' },
    { kind: 'p', text: 'We notify you after the return is inspected. If approved, the refund goes to the original payment method within 10 business days. Banks can take additional time to post it.' },
    { kind: 'p', text: `If more than 15 business days have passed since approval, email ${RETURNS_MAIL}.` },
  ],
};

export const REFUND_POLICY: StorePolicy = {
  path: '/refund-policy',
  title: 'Refund Policy',
  updated: 'May 2, 2026',
  blocks: [
    { kind: 'h', text: 'Eligibility' },
    { kind: 'p', text: 'Refunds are accepted within 30 days of delivery for items that are unworn, unwashed, and in original condition with all tags attached. These items are not eligible:' },
    { kind: 'li', text: 'Sale or discounted items' },
    { kind: 'li', text: 'Items marked as final sale' },
    { kind: 'li', text: 'Customized or personalized products' },
    { kind: 'li', text: 'Items showing signs of wear or wash' },
    { kind: 'h', text: 'Refund process' },
    { kind: 'p', text: 'After we receive and inspect the return, we notify you of the approval or rejection. Approved refunds are processed to the original payment method within 5–7 business days.' },
    { kind: 'h', text: 'Late or missing refunds' },
    { kind: 'p', text: `If a refund has not arrived after 7 business days, check with the bank or card issuer first. Then email ${SUPPORT}.` },
    { kind: 'h', text: 'Shipping costs' },
    { kind: 'p', text: 'Return shipping inside the US is covered for eligible returns. International return shipping is the customer’s responsibility unless the item was defective or sent incorrectly.' },
  ],
};

export const PRIVACY_POLICY: StorePolicy = {
  path: '/privacy-policy',
  title: 'Privacy Policy',
  updated: '2026',
  blocks: [
    { kind: 'p', text: 'This Privacy Policy describes how Only the Finest collects, uses, and discloses personal information when you visit, use our services, or make a purchase from shoponlythefinest.com, or otherwise communicate with us.' },
    { kind: 'p', text: 'By using the services, you agree to the collection, use, and disclosure described here.' },
    { kind: 'h', text: 'Changes' },
    { kind: 'p', text: 'We may update this policy and will post the revised version with a new “Last updated” date.' },
    { kind: 'h', text: 'Information we collect from you' },
    { kind: 'li', text: 'Contact details, including name, address, phone number, and email.' },
    { kind: 'li', text: 'Order information, including billing and shipping addresses and payment confirmation.' },
    { kind: 'li', text: 'Account information for a website account.' },
    { kind: 'li', text: 'Shopping information, including items you view, add to the cart, or save.' },
    { kind: 'li', text: 'Customer support messages.' },
    { kind: 'h', text: 'Cookies and third parties' },
    { kind: 'p', text: 'The website may collect usage data with cookies, pixels, and similar technologies, including device, browser, and IP address. Shopify and payment processors may also provide information. That information is treated under this policy. Shopify’s cookie notice is at https://www.shopify.com/legal/cookies.' },
    { kind: 'h', text: 'How we use information' },
    { kind: 'li', text: 'To process payments, fulfill orders, send notifications, manage an account, arrange shipping, and handle returns.' },
    { kind: 'li', text: 'To send marketing you can opt out of, and to show advertisements.' },
    { kind: 'li', text: 'To detect fraud and to provide customer support.' },
    { kind: 'h', text: 'When we disclose information' },
    { kind: 'p', text: 'We may disclose information to vendors who perform services for us, to Shopify and marketing partners, when you ask us to, in a business transfer, or when the law requires it.' },
    { kind: 'h', text: 'Your choices' },
    { kind: 'p', text: 'Depending on where you live, you may have the right to access, correct, or delete personal information.' },
    { kind: 'p', text: 'On the website, a signed-in member can delete the member profile from profile settings. That removal does not cancel a paid Stripe membership. Email support to cancel a paid membership.' },
    { kind: 'p', text: `In this app, shoppers are guests. Request account deletion from Profile, then Settings. It emails ${SUPPORT}. This app does not delete the website account itself.` },
    { kind: 'h', text: 'Children and contact' },
    { kind: 'p', text: `The services are not intended for children, and we do not knowingly collect personal information about children. Privacy questions go to ${SUPPORT}. The store is hosted with Shopify. Shopify’s privacy policy is at https://www.shopify.com/legal/privacy.` },
  ],
};

export const TERMS_POLICY: StorePolicy = {
  path: '/terms-of-service',
  title: 'Terms of Service',
  updated: '2026',
  blocks: [
    { kind: 'p', text: 'This store is operated by Only the Finest. By visiting the site or purchasing from us, you agree to these terms. The store is hosted on Shopify, which provides the e-commerce platform.' },
    { kind: 'h', text: 'Online store terms' },
    { kind: 'p', text: 'You represent that you are at least the age of majority where you live. You may not use the products or the service for an illegal or unauthorized purpose. A breach can end your access to the service.' },
    { kind: 'h', text: 'General conditions' },
    { kind: 'p', text: 'We may refuse service to anyone. You may not reproduce, copy, sell, or exploit any portion of the service without written permission.' },
    { kind: 'h', text: 'Information, prices, and products' },
    { kind: 'p', text: 'Information on the site may not be complete or current. Prices can change without notice, and we may modify or discontinue the service. Some products are online only, limited in quantity, and subject to the return policy. Colors on a screen may not match the garment. We may limit quantities or discontinue a product.' },
    { kind: 'h', text: 'Billing and orders' },
    { kind: 'p', text: 'We may refuse or cancel an order. You agree to provide current and accurate purchase and account information.' },
    { kind: 'h', text: 'Tools, third parties, and submissions' },
    { kind: 'p', text: 'Optional third-party tools are used at your own risk. We are not responsible for third-party materials or sites. If you send creative ideas or other submissions, we may use the comments you forward to us.' },
    { kind: 'h', text: 'Personal information, errors, and liability' },
    { kind: 'p', text: 'Personal information is governed by the Privacy Policy. We may correct errors, change information, or cancel orders if information is inaccurate. We do not guarantee that the service will be uninterrupted or error-free. Only the Finest is not liable for indirect, incidental, punitive, special, or consequential damages.' },
    { kind: 'h', text: 'Law, changes, and contact' },
    { kind: 'p', text: `These terms are governed by applicable law. We may update them by posting the new version. Questions go to ${SUPPORT}.` },
  ],
};

export const STORE_POLICIES: StorePolicy[] = [
  SHIPPING_POLICY,
  RETURN_POLICY,
  REFUND_POLICY,
  PRIVACY_POLICY,
  TERMS_POLICY,
];
