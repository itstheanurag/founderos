import { useState, type ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { formatCompact } from '../../utils/format';

export const CHART_COLORS = {
  cobalt: '#1d4ed8',
  emerald: '#059669',
  rose: '#e11d48',
  amber: '#d97706',
  sky: '#0284c7',
  violet: '#6d28d9',
  teal: '#0d9488',
  slate: '#94a3b8',
  grid: '#e2e8f0',
  tick: '#64748b',
};

const PALETTE_CYCLE = [
  CHART_COLORS.cobalt,
  CHART_COLORS.emerald,
  CHART_COLORS.amber,
  CHART_COLORS.sky,
  CHART_COLORS.rose,
  CHART_COLORS.violet,
  CHART_COLORS.teal,
  CHART_COLORS.slate,
];

interface TooltipPayloadEntry {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

function CustomTooltip({
  active,
  payload,
  label,
  valueFormatter,
  suffix = '',
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string;
  valueFormatter?: (value: number, name: string) => string;
  suffix?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const total = payload.reduce((sum, p) => {
    const n = Number(p.value);
    return sum + (Number.isFinite(n) ? n : 0);
  }, 0);

  return (
    <div className="min-w-[160px] rounded-[10px] border border-[#e2e8f0] bg-white px-3 py-2.5 text-xs shadow-[0_10px_24px_-6px_rgba(15,23,42,0.16)]">
      {label ? (
        <div className="mb-1.5 font-semibold text-[#0f172a]">{label}</div>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const val = Number(entry.value ?? 0);
          const name = String(entry.name ?? '');
          const formatted = valueFormatter
            ? valueFormatter(val, name)
            : `${val.toLocaleString()}${suffix}`;
          return (
            <div key={`${name}-${idx}`} className="flex items-center justify-between gap-4">
              <span className="inline-flex items-center gap-1.5 text-[#475569]">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color ?? CHART_COLORS.cobalt }}
                />
                {name}
              </span>
              <span className="tabular-nums font-semibold text-[#0f172a]">
                {formatted}
              </span>
            </div>
          );
        })}
      </div>
      {payload.length > 1 && total > 0 && !suffix && !valueFormatter ? (
        <div className="mt-1.5 flex items-center justify-between border-t border-[#eef1f5] pt-1 text-[11px] text-[#64748b]">
          <span>Total</span>
          <span className="tabular-nums font-semibold text-[#0f172a]">
            {total.toLocaleString()}
          </span>
        </div>
      ) : null}
    </div>
  );
}

