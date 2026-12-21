import { useEffect, useId, useRef, useState } from 'react';
import { compareSubjectKeys, normalizeSubject, subjectKey } from '../../domain/entry';
import { Field_ } from '../../ui/Field';

export interface FocusSubjectPickerProps {
  subjects: readonly string[];
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
}

const MAX_SUBJECT_LENGTH = 60;

function uniqueNormalizedSubjects(subjects: readonly string[]): string[] {
  const byKey = new Map<string, string>();
  for (const raw of subjects) {
    const normalized = normalizeSubject(raw);
    if (!normalized) continue;
    const key = subjectKey(normalized);
    if (!byKey.has(key)) {
      byKey.set(key, normalized);
    }
  }
  return [...byKey.keys()].sort(compareSubjectKeys).map((key) => byKey.get(key)!);
}

function validateOptionalSubject(value: string): string | undefined {
  const normalized = normalizeSubject(value);
  if ([...normalized].length > MAX_SUBJECT_LENGTH) {
    return 'Use 60 characters or fewer for the subject.';
  }
  return undefined;
}

export function FocusSubjectPicker({
  subjects,
  value,
  onChange,
  disabled,
}: FocusSubjectPickerProps) {
  const baseId = useId();
  const inputId = `${baseId}-input`;
  const listboxId = `${baseId}-listbox`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const options = uniqueNormalizedSubjects(subjects);
  const query = subjectKey(value);
  const filteredOptions = query
    ? options.filter((option) => subjectKey(option).includes(query))
    : options;

  const isOpen = open && !disabled && filteredOptions.length > 0;
  const clampedActiveIndex =
    isOpen && activeIndex >= 0 && activeIndex < filteredOptions.length ? activeIndex : -1;
  const activeOptionId =
    clampedActiveIndex >= 0 ? `${baseId}-option-${clampedActiveIndex}` : undefined;

  // aria-activedescendant keeps DOM focus on the input, so the browser won't scroll the list.
  useEffect(() => {
    if (activeOptionId) document.getElementById(activeOptionId)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeOptionId]);

  const error = validateOptionalSubject(value);

  const selectOption = (option: string) => {
    if (disabled) return;
    setOpen(false);
    setActiveIndex(-1);
    if (option !== value) {
      onChange(option);
    }
  };

  const handleInputChange = (nextValue: string) => {
    if (disabled) return;
    setOpen(true);
    setActiveIndex(-1);
    onChange(nextValue);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled || event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;

    switch (event.key) {
      case 'ArrowDown': {
        if (filteredOptions.length === 0) return;
        event.preventDefault();
        if (!isOpen) {
          setOpen(true);
          setActiveIndex(0);
        } else {
          setActiveIndex((current) =>
            current + 1 < filteredOptions.length ? current + 1 : 0,
          );
        }
        break;
      }
      case 'ArrowUp': {
        if (filteredOptions.length === 0) return;
        event.preventDefault();
        if (!isOpen) {
          setOpen(true);
          setActiveIndex(filteredOptions.length - 1);
        } else {
          setActiveIndex((current) =>
            current > 0 ? current - 1 : filteredOptions.length - 1,
          );
        }
        break;
      }
      case 'Enter': {
        if (isOpen && clampedActiveIndex >= 0) {
          const highlighted = filteredOptions[clampedActiveIndex];
          if (highlighted !== undefined) {
            event.preventDefault();
            selectOption(highlighted);
          }
        } else if (isOpen) {
          setOpen(false);
          setActiveIndex(-1);
        }
        break;
      }
      case 'Escape': {
        if (isOpen) {
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          setActiveIndex(-1);
        }
        break;
      }
    }
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const nextTarget = event.relatedTarget as Node | null;
    if (nextTarget && containerRef.current?.contains(nextTarget)) {
      return;
    }
    setOpen(false);
    setActiveIndex(-1);
    if (!disabled) {
      const normalized = normalizeSubject(value);
      if (normalized !== value) {
        onChange(normalized);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      className="focus-subject-picker"
      onBlur={handleBlur}
    >
      <Field_ id={inputId} label="Subject (optional)" error={error}>
        <div className="focus-workspace__actions">
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            autoComplete="off"
            disabled={disabled}
            value={value}
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listboxId : undefined}
            aria-activedescendant={activeOptionId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            onFocus={() => {
              if (!disabled && filteredOptions.length > 0) {
                setOpen(true);
              }
            }}
            onChange={(event) => handleInputChange(event.currentTarget.value)}
            onKeyDown={handleKeyDown}
          />
          {value.length > 0 && !disabled && (
            <button
              type="button"
              className="text-button"
              aria-label="Clear subject"
              onClick={() => {
                setOpen(false);
                setActiveIndex(-1);
                onChange('');
                inputRef.current?.focus();
              }}
            >
              Clear
            </button>
          )}
        </div>
      </Field_>

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Subject suggestions"
          className="focus-subject-picker__list"
        >
          {filteredOptions.map((option, index) => {
            const selected = subjectKey(value) === subjectKey(option);
            const active = index === clampedActiveIndex;
            return (
              <li
                key={option}
                id={`${baseId}-option-${index}`}
                role="option"
                aria-selected={selected}
                data-active={active ? 'true' : undefined}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  className="text-button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectOption(option)}
                >
                  {option}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
