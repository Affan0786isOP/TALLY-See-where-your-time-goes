import { version } from '../../../package.json';
import { aboutHref, hrefFor } from '../../app/route';
import { Logo } from '../../ui/Logo';
import { portfolio } from './example';

export function OpenTally() {
  return <a className="open-tally" href={hrefFor('dashboard')}>Open TALLY <span aria-hidden="true">&#8599;</span></a>;
}

export function Lock() {
  return (
    <svg aria-hidden="true" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="4" y="10" width="16" height="12" rx="3" />
      <path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v3" />
      <circle cx="12" cy="15" r="1" />
    </svg>
  );
}

export function Confidence({ value }: { value: number }) {
  return (
    <span className="confidence-score">
      <span aria-hidden="true">{[1, 2, 3, 4, 5].map(n => <i key={n} className={n <= value ? 'filled' : ''} />)}</span>
      {value}/5
    </span>
  );
}

export function PublicFooter() {
  return (
    <footer className="public-footer">
      <Logo />
      <div><a href={hrefFor('home')}>Home</a><a href={aboutHref}>About</a></div>
      <div><a href={portfolio}>Built by Affan <span aria-hidden="true">&#8599;</span></a>v{version}</div>
    </footer>
  );
}
