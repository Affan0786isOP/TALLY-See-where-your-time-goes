# Focus workspace fixture

Controls and layout are isolated from routing, storage, permissions, and app actions. Use the approved mobile stack and desktop columns, native mode radios, a ring for timed modes, and digits for Stopwatch. The caller supplies allowed actions and announcements.

Evidence: 8 focused component tests, lint, and copied-baseline typecheck passed. Seven Chromium 158 fixtures at 320×640 and 1280×720 covered both themes, reduced motion, enlarged text, focus, long subject text, 100-hour digits, and 44 px controls without horizontal overflow or Axe findings. The actual app shell, dock, shared timer persistence and device permissions were not tested as part of this component.
