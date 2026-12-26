export let loadedAbout: typeof import('./About').About | undefined;

export const loadAbout = () => import('./About').then(module => (loadedAbout = module.About));
