import { createLocalStorage } from '../storage/local';
import type { ShellStorage } from './state';

// Sol's storage already owns recovery, backup and read-only rules (ST-01..15); the shell adds only the session and goal writes.
const store = createLocalStorage();
export const shellStorage: ShellStorage = {
  load: store.load,
  saveTheme: store.saveTheme,
  saveSessions: (sessions) => store.save({ ...store.load(), sessions }),
  saveGoal: (goalMinutes) => store.save({ ...store.load(), goalMinutes }),
};
