import React, { useId, useState } from 'react';
import { Dialog } from './ui/Dialog';

interface GroupNameDialogProps {
  title: string;
  submitLabel: string;
  initialName?: string;
  layer?: 1 | 2 | 3;
  onClose: () => void;
  /** Returns an error message to show, or null when the name was saved */
  onSubmit: (name: string) => string | null;
}

/** Small dialog with one name field, shared by "New group" and "Rename group". */
export const GroupNameDialog: React.FC<GroupNameDialogProps> = ({
  title,
  submitLabel,
  initialName = '',
  layer = 1,
  onClose,
  onSubmit,
}) => {
  const formId = useId();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Give the group a name.');
      return;
    }
    const problem = onSubmit(trimmed);
    if (problem) setError(problem);
    else onClose();
  };

  return (
    <Dialog
      title={title}
      onClose={onClose}
      size="sm"
      layer={layer}
      footer={
        <>
          <span />
          <div className="flex gap-2">
            <button type="button" className="btn-quiet" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form={formId} className="btn-primary">
              {submitLabel}
            </button>
          </div>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="px-5 py-5" noValidate>
        <label htmlFor={`${formId}-name`} className="mb-1.5 block text-sm font-medium text-ink">
          Group name
        </label>
        <input
          id={`${formId}-name`}
          type="text"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError('');
          }}
          placeholder="e.g. JavaScript basics"
          className="field w-full min-h-[44px] md:min-h-[38px]"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${formId}-error` : undefined}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
        />
        {error && (
          <p id={`${formId}-error`} className="mt-1.5 text-sm text-mark">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
};
