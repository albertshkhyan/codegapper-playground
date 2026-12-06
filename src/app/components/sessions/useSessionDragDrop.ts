import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import type { SessionData } from '../../../utils/sessionStorage';
import { planGroupMove, planSessionMove, type SessionView } from './sessionView';

const TOUCH_THRESHOLD_PX = 8;

interface Options {
  /** Unfiltered view in custom order: indexes must match what is displayed */
  view: SessionView;
  /** Dragging only makes sense while the list shows the custom order */
  enabled: boolean;
  onCommitSessions: (updates: SessionData[]) => void;
  onCommitGroupOrder: (order: string[]) => void;
}

interface DropTarget {
  key: string;
  index: number;
}

/**
 * Reordering sessions (within and across groups) and groups.
 * Mouse uses native drag and drop on the whole row; touch starts only from
 * the grip handle so that swiping the list still scrolls it.
 */
export function useSessionDragDrop({ view, enabled, onCommitSessions, onCommitGroupOrder }: Options) {
  const [draggedSession, setDraggedSession] = useState<string | null>(null);
  const [sessionTarget, setSessionTarget] = useState<DropTarget | null>(null);
  const [draggedGroup, setDraggedGroup] = useState<string | null>(null);
  const [groupTarget, setGroupTarget] = useState<string | null>(null);
  const cleanupTouch = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanupTouch.current?.(), []);

  const reset = useCallback(() => {
    setDraggedSession(null);
    setSessionTarget(null);
    setDraggedGroup(null);
    setGroupTarget(null);
  }, []);

  const dropSession = useCallback(
    (sessionId: string, target: DropTarget) => {
      const updates = planSessionMove(view, sessionId, target.key, target.index);
      if (updates) onCommitSessions(updates);
      reset();
    },
    [view, onCommitSessions, reset]
  );

  const dropGroup = useCallback(
    (source: string, target: string) => {
      const order = planGroupMove(view.orderedGroups, source, target);
      if (order) onCommitGroupOrder(order);
      reset();
    },
    [view.orderedGroups, onCommitGroupOrder, reset]
  );

  /** Track a touch drag from a handle; `resolve` maps the element under the finger to a target. */
  const startTouchDrag = <T,>(
    e: React.TouchEvent,
    begin: () => void,
    resolve: (el: Element | null) => T | null,
    onOver: (target: T | null) => void,
    onDrop: (target: T) => void
  ) => {
    const touch = e.touches[0];
    if (!touch) return;
    const start = { x: touch.clientX, y: touch.clientY };
    let dragging = false;
    let last: T | null = null;

    const move = (ev: TouchEvent) => {
      const t = ev.touches[0];
      if (!t) return;
      if (!dragging) {
        if (Math.hypot(t.clientX - start.x, t.clientY - start.y) < TOUCH_THRESHOLD_PX) return;
        dragging = true;
        begin();
      }
      ev.preventDefault();
      last = resolve(document.elementFromPoint(t.clientX, t.clientY));
      onOver(last);
    };
    const end = () => {
      cleanupTouch.current?.();
      if (dragging && last !== null) onDrop(last);
      else reset();
    };

    cleanupTouch.current?.();
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('touchend', end);
    document.addEventListener('touchcancel', end);
    cleanupTouch.current = () => {
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', end);
      document.removeEventListener('touchcancel', end);
      cleanupTouch.current = null;
    };
  };

  /** Props for a session row (mouse drag + drop target for both mouse and touch). */
  const sessionRowProps = (key: string, index: number, sessionId: string) => {
    if (!enabled) return {};
    return {
      draggable: true,
      'data-session-key': key,
      'data-session-index': index,
      onDragStart: (e: React.DragEvent) => {
        e.stopPropagation();
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', sessionId);
        setDraggedGroup(null);
        setDraggedSession(sessionId);
      },
      onDragEnd: reset,
      onDragOver: (e: React.DragEvent) => {
        if (!draggedSession) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'move';
        if (sessionTarget?.key !== key || sessionTarget.index !== index) setSessionTarget({ key, index });
      },
      onDrop: (e: React.DragEvent) => {
        if (!draggedSession) return;
        e.preventDefault();
        e.stopPropagation();
        dropSession(draggedSession, { key, index });
      },
    };
  };

  /** Props for a session's grip handle: starts a touch drag. */
  const sessionHandleProps = (sessionId: string) => {
    if (!enabled) return {};
    return {
      onTouchStart: (e: React.TouchEvent) =>
        startTouchDrag<DropTarget>(
          e,
          () => setDraggedSession(sessionId),
          (el) => {
            const row = el?.closest<HTMLElement>('[data-session-key]');
            if (!row) return null;
            return { key: row.dataset.sessionKey!, index: Number(row.dataset.sessionIndex) };
          },
          setSessionTarget,
          (target) => dropSession(sessionId, target)
        ),
    };
  };

  /** Props for a group section (mouse drag + drop target). */
  const groupProps = (name: string) => {
    if (!enabled) return {};
    return {
      draggable: true,
      'data-group-name': name,
      onDragStart: (e: React.DragEvent) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', `group:${name}`);
        setDraggedSession(null);
        setDraggedGroup(name);
      },
      onDragEnd: reset,
      onDragOver: (e: React.DragEvent) => {
        if (!draggedGroup) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (groupTarget !== name) setGroupTarget(name === draggedGroup ? null : name);
      },
      onDrop: (e: React.DragEvent) => {
        if (!draggedGroup) return;
        e.preventDefault();
        dropGroup(draggedGroup, name);
      },
    };
  };

  const groupHandleProps = (name: string) => {
    if (!enabled) return {};
    return {
      onTouchStart: (e: React.TouchEvent) =>
        startTouchDrag<string>(
          e,
          () => setDraggedGroup(name),
          (el) => {
            const target = el?.closest<HTMLElement>('[data-group-name]')?.dataset.groupName;
            return target && target !== name ? target : null;
          },
          setGroupTarget,
          (target) => dropGroup(name, target)
        ),
    };
  };

  return {
    draggedSession,
    sessionTarget,
    draggedGroup,
    groupTarget,
    sessionRowProps,
    sessionHandleProps,
    groupProps,
    groupHandleProps,
  };
}
