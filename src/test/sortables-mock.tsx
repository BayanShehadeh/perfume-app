import { Fragment, type ReactNode } from 'react';
import type { SortableGridProps } from 'react-native-sortables';

/**
 * Tests only: dragging needs native gestures and layout, so this shows a plain list.
 * Reordering is tested through the accessibility actions, which use the same code.
 */
function Grid<T>({ data, keyExtractor, renderItem }: SortableGridProps<T>) {
  return data.map((item, index) => (
    <Fragment key={keyExtractor?.(item)}>
      {(renderItem as (info: { item: T; index: number }) => ReactNode)({ item, index })}
    </Fragment>
  ));
}

const Handle = ({ children }: { children: ReactNode }) => children;

const Sortable = { Grid, Handle };
export default Sortable;
