import React, { useEffect, useId, useState } from 'react';
import { Plus } from 'lucide-react';
import { useSessionStore } from '../../store/useSessionStore';
import { sessionStorage } from '../../utils/sessionStorage';
import { GroupModal } from './GroupModal';
import { Dialog } from './ui/Dialog';
import { Select } from './ui/Select';

interface SessionModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'rename';
  sessionId?: string;
  onSuccess?: (sessionId: string, sessionName: string) => void;
  /** Stacking level; use 2 when opened from another dialog */
  layer?: 1 | 2;
}

const NO_GROUP = '';

export const SessionModal: React.FC<SessionModalProps> = ({ isOpen, onClose, mode, sessionId, onSuccess, layer = 1 }) => {
  if (!isOpen) return null;
  return <SessionForm onClose={onClose} mode={mode} sessionId={sessionId} onSuccess={onSuccess} layer={layer} />;
};

/** Mounted only while open, so its state starts fresh each time. */
const SessionForm: React.FC<Omit<SessionModalProps, 'isOpen'> & { layer: 1 | 2 }> = ({
  onClose,
  mode,
  sessionId,
  onSuccess,
  layer,
}) => {
  const formId = useId();
  const initial = mode === 'rename' && sessionId ? sessionStorage.get(sessionId) : null;
  const [name, setName] = useState(initial?.name ?? '');
  const [group, setGroup] = useState(initial?.groupName ?? NO_GROUP);
  const [groups, setGroups] = useState<string[]>(() => sessionStorage.getAllGroups());
  const [error, setError] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);
  const createSession = useSessionStore((s) => s.createSession);
  const renameSession = useSessionStore((s) => s.renameSession);
  const loadSessions = useSessionStore((s) => s.loadSessions);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Give the session a name.');
      return;
    }
    if (sessionStorage.nameExists(trimmed, mode === 'rename' ? sessionId : undefined)) {
      setError('A session with this name already exists.');
      return;
    }
    const groupName = group || undefined;
    if (mode === 'create') {
      onSuccess?.(createSession(trimmed, groupName), trimmed);
    } else if (sessionId) {
      if (!renameSession(sessionId, trimmed, groupName)) {
        setError('Could not save the changes. Try again.');
        return;
      }
      onSuccess?.(sessionId, trimmed);
    }
    onClose();
  };

  const groupOptions = [{ value: NO_GROUP, label: 'No group' }, ...groups.map((g) => ({ value: g, label: g }))];

  return (
    <>
      <Dialog
        title={mode === 'create' ? 'New session' : 'Rename or move'}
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
                {mode === 'create' ? 'Create session' : 'Save'}
              </button>
            </div>
          </>
        }
      >
        <form id={formId} onSubmit={handleSubmit} className="space-y-5 px-5 py-5" noValidate>
          <div>
            <label htmlFor={`${formId}-name`} className="mb-1.5 block text-sm font-medium text-ink">
              Name
            </label>
            <input
              id={`${formId}-name`}
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Array methods, week 2"
              className="field w-full min-h-[44px] md:min-h-[38px]"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${formId}-error` : undefined}
              autoFocus
            />
            {error && (
              <p id={`${formId}-error`} className="mt-1.5 text-sm text-mark">
                {error}
              </p>
            )}
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-medium text-ink">Group</span>
            <div className="flex flex-wrap items-center gap-2">
              <Select label="Group" value={group} options={groupOptions} onChange={setGroup} className="min-w-0" />
              <button type="button" className="btn-quiet" onClick={() => setCreatingGroup(true)}>
                <Plus className="w-4 h-4" /> New group
              </button>
            </div>
          </div>
        </form>
      </Dialog>

      <GroupModal
        isOpen={creatingGroup}
        layer={layer === 1 ? 2 : 3}
        onClose={() => setCreatingGroup(false)}
        onSuccess={(created) => {
          setGroups(sessionStorage.getAllGroups());
          setGroup(created);
        }}
      />
    </>
  );
};
