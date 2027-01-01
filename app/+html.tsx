import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

/** Expo web document. The live shoponlythefinest.com site is still the other repo. */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Only The Finest | Premium Streetwear</title>
        <meta name="description" content="Premium streetwear from Only The Finest. Shop the catalog, collections, and membership." />
        <meta name="theme-color" content="#0a0a0a" />
        <meta name="twitter:site" content="@shoponlythefinest" />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
