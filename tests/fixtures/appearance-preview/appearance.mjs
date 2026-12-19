// Only the two known visual values are read. Never spread a saved app record into appearance.
export function appearanceFrom(value) {
  const input = value && typeof value === 'object' ? value : {};
  return {
    theme: input.theme === 'light' || input.theme === 'dark' ? input.theme : 'system',
    density: input.density === 'compact' ? 'compact' : 'standard',
  };
}
