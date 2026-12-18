import { createLocalStorage } from '../storage/local';
import type { ShellStorage } from './state';

// Sol's storage already owns recovery, backup and read-only rules (ST-01..15); the shell only needs load and saveTheme.
export const shellStorage: ShellStorage = createLocalStorage();
