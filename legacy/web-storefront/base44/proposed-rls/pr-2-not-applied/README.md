# PR #2 entity access — NOT APPLIED

These files are copies of the entity rules from draft PR #2 (`security/playbook-baseline-fixes`). They are not the live Base44 schemas. Nothing in this folder is deployed.

`base44/entities/` was not replaced. A merge of `fix/launch-2027` can still sync function code to the live OTF Elite app. Do not merge until these rules, if wanted, are applied by Jamil on OTF staging (`6ad98b5d7915f695d4ce64fe`) and the webhook functions are tested there.

`WebhookReceipt.jsonc` is not in `base44/entities/` on purpose. The proposed schema is `WebhookReceipt.NOT_APPLIED.jsonc` in this folder. Shopify and Stripe webhook handlers write a receipt and fail closed until Jamil applies that entity on OTF staging, then on live. Do not copy it into `base44/entities/` from an agent.
