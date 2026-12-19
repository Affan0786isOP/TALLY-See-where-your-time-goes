### DP-16 · LibreOffice Calc subset

On 19 December 2026, native headless Calc import was verified on **LibreOfficeDev 26.8.0.0.alpha0** (build `2c87e51eeaa2b413ff4ae097b2705eea1995d8e5`) on Linux, in isolated local profiles. This is one development build, not a claim about all LibreOffice versions or GUI defaults. The fictional seven-row CSV came from the exact sprint serializer `src/domain/sessionCsv.ts`, Git blob `6a855f21393e9a11f80bb58e1149594f5b6ac52d`; the CSV SHA-256 was `b37d3e9ec7bae2a6c395292c015b86e811f9565055e2c96d2e08cdd82c122d1f`. No real records, uploads, accounts, or network-capable formulas were used.

Calc's `Text - txt - csv (StarCalc)` filter produced the imported document. Cell types, full text, date values, and formula attributes were asserted from Calc's native flat ODF output. The filter settings below are explicit, not inferred defaults; see [LibreOffice's CSV filter options](https://help.libreoffice.org/latest/en-US/text/shared/guide/csv_params.html).

| Case | Filter options | Result |
| --- | --- | --- |
| English US, comma, automatic cell types | `44,34,76,1,,1033,false,true,true,false,false,0,true` | Five columns. `0012` became the number 12; `3/4` became the date 2026-03-04. |
| English US, comma, quoted fields as text | `44,34,76,1,,1033,true,true,true,false,false,0,true` | Five columns; quoted `0012` and `3/4` stayed exact strings. |
| German, comma, automatic cell types | `44,34,76,1,,1031,false,true,true,false,false,0,true` | Five columns; `0012` became 12 and `3/4` stayed text in this locale. |
| German, semicolon only (intentional mismatch) | `59,34,76,1,,1031,false,true,true,false,false,0,true` | The comma-separated header occupied one cell. Select comma when importing this CSV. |

In every comma case, the four arithmetic-like values and the synthetic leading tab and CR cases were inert string cells even with formula recognition enabled; apostrophes were present in the imported cell text. Unicode, a quoted comma, an embedded double quote, and both line breaks survived; Calc normalized CR/CRLF in cell text to LF. Minutes and confidence were numeric, and the source date retained its calendar value. Untested: GUI display/reimport behavior; Excel, Google Sheets, Numbers; other LibreOffice builds and import presets. **DP-16 remains partial, not passed in full.**
