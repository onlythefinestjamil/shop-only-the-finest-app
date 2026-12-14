# App Review notes

This build uses the same Base44 account as shoponlythefinest.com. There is no demo password in git.

## What the reviewer can do

1. Open Shop. The first launch shows a short welcome, then the catalog.
2. Open a product, pick options, and add it to the cart.
3. Checkout opens Shopify inside the app for physical goods. Membership is the same Stripe subscription as shoponlythefinest.com. On the US storefront the app links out to Stripe Checkout or to the website membership page. It does not charge a separate in-app subscription.
4. Profile is Settings. Request account deletion is on that screen. The same request is under Privacy and terms.

## Sign-in

Profile → Sign In opens the website's Base44 hosted login (`/login?from_url=` an https `/auth` URL with a one-time state). Google, Apple, and Facebook buttons stay off because `SOCIAL_SIGN_IN` is `off` and the website source does not list those providers. A custom-scheme return is not used for this login: Base44 rejects it. The token is accepted only from the auth session result, not from a deep link.

## Payments

Physical products use the Shopify checkout WebView. That is the existing store checkout for physical goods, not an in-app purchase.

Membership is a digital subscription shared with shoponlythefinest.com. The US storefront shows an external link to Stripe Checkout (or to the website membership page, which starts that same Checkout). Guideline 3.1.1(a) does not require an External Purchase Link entitlement for buttons and links on the United States storefront. The link is hidden when the storefront country is missing or is not US. No separate auto-renewable subscription is offered in this build, because a store subscription would not be the same Stripe membership. Jamil has not enrolled the Play external-content-links program from this repo. Juke The Movement merch is not in this app.

## External membership link

- Where: Membership.
- US storefront: "Continue to Stripe" leaves the app for Stripe Checkout, or opens https://shoponlythefinest.com/membership when the app has no website session.
- Other storefronts: the buttons stay disabled and the screen says checkout is limited to the US storefront.
- The app does not unlock a tier from the return URL alone. Status comes from the website account.

## Account deletion

Signed in: Profile → Settings → Request account deletion. That calls entities.User.delete and clears the session only after the server accepts it. Do not tighten User delete access on the live Base44 app. Signed out: Profile and Privacy and terms email support@shoponlythefinest.com. The app does not call confirmMembershipReceipt.
