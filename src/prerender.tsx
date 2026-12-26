import { renderToStaticMarkup } from 'react-dom/server';
import { aboutHref, type PublicRoute } from './app/route';
import { Home } from './features/home/Home';
import { loadAbout } from './features/home/loadAbout';

// Runs in Node at build time (scripts/prerender.mjs). The browser replaces this markup when the app mounts.
export async function render(route: PublicRoute): Promise<string> {
  await loadAbout();
  Object.assign(globalThis, {
    location: { pathname: route === 'about' ? aboutHref : import.meta.env.BASE_URL },
    document: {},
    innerHeight: 720,
    getComputedStyle: () => ({ fontSize: '16px' }),
  });
  return renderToStaticMarkup(<Home route={route} storage={{ readProfileTheme: () => 'light' } as never} />);
}
