import { useMemo, useState } from 'react';
import { computeMeanDiameter, formatMm, parseDecimal } from '../engine/lungRads2022';
import { formatIsoToPolishDate } from '../engine/priorReportParser';
import { LungNodule } from '../types/ndtk';

interface NoduleTrendChartProps {
  nodule: LungNodule;
  previousExamDateIso: string;
  baselineExamDateIso: string;
  currentExamDateIso: string;
}

interface ChartPoint {
  dateIso: string;
  dayOffset: number;
  label: string;
  diameterMm: number | null;
  volumeMm3: number | null;
  isCurrent: boolean;
}

function isoToEpochDays(iso: string): number | null {
  const m = iso.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const dt = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Math.round(dt / (1000 * 60 * 60 * 24));
}

export function NoduleTrendChart({
  nodule,
  previousExamDateIso,
  baselineExamDateIso,
  currentExamDateIso,
}: NoduleTrendChartProps) {
  const points = useMemo<ChartPoint[]>(() => {
    const raw: Array<{
      dateIso: string;
      label: string;
      diameterMm: number | null;
      volumeMm3: number | null;
      isCurrent: boolean;
    }> = [];

    if (nodule.history && nodule.history.length > 0) {
      nodule.history.forEach((pt) => {
        if (pt.resolved) return;
        raw.push({
          dateIso: pt.examDateIso,
          label: pt.label || formatIsoToPolishDate(pt.examDateIso) || 'Poprz.',
          diameterMm: parseDecimal(pt.meanMm),
          volumeMm3: parseDecimal(pt.volumeMm3),
          isCurrent: false,
        });
      });
    } else {
      const baseD = parseDecimal(nodule.baselineMeanMm);
      const prevD = parseDecimal(nodule.prevMeanMm);
      const baseV = parseDecimal(nodule.baselineVolumeMm3 || '');
      const prevV = parseDecimal(nodule.prevVolumeMm3 || '');

      if (baseD !== null || baseV !== null) {
        const bDate = nodule.baselineExamDateIso || baselineExamDateIso;
        raw.push({
          dateIso: bDate,
          label: formatIsoToPolishDate(bDate) || 'Wyjściowe',
          diameterMm: baseD,
          volumeMm3: baseV,
          isCurrent: false,
        });
      }
      if (
        (prevD !== null || prevV !== null) &&
        (prevD !== baseD || (previousExamDateIso && previousExamDateIso !== baselineExamDateIso))
      ) {
        raw.push({
          dateIso: previousExamDateIso,
          label: formatIsoToPolishDate(previousExamDateIso) || 'Poprzednie',
          diameterMm: prevD,
          volumeMm3: prevV,
          isCurrent: false,
        });
      }
    }

    const currD = computeMeanDiameter(nodule.longAxisMm, nodule.shortAxisMm);
    const currV = parseDecimal(nodule.volumeMm3);
    if (currD !== null || currV !== null) {
      raw.push({
        dateIso: currentExamDateIso,
        label: formatIsoToPolishDate(currentExamDateIso) || 'Obecnie',
        diameterMm: currD,
        volumeMm3: currV,
        isCurrent: true,
      });
    }

    // Assign day offsets along X-axis
    const epochs = raw.map((r) => isoToEpochDays(r.dateIso));
    const hasAllEpochs = epochs.every((e) => e !== null) && raw.length >= 2;
    const firstEpoch = hasAllEpochs ? (epochs[0] as number) : 0;
    const intervalFallbackDays = Math.max(
      90,
      Math.round((parseDecimal(nodule.intervalMonths) ?? 12) * 30.4375)
    );

    return raw.map((r, idx) => {
      const dayOffset = hasAllEpochs
        ? Math.max(0, (epochs[idx] as number) - firstEpoch)
        : idx * intervalFallbackDays;
      return { ...r, dayOffset };
    });
  }, [nodule, previousExamDateIso, baselineExamDateIso, currentExamDateIso]);

  const diamPoints = points.filter((p) => p.diameterMm !== null);
  const volPoints = points.filter((p) => p.volumeMm3 !== null && (p.volumeMm3 as number) > 0);
  const canShowDiam = diamPoints.length >= 2;
  const canShowVol = volPoints.length >= 2;

  const [mode, setMode] = useState<'diameter' | 'volume'>(() =>
    canShowVol ? 'volume' : 'diameter'
  );

  if (!canShowDiam && !canShowVol) return null;

  const activeMode =
    mode === 'volume' && canShowVol
      ? 'volume'
      : mode === 'diameter' && canShowDiam
      ? 'diameter'
      : canShowVol
      ? 'volume'
      : 'diameter';

  const series = activeMode === 'volume' ? volPoints : diamPoints;
  const values = series.map((p) =>
    activeMode === 'volume' ? (p.volumeMm3 as number) : (p.diameterMm as number)
  );
  const firstVal = values[0];
  const lastVal = values[values.length - 1];
  const maxDay = Math.max(1, series[series.length - 1].dayOffset - series[0].dayOffset);
  const startDay = series[0].dayOffset;

  // Compute reference curve (VDT = 400 days for volume; +1.5 mm threshold for diameter)
  const refSeries = series.map((p) => {
    const dt = Math.max(0, p.dayOffset - startDay);
    if (activeMode === 'volume') {
      return firstVal * Math.pow(2, dt / 400);
    }
    return firstVal + 1.5;
  });

  // Smooth sample points for curved VDT=400d reference line
  const vdtCurveSamples = useMemo(() => {
    if (activeMode !== 'volume') return [];
    const steps = 16;
    const out: Array<{ dayOffset: number; val: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const dt = (maxDay * i) / steps;
      out.push({
        dayOffset: startDay + dt,
        val: firstVal * Math.pow(2, dt / 400),
      });
    }
    return out;
  }, [activeMode, firstVal, maxDay, startDay]);

  const allY = [...values, ...refSeries];
  const rawMinY = Math.min(...allY);
  const rawMaxY = Math.max(...allY);
  const spanY = Math.max(activeMode === 'volume' ? 20 : 2.0, rawMaxY - rawMinY);
  const minY = Math.max(0, rawMinY - spanY * 0.18);
  const maxY = rawMaxY + spanY * 0.22;

  const width = 460;
  const height = 148;
  const padL = 44;
  const padR = 24;
  const padT = 16;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const toX = (dayOffset: number) =>
    padL + ((dayOffset - startDay) / maxDay) * innerW;
  const toY = (val: number) =>
    padT + innerH - ((val - minY) / Math.max(0.001, maxY - minY)) * innerH;

  const dataPath = series
    .map((p, idx) => {
      const v = activeMode === 'volume' ? (p.volumeMm3 as number) : (p.diameterMm as number);
      return `${idx === 0 ? 'M' : 'L'} ${toX(p.dayOffset).toFixed(1)} ${toY(v).toFixed(1)}`;
    })
    .join(' ');

  const refPath =
    activeMode === 'volume'
      ? vdtCurveSamples
          .map(
            (s, idx) =>
              `${idx === 0 ? 'M' : 'L'} ${toX(s.dayOffset).toFixed(1)} ${toY(s.val).toFixed(1)}`
          )
          .join(' ')
      : `M ${padL} ${toY(firstVal + 1.5).toFixed(1)} L ${width - padR} ${toY(
          firstVal + 1.5
        ).toFixed(1)}`;

  const lastRefVal = refSeries[refSeries.length - 1];
  const exceedsRef =
    activeMode === 'volume'
      ? lastVal > lastRefVal && maxDay >= 30
      : Math.round((lastVal - firstVal) * 10) / 10 > 1.5;

  const yTicks = [minY, (minY + maxY) / 2, maxY];

  const statusText =
    activeMode === 'volume'
      ? exceedsRef
        ? 'Powyżej krzywej VDT 400 dni (szybki wzrost)'
        : lastVal > firstVal * 1.15
        ? 'Poniżej krzywej VDT 400 dni (powolny wzrost)'
        : 'Stabilna objętość (poniżej krzywej VDT 400 dni)'
      : exceedsRef
      ? `Przekroczono próg +1,5 mm (${formatMm(firstVal)} → ${formatMm(lastVal)} mm)`
      : `W granicach progu ≤1,5 mm (${formatMm(firstVal)} → ${formatMm(lastVal)} mm)`;

  return (
    <div className="p-3 rounded-xl glass-subcard space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-800 dark:text-slate-100">
            Wykres dynamiki guzka
          </span>
          <span className="text-slate-400" aria-hidden="true">
            ·
          </span>
          <span
            className={`font-medium ${
              exceedsRef
                ? 'text-rose-700 dark:text-rose-300'
                : 'text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {statusText}
          </span>
        </div>

        <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
          {canShowDiam && (
            <button
              type="button"
              onClick={() => setMode('diameter')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors ${
                activeMode === 'diameter'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Średnica (mm)
            </button>
          )}
          {canShowVol && (
            <button
              type="button"
              onClick={() => setMode('volume')}
              className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors ${
                activeMode === 'volume'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Objętość (mm³) + VDT 400d
            </button>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-36 select-none overflow-visible"
        role="img"
        aria-label={`Wykres trendu guzka: ${
          activeMode === 'volume' ? 'objętość w mm3 z linią VDT 400 dni' : 'średnica w mm z progiem +1,5 mm'
        }`}
      >
        {/* Horizontal gridlines + Y ticks */}
        {yTicks.map((tick, idx) => {
          const y = toY(tick);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                className="stroke-slate-300/60 dark:stroke-slate-600/45"
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono tabular-nums"
              >
                {activeMode === 'volume' ? `${Math.round(tick)}` : formatMm(tick)}
              </text>
            </g>
          );
        })}

        {/* Reference curve: VDT = 400d or +1.5 mm threshold */}
        <path
          d={refPath}
          fill="none"
          strokeDasharray="4 4"
          strokeWidth="1.5"
          className="stroke-amber-500 dark:stroke-amber-400"
        />

        {/* Actual nodule progression path */}
        <path
          d={dataPath}
          fill="none"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={
            exceedsRef
              ? 'stroke-rose-600 dark:stroke-rose-400'
              : 'stroke-sky-600 dark:stroke-sky-400'
          }
        />

        {/* Data points + labels */}
        {series.map((pt, idx) => {
          const v = activeMode === 'volume' ? (pt.volumeMm3 as number) : (pt.diameterMm as number);
          const cx = toX(pt.dayOffset);
          const cy = toY(v);
          const valLabel = activeMode === 'volume' ? `${Math.round(v)}` : formatMm(v);
          return (
            <g key={`${pt.label}_${idx}`}>
              <circle
                cx={cx}
                cy={cy}
                r={pt.isCurrent ? 4.5 : 3.5}
                className={
                  exceedsRef
                    ? 'fill-rose-600 dark:fill-rose-400 stroke-white dark:stroke-slate-900'
                    : 'fill-sky-600 dark:fill-sky-400 stroke-white dark:stroke-slate-900'
                }
                strokeWidth="1.5"
              />
              <text
                x={cx}
                y={cy - 8}
                textAnchor="middle"
                className="fill-slate-800 dark:fill-slate-100 text-[9.5px] font-mono font-semibold tabular-nums"
              >
                {valLabel}
              </text>
              <text
                x={cx}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono tabular-nums"
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          Linia ciągła: pomiar guzka ({activeMode === 'volume' ? 'mm³' : 'śr. mm'})
        </span>
        <span className="text-amber-700 dark:text-amber-300">
          Linia przerywana:{' '}
          {activeMode === 'volume'
            ? 'odniesienie VDT = 400 dni od badania wyjściowego'
            : `próg wzrostu +1,5 mm (${formatMm(firstVal + 1.5)} mm)`}
        </span>
      </div>
    </div>
  );
}
