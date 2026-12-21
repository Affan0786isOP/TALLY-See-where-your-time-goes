import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { FAQ_CATEGORIES, type FaqCategory, getFaqItems, getWalkthroughSteps } from './helpContent';
import './help.css';

export type HelpProps = {
  separateProfile: boolean;
  embedded?: boolean;
};

export function Help({ separateProfile, embedded }: HelpProps) {
  const Heading = embedded ? 'h2' : 'h1';
  const baseId = useId();
  const steps = getWalkthroughSteps(separateProfile);
  const faqItems = getFaqItems(separateProfile);

  const [activeIndex, setActiveIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<readonly string[]>([]);
  const [category, setCategory] = useState<FaqCategory>('All');
  const [query, setQuery] = useState('');
  const [openFaqIds, setOpenFaqIds] = useState<readonly string[]>(() =>
    faqItems[0] ? [faqItems[0].id] : [],
  );
  const [announcement, setAnnouncement] = useState('');

  const stepButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const safeIndex = Math.min(activeIndex, steps.length - 1);
  const currentStep = steps[safeIndex]!;
  const completedSet = new Set(completedIds);
  const completedCount = steps.filter((step) => completedSet.has(step.id)).length;
  const progressPercent = Math.round((completedCount / steps.length) * 100);
  const isCurrentDone = completedSet.has(currentStep.id);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredFaq = faqItems.filter((item) => {
    if (category !== 'All' && item.category !== category) return false;
    if (!normalizedQuery) return true;
    return (
      item.question.toLowerCase().includes(normalizedQuery) ||
      item.answer.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery)
    );
  });

  const selectStep = (index: number, focusButton = false) => {
    const nextIndex = Math.max(0, Math.min(index, steps.length - 1));
    const target = steps[nextIndex];
    if (!target) return;
    setActiveIndex(nextIndex);
    setAnnouncement(`Step ${nextIndex + 1} of ${steps.length}: ${target.title}`);
    if (focusButton) {
      stepButtonRefs.current[nextIndex]?.focus();
    }
  };

  const toggleStepDone = (id: string, title: string) => {
    const alreadyDone = completedSet.has(id);
    setCompletedIds((prev) => (alreadyDone ? prev.filter((item) => item !== id) : [...prev, id]));
    setAnnouncement(alreadyDone ? `Marked ${title} as not done.` : `Marked ${title} as done.`);
  };

  const resetWalkthrough = () => {
    setActiveIndex(0);
    setCompletedIds([]);
    setAnnouncement('Walkthrough reset to step 1.');
  };

  const onStepKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    let targetIndex: number | null = null;
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      targetIndex = (index + 1) % steps.length;
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      targetIndex = (index - 1 + steps.length) % steps.length;
    } else if (event.key === 'Home') {
      targetIndex = 0;
    } else if (event.key === 'End') {
      targetIndex = steps.length - 1;
    }
    if (targetIndex !== null) {
      event.preventDefault();
      selectStep(targetIndex, true);
    }
  };

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const expandAllFaq = () => {
    setOpenFaqIds(filteredFaq.map((item) => item.id));
    setAnnouncement(`Expanded ${filteredFaq.length} FAQ items.`);
  };

  const collapseAllFaq = () => {
    setOpenFaqIds([]);
    setAnnouncement('Collapsed all FAQ items.');
  };

  const updateCategory = (nextCategory: FaqCategory) => {
    setCategory(nextCategory);
    const count = faqItems.filter((item) => {
      if (nextCategory !== 'All' && item.category !== nextCategory) return false;
      if (!normalizedQuery) return true;
      return (
        item.question.toLowerCase().includes(normalizedQuery) ||
        item.answer.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery)
      );
    }).length;
    setAnnouncement(`Showing ${count} ${count === 1 ? 'question' : 'questions'} in ${nextCategory}.`);
  };

  const updateQuery = (nextQuery: string) => {
    setQuery(nextQuery);
    const q = nextQuery.trim().toLowerCase();
    const count = faqItems.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }).length;
    setAnnouncement(`Found ${count} matching ${count === 1 ? 'question' : 'questions'}.`);
  };

  const clearFaqFilters = () => {
    setCategory('All');
    setQuery('');
    setAnnouncement(`Cleared filters. Showing all ${faqItems.length} questions.`);
    searchInputRef.current?.focus();
  };

  const pageTitleId = `${baseId}-title`;
  const walkthroughHeadingId = `${baseId}-walkthrough`;
  const stepHeadingId = `${baseId}-step-title`;
  const faqHeadingId = `${baseId}-faq`;
  const searchInputId = `${baseId}-faq-search`;

  return (
    <div className="help-page">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <header className="help-header" aria-labelledby={pageTitleId}>
        <Heading id={pageTitleId} tabIndex={-1}>
          Help &amp; onboarding
        </Heading>
        <p className="help-subtitle">
          Learn how Tally tracks your rolling seven-day goal, revision reminders, History, and Study tools.
        </p>
        <p className="help-profile-note">
          Use arrow keys to move between walkthrough steps. In a session, goal or exam editor,
          press Ctrl+Enter or ⌘+Enter to save. Escape closes the editor or asks about unsaved changes.
        </p>
        <p className="help-profile-note">
          {separateProfile
            ? 'Separate local profile active: Focus timers and JSON backups are available in this profile.'
            : 'Original local profile active: Switch to a separate local profile under Dashboard → Your data to use Focus timers and JSON backups.'}
        </p>
      </header>

      <section className="help-section" aria-labelledby={walkthroughHeadingId}>
        <div className="help-section-head">
          <h2 id={walkthroughHeadingId}>Interactive walkthrough</h2>
          <p className="help-progress-text">
            {completedCount} of {steps.length} steps completed
          </p>
        </div>

        <div className="help-progress-track" aria-hidden="true">
          <span className="help-progress-fill" style={{ inlineSize: `${progressPercent}%` }} />
        </div>

        <div className="help-walkthrough">
          <ol className="help-step-list" aria-label="Walkthrough steps">
            {steps.map((step, index) => {
              const active = index === safeIndex;
              const done = completedSet.has(step.id);
              return (
                <li key={step.id}>
                  <button
                    ref={(element) => {
                      stepButtonRefs.current[index] = element;
                    }}
                    type="button"
                    className="help-step-tab"
                    tabIndex={active ? 0 : -1}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => selectStep(index)}
                    onKeyDown={(event) => onStepKeyDown(event, index)}
                  >
                    <span className="help-step-label">
                      <span className="help-step-index">{index + 1}.</span>
                      {step.title}
                    </span>
                    {done && <span className="help-step-status">Done</span>}
                  </button>
                </li>
              );
            })}
          </ol>

          <article className="help-card" aria-labelledby={stepHeadingId}>
            <div className="help-card-meta">
              <span>
                Step {safeIndex + 1} of {steps.length}
              </span>
              <button
                type="button"
                className="text-button"
                aria-pressed={isCurrentDone}
                onClick={() => toggleStepDone(currentStep.id, currentStep.title)}
              >
                {isCurrentDone ? 'Completed' : 'Mark step done'}
              </button>
            </div>

            <h3 id={stepHeadingId}>{currentStep.title}</h3>
            <p>{currentStep.summary}</p>

            <ul className="help-card-actions">
              {currentStep.actions.map((action) => (
                <li key={action}>{action}</li>
              ))}
            </ul>

            <div className="help-card-footer">
              <div className="help-nav-group">
                <button
                  type="button"
                  className="text-button"
                  disabled={safeIndex === 0}
                  onClick={() => selectStep(safeIndex - 1)}
                >
                  Previous step
                </button>
                <button
                  type="button"
                  className="primary-button"
                  disabled={safeIndex === steps.length - 1}
                  onClick={() => selectStep(safeIndex + 1)}
                >
                  Next step
                </button>
                {(completedCount > 0 || safeIndex > 0) && (
                  <button type="button" className="text-button" onClick={resetWalkthrough}>
                    Reset walkthrough
                  </button>
                )}
              </div>

              <a className="help-route-link" href={currentStep.routeHref}>
                {currentStep.routeLabel} <span aria-hidden="true">↗</span>
              </a>
            </div>
          </article>
        </div>
      </section>

      <section className="help-section" aria-labelledby={faqHeadingId}>
        <div className="help-section-head">
          <h2 id={faqHeadingId}>Frequently asked questions</h2>
          <p className="help-progress-text">
            {filteredFaq.length} of {faqItems.length} shown
          </p>
        </div>

        <div className="help-faq-controls">
          <div className="help-search-row">
            <div className="help-search-field">
              <label htmlFor={searchInputId}>Search help topics</label>
              <input
                ref={searchInputRef}
                id={searchInputId}
                type="search" enterKeyHint="search"
                className="help-search-input"
                placeholder="Search goals, revision, CSV, Focus…"
                value={query}
                onChange={(event) => updateQuery(event.target.value)}
              />
            </div>

            <div className="help-faq-bulk">
              <button
                type="button"
                className="text-button"
                disabled={filteredFaq.length === 0}
                onClick={expandAllFaq}
              >
                Expand all
              </button>
              <button
                type="button"
                className="text-button"
                disabled={openFaqIds.length === 0}
                onClick={collapseAllFaq}
              >
                Collapse all
              </button>
            </div>
          </div>

          <div className="help-filter-row" role="group" aria-label="Filter FAQ by topic">
            {FAQ_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                className="help-filter-button"
                aria-pressed={category === item}
                onClick={() => updateCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {filteredFaq.length === 0 ? (
          <div className="help-empty">
            <p>No help topics match your current filter.</p>
            <button type="button" className="primary-button" onClick={clearFaqFilters}>
              Clear search and filter
            </button>
          </div>
        ) : (
          <div className="help-faq-list">
            {filteredFaq.map((item) => {
              const isOpen = openFaqIds.includes(item.id);
              const triggerId = `${baseId}-faq-trigger-${item.id}`;
              const panelId = `${baseId}-faq-panel-${item.id}`;
              return (
                <article key={item.id} className="help-faq-item">
                  <h3>
                    <button
                      type="button"
                      id={triggerId}
                      className="help-faq-trigger"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleFaq(item.id)}
                    >
                      <span>{item.question}</span>
                      <svg
                        className="help-faq-chevron"
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        focusable="false"
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="help-faq-panel"
                    hidden={!isOpen}
                  >
                    <p className="help-faq-category">Topic: {item.category}</p>
                    <p>{item.answer}</p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
