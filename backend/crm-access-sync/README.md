# Alsama CRM Access sync

This private, scheduled Worker reconciles one dedicated Cloudflare Access rule group with the active CRM users in D1. The CRM Worker remains responsible for authorization on every request and applies removals without waiting for a scheduled run. Cloudflare Access still requires email OTP and the existing app-level MFA. The App Launcher policy is used for MFA enrollment. Keep the owner explicitly allowed in both Access policies so the directory is not a dependency for owner sign-in.

- Deploy this Worker separately as `alsama-crm-access-sync`, with both `workers.dev` and previews disabled, no public routes, and Cron `* * * * *`.
- Bind the same production D1 database as the CRM under `DB`. Provide `CF_ACCOUNT_ID`, `CF_ACCESS_GROUP_ID`, and `OWNER_EMAIL` via Worker configuration.
- Store `CF_ACCESS_GROUP_TOKEN` as a Worker secret, scoped to the Cloudflare account and **Access: Groups Write** only. Do not share it with the CRM Worker. Never commit the token.
- The dedicated rule group is named `Alsama CRM - directorio sincronizado`; do not reuse it for other apps or edit its rules by hand.
- Verify that the scheduled Worker has updated the group before attaching it to the CRM and its MFA enrollment policy. Keep the current matching policy settings, including the launcher's enrollment exemption and the CRM app's required MFA.
- For rollback, disable the scheduled trigger and restore the two policies from verified snapshots. Keep the owner in both. Verify both policies and the app's MFA settings. Revoke the isolated Worker token before decommissioning.

The schedule handles adds, email edits and removals. Access changes are not instantaneous; after adding or changing a user, allow time for the next run and then request a fresh code using that email.
