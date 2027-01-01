# Accessibility

Draft for VoiceOver and TalkBack. Not a device pass. Jamil still needs to run VoiceOver on a phone.

## Screen reader order

VoiceOver and TalkBack follow the visual order. Nothing uses a custom `accessibilityOrder`. The checkout sheet sets `accessibilityViewIsModal`, so focus stays in the sheet until it closes.

| Screen | Order |
|---|---|
| Welcome | Eyebrow, title, body, drop-alert note, Enter the shop |
| Shop | Title, search, clear search when shown, collection chips, sort, hero cards, product grid, discover tiles, Instagram, cart button |
| Product | Back, collection title, favorite, share, cart, images, title, options, add to cart, buy now, related, recently viewed. A product card is one button. Quick View is not a separate stop. |
| Cart | Title, offline or Juke notice, lines (image, title, decrease, quantity, increase, remove), subtotal, shipping note, discount, checkout, clear |
| Sign-in return | Title, explanation, Go to Profile. The callback URL is not on this screen. |
| Checkout sheet | Close, title, then the web content |
| Lookbook | Title, photos, then Design Studio, About, FAQ, Contact |
| Favorites | Back, title, saved note, empty state or product grid |
| Ambassador | Title, perks, FAQ, Apply on the website, Inner Circle, Membership, Affiliate |
| Profile | Sign-in or account settings, theme, privacy, Instagram, sign out, delete |
| Orders | Back, title, explanation, then order rows when the Customer Account ids are real |
| Tabs | Shop, Lookbook, Cart, Ambassador, Profile, with selected state |

## Reduce motion

The root layout reads `AccessibilityInfo.isReduceMotionEnabled` and listens for changes. When it is on:

- Stack transitions and tab changes use `animation: 'none'` instead of fade.
- Buttons and product cards do not scale on press. Opacity still changes.
- Add to cart does not play a haptic.
- Pinch zoom on a lookbook photo stays available. It is a gesture the shopper starts, not an automatic animation.

`setReducedMotion` is covered by `tests/qaFlows.test.ts`.

## Hit targets

Visual controls smaller than 44pt add `hitSlop` from `hitSlopFor` in `lib/a11y.ts` so the touch target is at least 44pt. Quantity buttons are 28pt with that slop. The search clear control uses the same helper. Tab labels can shrink with `adjustsFontSizeToFit` instead of overflowing.

## Contrast and type

Body and status colors are checked in `tests/contrast.test.ts` at 4.5:1 on both the ink and paper backgrounds. Large titles keep a max font scale so they do not cover the header. Product card titles wrap to two lines. Account email wraps to two lines.

## Still to verify on a device

- FlashList grid focus order
- Pinch zoom on the lookbook viewer
- Checkout WebView
