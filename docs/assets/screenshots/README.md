# TALLY screenshot gallery

## v1.5.3 keyboard and mobile candidate

Local Chromium, 21 December 2026, fictional records. The smaller heights simulate landscape and an open keyboard. The operating system keyboard itself is outside the capture.

- [First Tab on Home, 1280 × 720](v1.5.3/skip-navigation.jpg)
- [Add session in dark mode, 320 × 640](v1.5.3/session-dark.jpg)
- [Landscape Dashboard, 667 × 320](v1.5.3/short-dashboard.jpg)
- [Focused question in the scrolled Lumi panel, 360 × 365](v1.5.3/lumi-compact.jpg)

## v1.5.2 Lumi avatar launcher candidate

Local Chromium captures with fictional sample data and system reduced motion enabled, at 1280 × 720 (light) and 320 × 640 (dark). The new face-framed Visi Visitor is visible in the bottom-right launcher. The existing panel is preserved and can scroll independently.

- [Desktop dashboard](v1.5.2/lumi-desktop-light.jpg) · [Dark phone dashboard](v1.5.2/lumi-mobile-dark.jpg) · [Desktop coach panel](v1.5.2/lumi-panel-desktop.jpg)

Additional captures with the page scrollbar visible and Lumi scrolled internally: [Desktop light](v1.5.2/scrollbars-desktop-light.jpg) · [Mobile dark](v1.5.2/scrollbars-mobile-dark.jpg). Both use fictional sample data; the panel retains independent scrolling without a visible thumb.

## v1.5.0 paper and red pencil captures

Local Chromium captures of the paper and red pencil theme, 20 December 2026, fictional sample data. Desktop 1280px (1280 × 900 viewport); phone 390px with height expanded to keep the fixed dock clear. Design record: [v1.5.0 paper and red pencil](../../planning/v1.5.0-paper-and-red-pencil.md).

- [Desktop dashboard](v1.5.0/dashboard-desktop.jpg) · [Phone dashboard](v1.5.0/dashboard-phone.jpg) · [Dark dashboard](v1.5.0/dashboard-desktop-dark.jpg) · [First visit](v1.5.0/empty-desktop.jpg)
- [Desktop Lumi](v1.5.0/lumi-desktop.jpg) · [Phone Lumi](v1.5.0/lumi-phone.jpg)
- [Home](v1.5.0/home-desktop.jpg) · [History](v1.5.0/history-desktop.jpg) · [Study tools, dark phone](v1.5.0/study-tools-dark-phone.jpg)

## v1.4.1 readiness captures (previous palette)

Fresh local Chromium captures of the integrated runtime at d354711, 20 December 2026, fictional sample data. Desktop 1280px; phone 390px with the dashboard viewport height expanded so the fixed dock does not obscure the page. Lumi local topic mode was verified at both widths.

- [Desktop dashboard](v1.4.1/dashboard-desktop.jpg) · [Phone dashboard](v1.4.1/dashboard-phone.jpg)
- [Desktop Lumi](v1.4.1/lumi-desktop.jpg) · [Phone Lumi](v1.4.1/lumi-phone.jpg)


