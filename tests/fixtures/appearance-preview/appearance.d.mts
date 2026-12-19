export interface Appearance {
  theme: 'system' | 'light' | 'dark';
  density: 'standard' | 'compact';
}
export function appearanceFrom(value: unknown): Appearance;
