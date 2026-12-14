import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const EXTRA_ROWS = 10;

/**
 * A scrolling list that creates only the rows in view, so its length costs nothing.
 *
 * @param rowHeight   the height of every row, in pixels
 * @param activeIndex the row to keep in view when it changes
 * @param children    renders the row at an index, as the content of its <li>
 */
export function VirtualList({ label, count, rowHeight, activeIndex = -1, getKey, className, children }) {
  const scroller = useRef(null);
  const [view, setView] = useState({ first: 0, last: 2 * EXTRA_ROWS });

  useLayoutEffect(() => {
    const element = scroller.current;
    const measure = () => {
      const first = Math.max(0, Math.floor(element.scrollTop / rowHeight) - EXTRA_ROWS);
      const last = Math.ceil((element.scrollTop + element.clientHeight) / rowHeight) + EXTRA_ROWS;
      setView((now) => (now.first === first && now.last === last ? now : { first, last }));
    };
    measure();
    element.addEventListener('scroll', measure, { passive: true });
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      element.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, [rowHeight, count]);

  useEffect(() => {
    if (activeIndex < 0) return;
    const element = scroller.current;
    const top = activeIndex * rowHeight;
    if (top < element.scrollTop) element.scrollTop = top;
    else if (top + rowHeight > element.scrollTop + element.clientHeight) {
      element.scrollTop = top + rowHeight - element.clientHeight;
    }
  }, [activeIndex, rowHeight]);

  const rows = [];
  for (let index = view.first; index < Math.min(count, view.last); index += 1) {
    rows.push(
      <li
        key={getKey(index)}
        aria-setsize={count}
        aria-posinset={index + 1}
        className="absolute inset-x-0"
        style={{ top: index * rowHeight, height: rowHeight }}
      >
        {children(index)}
      </li>,
    );
  }
  return (
    <div ref={scroller} className={cn('min-h-0 overflow-y-auto', className)}>
      <ul aria-label={label} className="relative" style={{ height: count * rowHeight }}>
        {rows}
      </ul>
    </div>
  );
}
