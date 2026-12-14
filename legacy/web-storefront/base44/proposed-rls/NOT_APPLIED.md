# Proposed row-level security — NOT APPLIED

This file is a proposal only. It has not been applied to the Base44 app.
Do not treat these rules as live. Applying them needs Jamil's approval and a Base44 schema update.
The entity files in `base44/entities/` are unchanged.

Today only `MemberSubscriber` defines `rls`. The records below have no rules in source. If Base44's default allows authenticated or public reads, affiliate payout data, abandoned-cart emails, waitlist emails, and applications are exposed. Confirm that default before relying on the client `AdminGate`.

## Affiliate, AffiliateClick, AffiliateOrder

- Read: admin, or the signed-in user whose email matches `data.email`.
- Create: signed-in user may create their own application (`data.email == user.email`, status forced to `pending` by a function, not by the client).
- Update: admin only. Affiliates must not edit commission, status, or ref codes.
- Delete: admin only.

## AbandonedCheckout

- Read: admin, or the signed-in user whose email matches `data.email`.
- Create and update: no direct client access. Only `captureCheckoutSession`, which already requires the signed-in email.
- Delete: admin, or the matching signed-in user.

## WaitlistSignup and Subscriber

- Read: admin, or `data.email == user.email`.
- Create: signed-in user for their own email, or a server function.
- Update and delete: admin, or the matching signed-in user for their own row.

## AmbassadorApplication and CollabDesignerApplication

- Read: admin, or the applicant (`data.email == user.email`).
- Create: signed-in applicant for their own email. Status stays `pending`.
- Update and delete: admin only.

## Visit

- Read and delete: admin only.
- Create: server function `recordVisit` only.
- Update: nobody.

## User

- Read: admin, or `id == user.id`.
- Update and delete: the account-deletion function for the signed-in user, and admin. Clients do not delete this row directly.
