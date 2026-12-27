import { type PointerEvent, useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useWidth } from "@/hooks/use-width";
import { formatRate, ticksFor } from "@/lib/format";
import type { Point } from "@/lib/rates";

export interface Series {
  name: string;
  points: Point[];
}

/** As many colours as people can tell apart. What comes after them is added up as the last one. */
const MOST_SERIES = 8;
const HEIGHT = 200;
const SPACE = { top: 8, right: 8, bottom: 24, left: 44 };

const clock = new Intl.DateTimeFormat("en", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const colorOf = (index: number) => `var(--series-${index + 1})`;

export function LineChart({ series, label }: { series: Series[]; label: string }) {
  const t = useTranslations("chart");
  const [ref, width] = useWidth();
  const [near, setNear] = useState<number | null>(null);
  const [isTable, setIsTable] = useState(false);

  const shown = foldRest(series, t("others"));
  const moments = shown[0]?.points.map(({ at }) => at) ?? [];
  if (moments.length < 2) {
    return <p className="grid h-50 place-items-center text-muted-foreground">{t("waiting")}</p>;
  }
  if (isTable) {
    return (
      <>
        <ChartTable series={shown} moments={moments} />
        <TableButton isTable onClick={() => setIsTable(false)} />
      </>
    );
  }

  const [first = 0, last = 1] = [moments[0], moments.at(-1)];
  const ticks = ticksFor(Math.max(...shown.flatMap(({ points }) => points.map((p) => p.value))));
  const top = ticks.at(-1) ?? 1;
  const x = (at: number) =>
    SPACE.left + ((at - first) / (last - first)) * (width - SPACE.left - SPACE.right);
  const y = (value: number) =>
    HEIGHT - SPACE.bottom - (value / top) * (HEIGHT - SPACE.top - SPACE.bottom);
  const path = (points: Point[]) =>
    points.map((p, i) => `${i ? "L" : "M"}${x(p.at).toFixed(1)} ${y(p.value).toFixed(1)}`).join("");

  const find = (event: PointerEvent<SVGSVGElement>) => {
    const at = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const distances = moments.map((moment) => Math.abs(x(moment) - at));
    setNear(distances.indexOf(Math.min(...distances)));
  };
  const nearAt = near === null ? undefined : moments[near];

  return (
    <div>
      {shown.length > 1 && <Legend names={shown.map(({ name }) => name)} />}
      <div ref={ref} className="relative">
        <svg
          role="img"
          aria-label={label}
          width={width}
          height={HEIGHT}
          onPointerMove={find}
          onPointerLeave={() => setNear(null)}
          className="block touch-pan-y"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={SPACE.left}
                x2={width - SPACE.right}
                y1={y(tick)}
                y2={y(tick)}
                className="stroke-border"
              />
              <text
                x={SPACE.left - 8}
                y={y(tick)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted-foreground text-xs tabular-nums"
              >
                {formatRate(tick)}
              </text>
            </g>
          ))}
          {[first, (first + last) / 2, last].map((at, index) => (
            <text
              key={index}
              x={x(at)}
              y={HEIGHT - 6}
              textAnchor={(["start", "middle", "end"] as const)[index]}
              className="fill-muted-foreground text-xs tabular-nums"
            >
              {clock.format(at)}
            </text>
          ))}
          {nearAt !== undefined && (
            <line
              x1={x(nearAt)}
              x2={x(nearAt)}
              y1={SPACE.top}
              y2={HEIGHT - SPACE.bottom}
              className="stroke-muted-foreground"
            />
          )}
          {shown.map(({ name, points }, index) => (
            <path
              key={name}
              d={path(points)}
              fill="none"
              stroke={colorOf(index)}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
        </svg>
        {near !== null && nearAt !== undefined && (
          <Tooltip
            series={shown}
            index={near}
            at={nearAt}
            isRight={x(nearAt) < width / 2}
            offset={x(nearAt)}
            width={width}
          />
        )}
      </div>
      <TableButton isTable={false} onClick={() => setIsTable(true)} />
    </div>
  );
}

function foldRest(series: Series[], others: string): Series[] {
  if (series.length <= MOST_SERIES) return series;
  const rest = series.slice(MOST_SERIES - 1);
  const points = (rest[0]?.points ?? []).map(({ at }, index) => ({
    at,
    value: rest.reduce((sum, one) => sum + (one.points[index]?.value ?? 0), 0),
  }));
  return [...series.slice(0, MOST_SERIES - 1), { name: others, points }];
}

function Swatch({ index }: { index: number }) {
  return (
    <svg aria-hidden width={12} height={2} className="shrink-0">
      <rect width={12} height={2} fill={colorOf(index)} />
    </svg>
  );
}

function Legend({ names }: { names: string[] }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {names.map((name, index) => (
        <li key={name} className="flex items-center gap-1.5">
          <Swatch index={index} />
          {name}
        </li>
      ))}
    </ul>
  );
}

interface TooltipProps {
  series: Series[];
  index: number;
  at: number;
  isRight: boolean;
  offset: number;
  width: number;
}

function Tooltip({ series, index, at, isRight, offset, width }: TooltipProps) {
  return (
    <div
      className="pointer-events-none absolute top-2 z-10 rounded-md border bg-card px-3 py-2 text-xs shadow-md"
      // Where the pointer is can't be known when the styles are made.
      style={isRight ? { left: offset + 12 } : { right: width - offset + 12 }}
    >
      <p className="mb-1 text-muted-foreground tabular-nums">{clock.format(at)}</p>
      {series.map(({ name, points }, one) => (
        <p key={name} className="flex items-center gap-1.5 whitespace-nowrap">
          {series.length > 1 && <Swatch index={one} />}
          <strong className="tabular-nums">{formatRate(points[index]?.value ?? 0)}</strong>
          <span className="text-muted-foreground">{name}</span>
        </p>
      ))}
    </div>
  );
}

function TableButton({ isTable, onClick }: { isTable: boolean; onClick: () => void }) {
  const t = useTranslations("chart");
  return (
    <Button variant="link" size="inline" className="mt-1 text-xs" onClick={onClick}>
      {isTable ? t("showChart") : t("showTable")}
    </Button>
  );
}

function ChartTable({ series, moments }: { series: Series[]; moments: number[] }) {
  const t = useTranslations("chart");
  return (
    <div className="max-h-60 custom-scrollbar overflow-y-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("time")}</TableHead>
            {series.map(({ name }) => (
              <TableHead key={name} className="text-right">
                {name}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {moments
            .map((at, index) => (
              <TableRow key={at}>
                <TableCell className="tabular-nums">{clock.format(at)}</TableCell>
                {series.map(({ name, points }) => (
                  <TableCell key={name} className="text-right tabular-nums">
                    {formatRate(points[index]?.value ?? 0)}
                  </TableCell>
                ))}
              </TableRow>
            ))
            .reverse()}
        </TableBody>
      </Table>
    </div>
  );
}
