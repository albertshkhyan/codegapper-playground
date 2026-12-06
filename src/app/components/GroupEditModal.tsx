import React from 'react';
import { sessionStorage } from '../../utils/sessionStorage';
import { GroupNameDialog } from './GroupNameDialog';

interface GroupEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  groupName: string;
  onSuccess: (newGroupName: string) => void;
  layer?: 1 | 2 | 3;
}

export const GroupEditModal: React.FC<GroupEditModalProps> = ({ isOpen, onClose, groupName, onSuccess, layer = 2 }) => {
  if (!isOpen) return null;
  return (
    <GroupNameDialog
      title="Rename group"
      submitLabel="Save"
      initialName={groupName}
      layer={layer}
      onClose={onClose}
      onSubmit={(name) => {
        if (name === groupName) return null;
        if (sessionStorage.getAllGroups().includes(name)) return 'A group with this name already exists.';
        sessionStorage.renameGroup(groupName, name);
        onSuccess(name);
        return null;
      }}
    />
  );
};
