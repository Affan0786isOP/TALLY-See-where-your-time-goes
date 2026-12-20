import { useFocusCandidate } from './useFocusCandidate';
import { FocusSurface } from './FocusSurface';

export default function FocusCandidate() {
  const controller = useFocusCandidate();
  if (controller.status !== 'ready') return <>
    <h1 tabIndex={-1}>Focus</h1>
    <p role="status">{controller.status === 'loading' ? 'Checking this browser for a saved timer…'
      : 'Focus storage could not be verified. No timer changes are available.'}</p>
    {controller.message && <p>{controller.message}</p>}
    {controller.status === 'failed' && <button type="button" className="primary-button" onClick={controller.refresh}>Retry storage check</button>}
  </>;

  return <FocusSurface controller={controller} />;
}
