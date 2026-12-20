import { formatDateLong, toDateKey } from '../../domain/calendar';
import { estimateFocusCycle, validFocusConfig, type FocusConfig } from '../../domain/focusTimer';
import { formatTime } from '../../domain/preferencesFormat';
import { formatDuration } from '../../domain/week';

const MINUTE = 60_000;

function estimate(config: FocusConfig, nowMs: number) {
  if (config.mode === 'countdown') {
    return { focusMinutes: config.minutes, breakMinutes: 0, finishEpochMs: nowMs + config.minutes * MINUTE };
  }
  if (config.mode === 'pomodoro') return estimateFocusCycle(config.timing, nowMs);
  return null;
}

/** Setup-time preview; assumes immediate transitions and no pauses. Stopwatch is open-ended. */
export function FocusEstimate({ config, nowMs, timeFormat = '12h' }: { config: FocusConfig; nowMs: number; timeFormat?: '12h' | '24h' }) {
  if (!validFocusConfig(config) || !Number.isSafeInteger(nowMs) || nowMs < 0) return null;
  const cycle = estimate(config, nowMs);
  if (!cycle) return null;

  const finish = new Date(cycle.finishEpochMs);
  if (!Number.isFinite(finish.getTime())) return null;
  const finishDate = toDateKey(finish);
  const crossesMidnight = finishDate !== toDateKey(new Date(nowMs));

  return (
    <div className="focus-estimate" role="group" aria-label="Estimated session">
      <dl>
        <div>
          <dt>Planned focus</dt>
          <dd>{formatDuration(cycle.focusMinutes)}</dd>
        </div>
        {config.mode === 'pomodoro' && (
          <div>
            <dt>Total breaks</dt>
            <dd>{formatDuration(cycle.breakMinutes)}</dd>
          </div>
        )}
        <div>
          <dt>Estimated finish</dt>
          <dd>
            <time dateTime={finish.toISOString()}>
              {formatTime(finish, timeFormat)}
              {crossesMidnight && `, ${formatDateLong(finishDate)}`}
            </time>
          </dd>
        </div>
      </dl>
    </div>
  );
}
