import React, { useCallback, useState } from 'react';

/**
 * Returns a shallow copy of `items` with the element at `fromIndex` moved to `toIndex`.
 */
export function moveListItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Shared HTML5 drag-and-drop and directional step reordering state for admin lists and tables.
 */
export function useDragReorderList<T>(
  items: T[],
  onReorder: (nextItems: T[]) => void,
  disabled = false
) {
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const resetDrag = useCallback(() => {
    setDraggingIndex(null);
    setDragOverIndex(null);
  }, []);

  const moveByStep = useCallback(
    (index: number, direction: 'up' | 'down') => {
      if (disabled) return;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      const next = moveListItem(items, index, targetIndex);
      if (next !== items) {
        onReorder(next);
      }
    },
    [disabled, items, onReorder]
  );

  const getDragProps = useCallback(
    (index: number) => ({
      draggable: !disabled,
      onDragStart: (e: React.DragEvent<HTMLElement>) => {
        if (disabled) {
          e.preventDefault();
          return;
        }
        setDraggingIndex(index);
        setDragOverIndex(index);
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(index));
        }
      },
      onDragOver: (e: React.DragEvent<HTMLElement>) => {
        if (disabled || draggingIndex === null) return;
        e.preventDefault();
        if (e.dataTransfer) {
          e.dataTransfer.dropEffect = 'move';
        }
        if (dragOverIndex !== index) {
          setDragOverIndex(index);
        }
      },
      onDrop: (e: React.DragEvent<HTMLElement>) => {
        if (disabled) return;
        e.preventDefault();
        const rawSource = e.dataTransfer?.getData('text/plain');
        const sourceIndex =
          draggingIndex !== null ? draggingIndex : rawSource ? Number(rawSource) : -1;
        if (Number.isInteger(sourceIndex) && sourceIndex >= 0) {
          const next = moveListItem(items, sourceIndex, index);
          if (next !== items) {
            onReorder(next);
          }
        }
        resetDrag();
      },
      onDragEnd: () => {
        resetDrag();
      },
    }),
    [disabled, dragOverIndex, draggingIndex, items, onReorder, resetDrag]
  );

  return {
    draggingIndex,
    dragOverIndex,
    moveByStep,
    getDragProps,
  };
}
