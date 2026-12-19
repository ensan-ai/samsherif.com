# Private release rehearsal · 19 December 2026

## Scope

The integration branch is a stack of task checkpoints. Main and the live environment remain unchanged. Use README for a fresh local install. Tests exercise local D1 and R2, a real signed session issued by a test-only identity provider and a simulated calendar and inbox. Local preview must not be treated as production approval.

## Operations

- An authenticated owner can open Studio → Operations and SEO for the current catalog version, public item count, queued jobs, failed uploads, deliveries needing reconciliation, active owner count, recent audit actions and translation/image gaps. The UI does not expose member or campaign recipient details in the health feed.
- The Worker attaches a request ID, redacts failure logs and logs responses taking more than 2.5 seconds. Set up an authorized private Cron Trigger to exercise the scheduled handler. The catalog worker checks projections with 20-row leases, retries after one, five and thirty minutes and sends unresolved checks to review. No production triggers have been installed. No mail jobs run through this handler.
- Before enabling a service, record the actual account, scope, quota and alert destination privately. At 70 percent notify the owner. At 90 percent pause new campaigns and reduce feed frequency. Preserve opt-out and authentication capacity. These thresholds are operational instructions pending provider telemetry.
- Verify the primary Google provider subject, an independent recovery method and the single active grant. On compromise disable AUTH_ENABLED, preserve audit records, revoke sessions and grants under authorization, rotate secrets and restore one owner after an independent identity check. Test with a separate member session. An email address never establishes ownership.

## Restore

Run `npm run rehearse`. Each run makes a new ignored .wrangler/rehearsal-* folder, seeds isolated databases, stages a real local bucket image, publishes it, closes the bindings and copies the resulting files. The script hashes every file before and after copying. It then hides one item on the original simulation, restores the untouched backup to another path, opens new bindings and compares released rows, media bytes, version, foreign keys, Arabic sitemap and zero deliveries. No credentials, running production processes, external inboxes or real data are required. A local filesystem copy is valid only for the stopped local fixture.

For authorized hosting, back up the application revision, migration ledger, D1 export and immutable R2 key/hash inventory together. Encrypt the snapshot away from Git. Retain seven daily copies under approved storage quotas and run monthly private restore checks. Before recovery pause public writes, cron, imports and all sending. Restore to separate bindings and compare checksums, published counts, consent state and foreign keys before switching. If a migration fails, keep the old app and bindings paired read-only. Reconcile subsequent changes, withdrawals, suppression and ambiguous receipts before reopening any writes or sends. No live backup scheduler is enabled.

## Launch blocks

Local resolver checks on 19 December found Cloudflare delegation but no address answers for the apex or www, no MX or SPF on the apex and no DMARC answer. HTTP and HTTPS could not resolve. Registry RDAP returned an expiration date of 18 December 2027. Verify renewal ownership and settings at the registrar. Do not change records without authorization. Prove redirect direction, valid certificate and hostnames, mailbox delivery and reply authentication after provisioning.

Before public release verify private OAuth callbacks and recovery, actual calendar capacity, booking questions, cancellation and rescheduling, provider constraints, sender reputation and verified webhook samples. Obtain source and social approvals. Review all portfolio copy, commercial disclosures, privacy, asset licensing, accessibility on real devices and quota evidence. Automatic meeting presence is disabled. There is no checkout. Provider setup and live pilots remain separate from this rehearsal.
