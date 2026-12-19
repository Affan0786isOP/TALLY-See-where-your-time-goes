# Backup reminder eligibility · candidate only

Both thresholds are required: ten newly accepted sessions and at least 30 elapsed days since a verified JSON backup started, or first use if a backup is positively absent. Interpret 30 elapsed days as 30 × 24 hours (2,592,000,000 ms), not local midnight crossings. Respect snooze until its exact end; recheck both thresholds at expiry. Unknown or ambiguous evidence, disabled settings, malformed values and a clock before the baseline suppress the suggestion. CSV does not count as a JSON backup or alter the baseline.

The pure helper receives already verified inputs. It does not derive counts from stored rows, write state, choose snooze choices, open an inline card, display a timestamp, request permissions or schedule anything. Sixteen focused tests and the combined 772-test local check passed. No app integration or complete DP-20 browser coverage.
