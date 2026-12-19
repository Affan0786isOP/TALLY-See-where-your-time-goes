import { createLocalStorage } from '../storage/local';
import type { ShellStorage } from './state';

const store = createLocalStorage();
export const shellStorage: ShellStorage = {
  load: store.load,
  verifyCsvSnapshot: store.verifyCsvSnapshot,
  observePrimaryChange: store.observePrimaryChange,
  verifyComparisonSnapshot: store.verifyComparisonSnapshot,
  observeComparisonChange: store.observeComparisonChange,
  resetConfirmed: store.resetConfirmed,
  retryBackupRemoval: store.retryBackupRemoval,
  savePublicTheme: store.savePublicTheme,
  saveTheme: store.saveTheme,
  saveSessions: (sessions) => store.save({ ...store.load(), sessions }),
  saveExams: store.saveExams,
  saveGoal: (goalMinutes) => store.save({ ...store.load(), goalMinutes }),
};
