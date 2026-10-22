import * as React from 'react';
import {
  initStarCharts,
  setCurrent,
  SELECT_EVENT,
  type StarChartInitOptions,
  type StarSelectDetail,
} from '@starlove/ui/star-chart';
import { renderStarChart, WORDS, type StarChartOptions } from '@starlove/ui/star-chart-render';
import { MAGNITUDES, type ChartData, type Magnitude, type Star } from '@starlove/ui/star-chart-data';
import { cx } from './cx';

export interface StarChartProps<S extends Star = Star>
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children' | 'onSelect' | 'dangerouslySetInnerHTML'> {
  /** The records ready to draw: `prepareChartData(records)` from `@starlove/ui/star-chart-data`. */
  data: ChartData<S>;
  /** `teaser`: names only, a star follows its link. `full`: magnitude lines and blurbs, a star selects in place. */
  mode?: 'teaser' | 'full';
  /** The selected star. The chart follows when it changes; a star chosen in the chart is selected too (cancel it in `onSelect` to refuse). */
  selected?: string | null;
  /** Each star's link: a function of the star, or a `{slug}` pattern. Default `#slug`. */
  href?: StarChartOptions<S>['href'];
  /** The id prefix for the chart's gradient and mask. Default: unique to this chart (`useId`). */
  chartId?: string;
  /** The centre's mark: your image's URL and its size in chart units (44 by default). */
  mark?: StarChartOptions['mark'];
  /** Your translations of the chart's words. */
  words?: StarChartOptions['words'];
  /** A star was chosen in a full chart (SELECT_EVENT). `event.preventDefault()` keeps the selection as it is. */
  onSelect?: (detail: StarSelectDetail, event: CustomEvent<StarSelectDetail>) => void;
  /** Headers the tooltip keeps clear of (`"header, .topbar"` by default). Read when the chart is enhanced. */
  header?: StarChartInitOptions['header'];
  /** How far down the window a header covers it, in px or as a function. Read when the chart is enhanced. */
  insetTop?: StarChartInitOptions['insetTop'];
}

/**
 * Enhance the star charts under your own element (markup a server or a build
 * rendered with `renderStarChart`): mounts on the element, tears down on
 * unmount. Options are read once.
 *
 *   const ref = useRef<HTMLDivElement>(null);
 *   useStarCharts(ref);
 */
export function useStarCharts(ref: React.RefObject<Element | null>, options?: StarChartInitOptions): void {
  const opts = React.useRef(options);
  React.useEffect(() => {
    if (!ref.current) return;
    return initStarCharts(ref.current, opts.current);
  }, [ref]);
}

/**
 * The star chart: every project a star around the centre star, in its
 * constellation, brighter the further along it is. It renders the very string
 * `renderStarChart` draws at build time (every value escaped there, which is
 * why `dangerouslySetInnerHTML` is safe here), so server-rendered, it reads
 * and links before any script runs. In the browser an effect adds the keyboard
 * walk, the tooltip and, in full mode, selection, and tears them down on
 * unmount (StrictMode's double mount leaves one of each).
 *
 * The markup holds the first `selected`; later choices go through
 * `setCurrent`, so the chart isn't redrawn for each one.
 *
 * Pair with `import '@starlove/ui/components/star-chart';`.
 */
export const StarChart = React.forwardRef<HTMLDivElement, StarChartProps>(function StarChart(
  { data, mode = 'teaser', selected = null, href, chartId, mark, words, onSelect, header, insetTop, className, ...rest },
  forwarded,
) {
  const local = React.useRef<HTMLDivElement | null>(null);
  const setRef = React.useCallback(
    (node: HTMLDivElement | null) => {
      local.current = node;
      if (typeof forwarded === 'function') forwarded(node);
      else if (forwarded) forwarded.current = node;
    },
    [forwarded],
  );
  const reactId = React.useId();
  const id = chartId ?? `star-chart-${reactId.replace(/[^A-Za-z0-9_-]/g, '')}`;
  const first = React.useRef(selected);
  // A string, the same whatever new function or object a render passed for href, mark or words.
  const html = renderStarChart(data, { mode, selected: first.current, href, id, mark, words, frame: false });
  // One object per string: React 19 compares dangerouslySetInnerHTML by identity and
  // writes innerHTML again for a new object, which would replace the enhanced SVG on
  // every render of the parent.
  const inner = React.useMemo(() => ({ __html: html }), [html]);

  const enhance = React.useRef<StarChartInitOptions>({ header, insetTop });
  enhance.current = { header, insetTop };
  React.useEffect(() => {
    const node = local.current;
    if (!node) return;
    return initStarCharts(node, { ...enhance.current });
  }, [html]);

  React.useEffect(() => {
    if (local.current) setCurrent(local.current, selected ?? null);
  }, [selected, html]);

  const latest = React.useRef(onSelect);
  latest.current = onSelect;
  React.useEffect(() => {
    const node = local.current;
    if (!node) return;
    const listener = (e: Event) => {
      const event = e as CustomEvent<StarSelectDetail>;
      latest.current?.(event.detail, event);
    };
    node.addEventListener(SELECT_EVENT, listener);
    return () => node.removeEventListener(SELECT_EVENT, listener);
  }, []);

  return (
    <div
      ref={setRef}
      className={cx('star-chart', className)}
      data-star-chart={mode}
      {...rest}
      dangerouslySetInnerHTML={inner}
    />
  );
});

export interface StarChartLegendProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Your translations: the legend's name and title, and the stages. */
  words?: { legend?: string; legendTitle?: string; stages?: Partial<Record<Magnitude, string>> };
}

/** The magnitude scale to set beside a chart, as `renderMagnitudeLegend` draws it. */
export const StarChartLegend = React.forwardRef<HTMLDivElement, StarChartLegendProps>(function StarChartLegend(
  { words, className, ...rest },
  ref,
) {
  const stages = { ...MAGNITUDES, ...words?.stages };
  return (
    <div ref={ref} className={cx('star-chart-legend', className)} role="group" aria-label={words?.legend ?? WORDS.legend} {...rest}>
      <span>{words?.legendTitle ?? WORDS.legendTitle}</span>
      {([1, 2, 3, 4, 5] as const).map((m) => (
        <span className="star-chart-legend-item" key={m}>
          <span className="star-chart-legend-dot" data-magnitude={m} />
          {`${m} ${stages[m]}`}
        </span>
      ))}
    </div>
  );
});
