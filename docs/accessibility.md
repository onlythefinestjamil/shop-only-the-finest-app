# Accessibility

Draft for VoiceOver and TalkBack. Not a device pass. Jamil still needs to run VoiceOver on a phone.

## Order

Focus follows the visual order. Shop goes header, search, collection chips, sort, hero, then the product grid. Tabs expose `accessibilityState.selected`. Product options expose selected and disabled. The cart quantity buttons name the product.

## Hit targets

Visual controls smaller than 44pt add `hitSlop` from `hitSlopFor` in `lib/a11y.ts` so the touch target is at least 44pt. Quantity buttons are 28pt with that slop. The search clear control uses the same helper. Tab labels can shrink with `adjustsFontSizeToFit` instead of overflowing.

## Reduce motion

The root layout reads `AccessibilityInfo.isReduceMotionEnabled`. When it is on, stack transitions use `animation: 'none'`, buttons and product cards do not scale on press, and add-to-cart skips the haptic.

## Contrast and type

Body and status colors are checked in `tests/contrast.test.ts` at 4.5:1 on both the ink and paper backgrounds. Large titles keep a max font scale so they do not cover the header. Product card titles wrap to two lines. Account email wraps to two lines.

## Still to verify on a device

- FlashList grid focus order
- Pinch zoom on the lookbook viewer
- Checkout WebView
