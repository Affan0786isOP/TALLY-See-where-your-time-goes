# Dashboard and History CSV follow-up

Share the local download action and serializer. Dashboard uses all confirmed saved rows in the existing stable order, independent of History filters. Both views withhold export when an initial read failed or current storage is partial, conflicting, not readable or not writable. This is intentionally conservative: visible fragments do not imply a trustworthy export. Preserve rescue/retry and sample controls; keep reset separate. No routing or backup-status writes.

Evidence: 163 focused unit/component, 64/64 Chromium 158 desktop/mobile focused browser cases, production build, bundle budgets, and both-theme Axe checks passed. Verified real bytes, filters, older dates, filename/BOM/CRLF, Unicode/formula-like values, no upload, no export storage writes, no export on nonempty conflicting/partial state, and recovery/reset keyboard behavior. NOT RUN: native spreadsheet imports, non-Chromium end-to-end and physical devices.