export function ChartCard({
  title,
  insight,
  action,
  heightClass = 'h-[250px]',
  className = '',
  children,
}: {
  title: string;
  insight: string;
  action?: ReactNode;
  heightClass?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`sheet flex flex-col p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-bold text-[#0f172a]">
            {title}
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-[#64748b]">{insight}</p>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className={`w-full ${heightClass}`}>{children}</div>
    </div>
  );
}

function ModeToggle({
  value,
  onChange,
  left,
  right,
}: {
  value: 'a' | 'b';
  onChange: (v: 'a' | 'b') => void;
  left: string;
  right: string;
}) {
  return (
    <div className="inline-flex rounded-lg border border-[#e2e8f0] bg-[#f4f5f7] p-0.5 text-[11px] font-semibold">
      <button
        type="button"
        onClick={() => onChange('a')}
        className={`cursor-pointer rounded-[6px] px-2 py-1 transition-colors ${
          value === 'a' ? 'bg-white text-[#0f172a] shadow-xs' : 'text-[#64748b] hover:text-[#0f172a]'
        }`}
      >
        {left}
      </button>
      <button
        type="button"
        onClick={() => onChange('b')}
        className={`cursor-pointer rounded-[6px] px-2 py-1 transition-colors ${
          value === 'b' ? 'bg-white text-[#0f172a] shadow-xs' : 'text-[#64748b] hover:text-[#0f172a]'
        }`}
      >
        {right}
      </button>
    </div>
  );
}

function DonutWithLegend({
  data,
  centerValue,
  centerLabel,
  onSelect,
}: {
  data: Array<{ name: string; value: number; color: string }>;
  centerValue: string;
  centerLabel: string;
  onSelect?: (name: string) => void;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
      <div className="relative h-[190px] w-[190px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={56}
              outerRadius={82}
              paddingAngle={2}
              strokeWidth={0}
              onClick={(entry) => {
                if (onSelect && typeof entry?.name === 'string') onSelect(entry.name);
              }}
              className={onSelect ? 'cursor-pointer' : ''}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              content={
                <CustomTooltip
                  valueFormatter={(v) => `${v.toLocaleString()} (${Math.round((v / total) * 100)}%)`}
                />
              }
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display tabular-nums text-xl font-bold leading-none text-[#0f172a]">
            {centerValue}
          </span>
          <span className="mt-1 text-[11px] font-medium text-[#64748b]">
            {centerLabel}
          </span>
        </div>
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-1.5 text-xs">
        {data.map((item) => (
          <li key={item.name}>
            <button
              type="button"
              onClick={() => onSelect?.(item.name)}
              className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left transition-colors ${
                onSelect ? 'cursor-pointer hover:bg-[#f4f5f7]' : ''
              }`}
            >
              <span className="inline-flex min-w-0 items-center gap-2 text-[#334155]">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate capitalize">{item.name}</span>
              </span>
              <span className="tabular-nums shrink-0 font-semibold text-[#0f172a]">
                {Math.round((item.value / total) * 100)}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* =========================================================
   1. SHARK TANK INDIA CHARTS
   ========================================================= */
export interface SeasonChartRow {
  season: string;
  confirmed: number;
  otherDeal: number;
  noDeal: number;
}

export interface SharkOutcomeRow {
  name: string;
  confirmed: number;
  acquired: number;
  shutDown: number;
  other: number;
}

export interface StatusPieRow {
  name: string;
  value: number;
  color: string;
}

export function SharkTankCharts({
  seasonData,
  sharkData,
  statusData,
  totalPitches,
  onSelectShark,
  onSelectStatus,
}: {
  seasonData: SeasonChartRow[];
  sharkData: SharkOutcomeRow[];
  statusData: StatusPieRow[];
  totalPitches: number;
  onSelectShark: (name: string) => void;
  onSelectStatus: (status: string) => void;
}) {
  const [seasonMode, setSeasonMode] = useState<'a' | 'b'>('a');

  const displaySeasonData =
    seasonMode === 'a'
      ? seasonData
      : seasonData.map((row) => {
          const sum = row.confirmed + row.otherDeal + row.noDeal || 1;
          return {
            season: row.season,
            confirmed: Math.round((row.confirmed / sum) * 100),
            otherDeal: Math.round((row.otherDeal / sum) * 100),
            noDeal: Math.round((row.noDeal / sum) * 100),
          };
        });

  const bestSeason = [...seasonData].sort((a, b) => {
    const aRate = a.confirmed / (a.confirmed + a.otherDeal + a.noDeal || 1);
    const bRate = b.confirmed / (b.confirmed + b.otherDeal + b.noDeal || 1);
    return bRate - aRate;
  })[0];

  const topShark = sharkData[0];

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <ChartCard
        className="lg:col-span-5"
        title="Deal outcomes by season"
        insight={
          bestSeason
            ? `${bestSeason.season} leads in confirmed deal closures`
            : 'Compare on-air pitches against closed deals'
        }
        action={
          <ModeToggle
            value={seasonMode}
            onChange={setSeasonMode}
            left="Count"
            right="% Share"
          />
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={displaySeasonData} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis dataKey="season" tick={{ fill: CHART_COLORS.tick, fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis
              tick={{ fill: CHART_COLORS.tick, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => (seasonMode === 'b' ? `${v}%` : String(v))}
            />
            <Tooltip content={<CustomTooltip suffix={seasonMode === 'b' ? '%' : ''} />} />
            <Legend wrapperStyle={{ fontSize: 11.5, paddingTop: 4 }} />
            <Bar dataKey="confirmed" name="Confirmed" stackId="a" fill={CHART_COLORS.emerald} />
            <Bar dataKey="otherDeal" name="Other deal" stackId="a" fill={CHART_COLORS.amber} />
            <Bar dataKey="noDeal" name="No deal" stackId="a" fill={CHART_COLORS.slate} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        className="lg:col-span-4"
        title="Top sharks by deal reality"
        insight={
          topShark
            ? `${topShark.name} leads deal count — click a bar to filter`
            : 'Click any shark to filter'
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sharkData}
            layout="vertical"
            margin={{ top: 4, right: 12, left: 6, bottom: 0 }}
            onClick={(state) => {
              const name = state?.activeLabel;
              if (typeof name === 'string') onSelectShark(name);
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
            <XAxis type="number" tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis
              type="category"
              dataKey="name"
              width={86}
              tick={{ fill: '#334155', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 4 }} />
            <Bar dataKey="confirmed" name="Confirmed" stackId="s" fill={CHART_COLORS.emerald} className="cursor-pointer" />
            <Bar dataKey="acquired" name="Acquired" stackId="s" fill={CHART_COLORS.sky} className="cursor-pointer" />
            <Bar dataKey="shutDown" name="Shut down" stackId="s" fill={CHART_COLORS.rose} className="cursor-pointer" />
            <Bar dataKey="other" name="Other" stackId="s" fill={CHART_COLORS.slate} radius={[0, 4, 4, 0]} className="cursor-pointer" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        className="lg:col-span-3"
        title="Status today"
        insight="Click a slice to filter by outcome"
      >
        <DonutWithLegend
          data={statusData}
          centerValue={totalPitches.toLocaleString()}
          centerLabel="pitches"
          onSelect={onSelectStatus}
        />
      </ChartCard>
    </div>
  );
}

/* =========================================================
   2. STARTUP DIRECTORIES CHARTS
   ========================================================= */
export interface CategoryCountRow {
  name: string;
  count: number;
}

export interface DrScatterPoint {
  name: string;
  dr: number;
  visits: number;
  category: string;
}

export interface DrBucketRow {
  bucket: string;
  count: number;
}

export function DirectoriesCharts({
  categoryData,
  scatterData,
  drBuckets,
  onSelectCategory,
}: {
  categoryData: CategoryCountRow[];
  scatterData: DrScatterPoint[];
  drBuckets: DrBucketRow[];
  onSelectCategory: (cat: string) => void;
}) {
  const highValueCount = scatterData.filter((d) => d.dr >= 60 && d.visits >= 100_000).length;

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <ChartCard
        className="lg:col-span-4"
        title="Directories by category"
        insight="Top categories — click a bar to filter listings"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={categoryData}
            layout="vertical"
            margin={{ top: 4, right: 32, left: 4, bottom: 0 }}
            onClick={(state) => {
              const name = state?.activeLabel;
              if (typeof name === 'string') onSelectCategory(name);
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="name"
              width={118}
              tick={{ fill: '#334155', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="count" name="Directories" fill={CHART_COLORS.cobalt} radius={[0, 5, 5, 0]} className="cursor-pointer">
              <LabelList dataKey="count" position="right" fill="#475569" fontSize={11} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        className="lg:col-span-5"
        title="Domain Rating vs. monthly visits"
        insight={`${highValueCount} of top 180 sit in the DR 60+ & 100K+ sweet spot`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 14, left: -8, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} />
            <XAxis
              type="number"
              dataKey="dr"
              name="DR"
              domain={[0, 100]}
              tick={{ fill: CHART_COLORS.tick, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="number"
              dataKey="visits"
              name="Monthly visits"
              tickFormatter={(v) => formatCompact(Number(v))}
              tick={{ fill: CHART_COLORS.tick, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <ZAxis range={[30, 30]} />
            <ReferenceLine x={60} stroke={CHART_COLORS.emerald} strokeDasharray="4 4" />
            <ReferenceLine y={100_000} stroke={CHART_COLORS.emerald} strokeDasharray="4 4" />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ strokeDasharray: '3 3' }}
              formatter={(value: unknown, name: unknown) => {
                if (name === 'Monthly visits') return [formatCompact(Number(value)), 'Visits/mo'];
                return [String(value), String(name)];
              }}
              labelFormatter={(_label, payload) => {
                const p = payload?.[0]?.payload as DrScatterPoint | undefined;
                return p ? `${p.name} (${p.category})` : '';
              }}
            />
            <Scatter name="Directories" data={scatterData}>
              {scatterData.map((entry, i) => (
                <Cell
                  key={`${entry.name}-${i}`}
                  fill={entry.dr >= 60 ? CHART_COLORS.emerald : CHART_COLORS.cobalt}
                  fillOpacity={0.68}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        className="lg:col-span-3"
        title="Authority distribution"
        insight="Count of directories in each Ahrefs DR tier"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={drBuckets} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis dataKey="bucket" tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="count" name="Directories" radius={[4, 4, 0, 0]}>
              {drBuckets.map((entry, i) => (
                <Cell
                  key={entry.bucket}
                  fill={i >= 3 ? CHART_COLORS.emerald : i === 2 ? CHART_COLORS.cobalt : CHART_COLORS.slate}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

/* =========================================================
   3. X LAUNCHES 2026 CHARTS
   ========================================================= */
export interface LaunchTimelineRow {
  month: string;
  launches: number;
  withVideo: number;
}

export interface CategoryBreakoutRow {
  category: string;
  medianVsUsual: number;
  count: number;
}

export interface VideoStyleRow {
  format: string;
  medianVsUsual: number;
  count: number;
}

const MONTH_LABELS: Record<string, string> = {
  '01': 'Jan', '02': 'Feb', '03': 'Mar', '04': 'Apr', '05': 'May', '06': 'Jun',
  '07': 'Jul', '08': 'Aug', '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec',
};

function formatMonth(ym: string) {
  const m = ym.slice(5, 7);
  return MONTH_LABELS[m] ?? ym;
}

export function XLaunchesCharts({
  timelineData,
  categoryData,
  videoStyleData,
  onSelectCategory,
}: {
  timelineData: LaunchTimelineRow[];
  categoryData: CategoryBreakoutRow[];
  videoStyleData: VideoStyleRow[];
  onSelectCategory: (cat: string) => void;
}) {
  const topStyle = videoStyleData[0];

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <ChartCard
        className="lg:col-span-5"
        title="2026 launch volume over time"
        insight="Monthly cadence of all launches vs. video launches"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={timelineData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="gradAll" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHART_COLORS.cobalt} stopOpacity={0.22} />
                <stop offset="95%" stopColor={CHART_COLORS.cobalt} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="gradVid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHART_COLORS.sky} stopOpacity={0.26} />
                <stop offset="95%" stopColor={CHART_COLORS.sky} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonth}
              tick={{ fill: CHART_COLORS.tick, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} labelFormatter={(l) => formatMonth(String(l))} />
            <Legend wrapperStyle={{ fontSize: 11.5, paddingTop: 4 }} />
            <Area type="monotone" dataKey="launches" name="All launches" stroke={CHART_COLORS.cobalt} fill="url(#gradAll)" strokeWidth={2} />
            <Area type="monotone" dataKey="withVideo" name="With video" stroke={CHART_COLORS.sky} fill="url(#gradVid)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        className="lg:col-span-4"
        title="Median breakout by category"
        insight="Typical reach multiple vs. usual — click to filter"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={categoryData}
            layout="vertical"
            margin={{ top: 4, right: 36, left: 4, bottom: 0 }}
            onClick={(state) => {
              const name = state?.activeLabel;
              if (typeof name === 'string') onSelectCategory(name);
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="category"
              width={112}
              tick={{ fill: '#334155', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip suffix="× usual" />} />
            <Bar dataKey="medianVsUsual" name="Median reach" radius={[0, 5, 5, 0]} className="cursor-pointer">
              {categoryData.map((entry, idx) => (
                <Cell key={entry.category} fill={idx < 2 ? CHART_COLORS.amber : CHART_COLORS.cobalt} />
              ))}
              <LabelList
                dataKey="medianVsUsual"
                position="right"
                formatter={(v: unknown) => `${Number(v).toFixed(1)}×`}
                fill="#475569"
                fontSize={11}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        className="lg:col-span-3"
        title="Best video styles"
        insight={
          topStyle
            ? `${topStyle.format} leads at ${topStyle.medianVsUsual.toFixed(1)}× median reach`
            : 'Median reach multiple by format'
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={videoStyleData} layout="vertical" margin={{ top: 4, right: 34, left: 4, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
            <XAxis type="number" hide />
            <YAxis
              type="category"
              dataKey="format"
              width={92}
              tick={{ fill: '#334155', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip suffix="× usual" />} />
            <Bar dataKey="medianVsUsual" name="Median reach" fill={CHART_COLORS.emerald} radius={[0, 5, 5, 0]}>
              <LabelList
                dataKey="medianVsUsual"
                position="right"
                formatter={(v: unknown) => `${Number(v).toFixed(1)}×`}
                fill="#475569"
                fontSize={11}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

/* =========================================================
   4. AI LAB ALUMNI CHARTS
   ========================================================= */
export interface AlumniDestinationRow {
  path: string;
  OpenAI: number;
  Anthropic: number;
}

export interface AlumniDepartureYearRow {
  year: string;
  OpenAI: number;
  Anthropic: number;
}

export interface RolePieRow {
  name: string;
  value: number;
  color: string;
}

export function AlumniCharts({
  destinationData,
  departureData,
  roleData,
  totalAlumni,
  onSelectPath,
  onSelectRole,
}: {
  destinationData: AlumniDestinationRow[];
  departureData: AlumniDepartureYearRow[];
  roleData: RolePieRow[];
  totalAlumni: number;
  onSelectPath: (path: string) => void;
  onSelectRole: (role: string) => void;
}) {
  const topYear = [...departureData].sort(
    (a, b) => b.OpenAI + b.Anthropic - (a.OpenAI + a.Anthropic)
  )[0];

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <ChartCard
        className="lg:col-span-5"
        title="Where alumni went next"
        insight="OpenAI vs. Anthropic departures — click a path to filter"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={destinationData}
            margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            onClick={(state) => {
              const name = state?.activeLabel;
              if (typeof name === 'string') onSelectPath(name);
            }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis
              dataKey="path"
              tick={{ fill: '#334155', fontSize: 10.5 }}
              axisLine={false}
              tickLine={false}
              interval={0}
              angle={-15}
              textAnchor="end"
              height={46}
            />
            <YAxis tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11.5, paddingTop: 0 }} />
            <Bar dataKey="OpenAI" fill={CHART_COLORS.sky} radius={[3, 3, 0, 0]} className="cursor-pointer" />
            <Bar dataKey="Anthropic" fill={CHART_COLORS.amber} radius={[3, 3, 0, 0]} className="cursor-pointer" />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        className="lg:col-span-4"
        title="Departures by year"
        insight={
          topYear
            ? `${topYear.year} peaked at ${(topYear.OpenAI + topYear.Anthropic).toLocaleString()} departures`
            : 'Departure wave from 2019 to 2026'
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={departureData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
            <XAxis dataKey="year" tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 11.5, paddingTop: 4 }} />
            <Bar dataKey="OpenAI" stackId="y" fill={CHART_COLORS.sky} />
            <Bar dataKey="Anthropic" stackId="y" fill={CHART_COLORS.amber} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        className="lg:col-span-3"
        title="Former role areas"
        insight="Click a slice to filter by role"
      >
        <DonutWithLegend
          data={roleData}
          centerValue={formatCompact(totalAlumni)}
          centerLabel="alumni"
          onSelect={onSelectRole}
        />
      </ChartCard>
    </div>
  );
}

export { PALETTE_CYCLE };
