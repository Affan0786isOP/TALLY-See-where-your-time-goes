# Read-only Focus store eligibility probe

Check the inventory first. Do not open an absent database; do not create or upgrade it during a read. Any record (including potentially settings or reset data), unknown layout, failed read, timeout or concurrent schema change cannot confer permission to start. A known empty result is a point-in-time observation only, not a reservation, a failed write or positive confirmation of safe operation in another tab.

Seven probe unit tests and 15 opt-in cases (five each Chromium, Firefox and WebKit) passed. Tests use fictional databases; they verify no creation on absence, no mutation of unsupported schema, and safe behavior if deletion/upgrade races inventory. No navigation or stored study records changed.
