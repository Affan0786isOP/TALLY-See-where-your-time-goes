# Focus review reconciliation

Pure reconciliation, not an app save: exact previously committed IDs and fields can be acknowledged; partial or changed matches, unknown generations, and cap conflicts must preserve the review. With zero matches the proposal stays behind explicit confirmation. Do not replay automatically or treat a UUID match alone as proof of success. A real app commit needs a separately verified cross-store protocol and manual study write safety.

Evidence: 14 focused reconciliation tests. The combined sprint source through this commit completed 586 unit/component tests. No routes, study records, timers or settings changed in the app.