For the [six competition checks](../../submission/README.md#six-required-features), use the original profile. To see the [Science reminder before and after logging a session](sprint-science/README.md), compare the two phone captures from the same fictional week.

## Historical v1.4.0 roadmap captures (before final integration)

The first four rows show a **separate local profile**. To reproduce them with fictional data, start in a fresh browser profile.

1. Choose **Open TALLY** on Home, then **Try sample data** on an empty Dashboard.
2. Under **Your data**, choose **Local profiles → Review local copy → Create separate copy → Use separate profile**. Check that the button now reads **Local profiles · Separate copy**.
3. On Dashboard, expand **View study time by day**. Visit **History** for CSV export, **Focus** for the timer and **Study tools → Study reports** for the reports.

To switch back, choose **Local profiles → Return to original profile** on Dashboard. The last two rows show a separate recovery test with one valid fictional session and one invalid zero-minute entry. Loading sample data alone will not trigger that warning.

**Navigation changed after capture.** These study screens omit **About**. The current build includes **About** after the study links on every page, following the v1.3.1 navigation fix.

| Page | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Dashboard with daily activity expanded | [1280px light](roadmap/profile-dashboard-light-desktop.png) | [1280px dark](roadmap/profile-dashboard-dark-desktop.png) | [320px light](roadmap/profile-dashboard-light-phone.png) | [320px dark](roadmap/profile-dashboard-dark-phone.png) |
| History with CSV export | [1280px light](roadmap/profile-history-csv-light-desktop.png) | [1280px dark](roadmap/profile-history-csv-dark-desktop.png) | [320px light](roadmap/profile-history-csv-light-phone.png) | [320px dark](roadmap/profile-history-csv-dark-phone.png) |
| Focus before starting a session | [1280px light](roadmap/profile-focus-light-desktop.png) | [1280px dark](roadmap/profile-focus-dark-desktop.png) | [320px light](roadmap/profile-focus-light-phone.png) | [320px dark](roadmap/profile-focus-dark-phone.png) |
| Study tools with Study reports expanded | [1280px light](roadmap/profile-study-tools-reports-light-desktop.png) | [1280px dark](roadmap/profile-study-tools-reports-dark-desktop.png) | [320px light](roadmap/profile-study-tools-reports-light-phone.png) | [320px dark](roadmap/profile-study-tools-reports-dark-phone.png) |
| Legacy Dashboard with recovery warning | [1280px light](roadmap/legacy-dashboard-rescue-light-desktop.png) | [1280px dark](roadmap/legacy-dashboard-rescue-dark-desktop.png) | [320px light](roadmap/legacy-dashboard-rescue-light-phone.png) | [320px dark](roadmap/legacy-dashboard-rescue-dark-phone.png) |
| Legacy History with CSV export unavailable | [1280px light](roadmap/legacy-history-rescue-light-desktop.png) | [1280px dark](roadmap/legacy-history-rescue-dark-desktop.png) | [320px light](roadmap/legacy-history-rescue-light-phone.png) | [320px dark](roadmap/legacy-history-rescue-dark-phone.png) |

The [gallery test](../../../tests/qa/gallery.spec.ts) captured these 24 full-page images in local Chromium with reduced motion on build `799405ceff15e98497185405d947f0698ba757d7`. The clock was fixed at noon on 19 December 2026 (UTC+05:30). The desktop viewport started at 1280 × 720 CSS pixels. The phone viewport started at 320 × 700 and expanded to document height to keep the fixed dock clear of the records.

## Science before and after

The [judge walkthrough](../../submission/README.md#mobile-evidence-the-same-fictional-profile-before-and-after) shows how logging 30 minutes of Science changes weekly progress from 30% to 35% and clears the revision reminder. The earlier confidence rating stays visible.

## Archived v1.2.0 and v1.2.1 gallery

About shows v1.2.1. The other four pages show v1.2.0. These local Chromium captures use reduced motion and fictional data. The phone captures expand vertically to keep the dock clear of the records.

| Page | Desktop light | Desktop dark | Phone light | Phone dark |
| --- | --- | --- | --- | --- |
| Home | [1280px light](v1.2.0/home-1280-light.png) | [1280px dark](v1.2.0/home-1280-dark.png) | [390px light](v1.2.0/home-390-light.png) | [390px dark](v1.2.0/home-390-dark.png) |
| About | [1280px light](v1.2.1/about-1280-light.png) | [1280px dark](v1.2.1/about-1280-dark.png) | [390px light](v1.2.1/about-390-light.png) | [390px dark](v1.2.1/about-390-dark.png) |
| Dashboard | [1280px light](v1.2.0/dashboard-1280-light.png) | [1280px dark](v1.2.0/dashboard-1280-dark.png) | [390px light](v1.2.0/dashboard-390-light.png) | [390px dark](v1.2.0/dashboard-390-dark.png) |
| History | [1280px light](v1.2.0/history-1280-light.png) | [1280px dark](v1.2.0/history-1280-dark.png) | [390px light](v1.2.0/history-390-light.png) | [390px dark](v1.2.0/history-390-dark.png) |
| Study tools | [1280px light](v1.2.0/study-tools-1280-light.png) | [1280px dark](v1.2.0/study-tools-1280-dark.png) | [390px light](v1.2.0/study-tools-390-light.png) | [390px dark](v1.2.0/study-tools-390-dark.png) |

## Archived v1.1.0 gallery

> These images show v1.1.0. The [v1.1.2 changes](../../../CHANGELOG.md) include a floating navbar and a stationary icon at the end of the theme reveal. The gallery predates both changes.

Local redesign build 04e7d3a. These Chromium captures use fictional records dated 16 December 2026, reduced motion and double pixel density. Desktop views are 1280 CSS pixels wide and mobile views are 390. The viewport expands vertically for long pages so the fixed controls do not cover the content.

### First visit with an editable ten-hour goal

![First visit with an editable ten-hour goal · desktop · light](empty-desktop-light.png)

![First visit with an editable ten-hour goal · desktop · dark](empty-desktop-dark.png)

![First visit with an editable ten-hour goal · mobile · light](empty-mobile-light.png)

![First visit with an editable ten-hour goal · mobile · dark](empty-mobile-dark.png)

### Three hours studied, Science due and a daily breakdown

![Three hours studied, Science due and a daily breakdown · desktop · light](dashboard-desktop-light.png)

![Three hours studied, Science due and a daily breakdown · desktop · dark](dashboard-desktop-dark.png)

![Three hours studied, Science due and a daily breakdown · mobile · light](dashboard-mobile-light.png)

![Three hours studied, Science due and a daily breakdown · mobile · dark](dashboard-mobile-dark.png)

### Maths and Algebra draft with a 45-minute projection

![Maths and Algebra draft with a 45-minute projection · desktop · light](session-entry-desktop-light.png)

![Maths and Algebra draft with a 45-minute projection · desktop · dark](session-entry-desktop-dark.png)

![Maths and Algebra draft with a 45-minute projection · mobile · light](session-entry-mobile-light.png)

![Maths and Algebra draft with a 45-minute projection · mobile · dark](session-entry-mobile-dark.png)

### Four sessions grouped by study date, including 9 December

![Four sessions grouped by study date, including 9 December · desktop · light](history-desktop-light.png)

![Four sessions grouped by study date, including 9 December · desktop · dark](history-desktop-dark.png)

![Four sessions grouped by study date, including 9 December · mobile · light](history-mobile-light.png)

![Four sessions grouped by study date, including 9 December · mobile · dark](history-mobile-dark.png)

### One hour of Maths matching Algebra on 10–16 December

![One hour of Maths matching Algebra on 10–16 December · desktop · light](filtered-history-desktop-light.png)

![One hour of Maths matching Algebra on 10–16 December · desktop · dark](filtered-history-desktop-dark.png)

![One hour of Maths matching Algebra on 10–16 December · mobile · light](filtered-history-mobile-light.png)

![One hour of Maths matching Algebra on 10–16 December · mobile · dark](filtered-history-mobile-dark.png)

### Maths assessment in four days

![Maths assessment in four days · desktop · light](study-tools-desktop-light.png)

![Maths assessment in four days · desktop · dark](study-tools-desktop-dark.png)

![Maths assessment in four days · mobile · light](study-tools-mobile-light.png)

![Maths assessment in four days · mobile · dark](study-tools-mobile-dark.png)
