// src/pods/ui/Stepper.tsx
import React from 'react';
import styles from './Stepper.module.css';

export interface StepperStep {
  label: string;
}

interface StepperProps {
  steps: StepperStep[];
  current: number; // 1-indexed
}

export const Stepper: React.FC<StepperProps> = ({ steps, current }) => (
  <div className={styles.stepper}>
    {steps.map((s, i) => {
      const idx = i + 1;
      const done = current > idx;
      const active = current === idx;
      return (
        <React.Fragment key={s.label}>
          <div className={styles.stepItem}>
            <div className={[styles.dot, done ? styles.done : active ? styles.active : ''].join(' ')}>
              {done ? '✓' : idx}
            </div>
            <span className={[styles.label, done ? styles.doneLabel : active ? styles.activeLabel : ''].join(' ')}>
              {s.label}
            </span>
          </div>
          {i < steps.length - 1 && (
            <div className={[styles.connector, done ? styles.connectorDone : ''].join(' ')} />
          )}
        </React.Fragment>
      );
    })}
  </div>
);

// ─────────────────────────────────────────────────────────
// src/pods/ui/MetricRow.tsx
interface MetricRowProps {
  label: string;
  value: string;
  valueColor?: string;
}

export const MetricRow: React.FC<MetricRowProps> = ({ label, value, valueColor }) => (
  <div className="metric-row">
    <span className="metric-row__label">{label}</span>
    <span className="metric-row__value" style={valueColor ? { color: valueColor } : undefined}>
      {value}
    </span>
  </div>
);

// ─────────────────────────────────────────────────────────
// src/pods/ui/SelectableList.tsx
interface SelectableListItem {
  id: number;
  primaryText: string;
  secondaryText?: string;
  metaText?: string;
  metaBadge?: React.ReactNode;
  avatarLetter?: string;
  avatarColor?: string;
}

interface SelectableListProps {
  items: SelectableListItem[];
  selected: Set<number>;
  onToggle: (id: number) => void;
  onToggleAll: () => void;
  allSelected: boolean;
  headerLabel?: string;
}

export const SelectableList: React.FC<SelectableListProps> = ({
  items,
  selected,
  onToggle,
  onToggleAll,
  allSelected,
  headerLabel = 'Your Earnings',
}) => (
  <div className="selectable-list">
    <div className="selectable-list__header">
      <span className="selectable-list__header-label">{headerLabel}</span>
      <button className="selectable-list__toggle-all" onClick={onToggleAll}>
        {allSelected ? 'Deselect all' : 'Select all'}
      </button>
    </div>
    {items.map((item, i) => {
      const isSelected = selected.has(item.id);
      return (
        <div
          key={item.id}
          className={['selectable-list__row', isSelected ? 'selectable-list__row--selected' : ''].join(' ')}
          onClick={() => onToggle(item.id)}
          style={{ borderBottom: i < items.length - 1 ? '1px solid var(--border)' : 'none' }}
        >
          <div className={['selectable-list__checkbox', isSelected ? 'selectable-list__checkbox--checked' : ''].join(' ')}>
            {isSelected && <span>✓</span>}
          </div>
          {item.avatarLetter && (
            <div className="selectable-list__avatar" style={{ background: item.avatarColor }}>
              {item.avatarLetter}
            </div>
          )}
          <div className="selectable-list__content">
            <div className="selectable-list__primary">{item.primaryText}</div>
            {item.secondaryText && (
              <div className="selectable-list__secondary">{item.secondaryText}</div>
            )}
          </div>
          <div className="selectable-list__meta">
            {item.metaText && <div className="selectable-list__meta-text">{item.metaText}</div>}
            {item.metaBadge}
          </div>
        </div>
      );
    })}
  </div>
);
