import { isProgressOptions, type ProgressOptions } from '../domain/engagement';
import { isPreferencesData, type PreferencesData } from '../domain/preferences';
import { isStudyPlan, type StudyPlan } from '../domain/studyPlan';

export type Workspace = {
  plan?: StudyPlan;
  progress?: ProgressOptions;
  preferences?: PreferencesData;
};

export type WorkspaceCommand =
  | { kind: 'study-plan'; value: StudyPlan }
  | { kind: 'progress-options'; value: ProgressOptions }
  | { kind: 'preferences'; value: PreferencesData };

export function isWorkspace(value: unknown): value is Workspace {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Reflect.ownKeys(value);
  return keys.length > 0 && keys.every(key => {
    switch (key) {
      case 'plan': return 'plan' in value && isStudyPlan(value.plan);
      case 'progress': return 'progress' in value && isProgressOptions(value.progress);
      case 'preferences': return 'preferences' in value && isPreferencesData(value.preferences);
      default: return false;
    }
  });
}

export function changeWorkspace(previous: Workspace | undefined, command: WorkspaceCommand): Workspace | null {
  const key = command.kind === 'study-plan' ? 'plan'
    : command.kind === 'progress-options' ? 'progress' : 'preferences';
  const result = { ...previous, [key]: command.value };
  return isWorkspace(result) ? result : null;
}
