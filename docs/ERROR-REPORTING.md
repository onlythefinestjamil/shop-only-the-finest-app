# Error reporting

The app reports crashes without a vendor SDK and without a key in the repo.

## What runs today

`components/AppErrorBoundary.tsx` catches render errors, shows “Something went wrong”, and keeps the cart on the device. Retry clears the boundary state.

`installCrashHandler` in the root layout forwards uncaught JavaScript errors when React Native’s `ErrorUtils` exists. In tests and on web that object may be missing, and the installer does nothing.

Both paths call `reportCrash` in `lib/crashReporting.ts`.

## The adapter

`setCrashAdapter` installs a `captureException(error, { source })` function. The default adapter is a no-op. A Sentry adapter would look like this and is not included:

```ts
setCrashAdapter({
  captureException(error, context) {
    // Sentry.captureException(error, { tags: { source: context.source } })
  },
});
```

Do not commit a Sentry DSN. If an adapter sends the error message, it must run that message through `redactSensitive` first so `access_token` and `Bearer` values are removed.

## Optional https collector

`EXPO_PUBLIC_CRASH_REPORTING_DSN` is unset. When it is an `https://` URL, `reportCrash` POSTs `{ message, source }` and nothing else. Any other value is ignored. The message is redacted. The access token is not attached.
