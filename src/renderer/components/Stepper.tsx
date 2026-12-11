import React from 'react';

interface StepperProps {
  label: string;
  steps: string[];
  /** Indice (a partir de 0) do passo atual. */
  current: number;
}

export const Stepper: React.FC<StepperProps> = ({ label, steps, current }) => (
  <ol aria-label={label} className="flex flex-wrap items-center gap-x-4 gap-y-2">
    {steps.map((step, index) => {
      const done = index < current;
      const active = index === current;
      return (
        <li
          key={step}
          aria-current={active ? 'step' : undefined}
          className={`flex items-center gap-2 text-sm ${
            active
              ? 'font-semibold text-spectrum-text-primary'
              : done
                ? 'text-spectrum-text-secondary'
                : 'text-spectrum-text-muted'
          }`}
        >
          <span
            aria-hidden="true"
            className={`flex size-6 items-center justify-center rounded-full border text-xs tabular-nums ${
              active
                ? 'border-spectrum-accent bg-spectrum-accent text-white'
                : done
                  ? 'border-spectrum-ok bg-spectrum-ok-bg text-spectrum-ok-text'
                  : 'border-spectrum-border'
            }`}
          >
            {done ? '✓' : index + 1}
          </span>
          <span>{step}</span>
        </li>
      );
    })}
  </ol>
);
