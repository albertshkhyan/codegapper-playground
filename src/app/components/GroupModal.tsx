import React from 'react';
import { sessionStorage } from '../../utils/sessionStorage';
import { GroupNameDialog } from './GroupNameDialog';

interface GroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (groupName: string) => void;
  layer?: 1 | 2 | 3;
}

export const GroupModal: React.FC<GroupModalProps> = ({ isOpen, onClose, onSuccess, layer }) => {
  if (!isOpen) return null;
  return (
    <GroupNameDialog
      title="New group"
      submitLabel="Create group"
      layer={layer}
      onClose={onClose}
      onSubmit={(name) => {
        if (sessionStorage.getAllGroups().includes(name)) return 'A group with this name already exists.';
        sessionStorage.saveGroup(name);
        onSuccess(name);
        return null;
      }}
    />
  );
};
