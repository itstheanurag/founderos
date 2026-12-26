import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Linkedin } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  IndiaFundingCompany,
  IndiaFundingFounder,
  IndiaFundingRound,
} from '../../types/radar';
import {
  downloadCsv,
  formatCompact,
  formatUsd,
  safeUrl,
  uniqueSorted,
} from '../../utils/format';
import { Badge, type BadgeTone } from '../ui/Badge';
import { DataTable, type TableColumn } from '../ui/DataTable';
import { DossierDrawer, DrawerField } from '../ui/DossierDrawer';
import { Dropdown } from '../ui/Dropdown';
import { FilterBar, StatsBar } from '../ui/TrackerPrimitives';
import { CHART_COLORS, ChartCard } from '../charts/RadarCharts';

type SubView = 'rounds' | 'companies' | 'founders';

const STATUS_TONE: Record<string, BadgeTone> = {
  live: 'emerald',
  acquired: 'sky',
  listed: 'cobalt',
  shut_down: 'rose',
  unknown: 'neutral',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '10px',
  boxShadow: '0 10px 24px -6px rgba(15, 23, 42, 0.16)',
  fontSize: '12px',
  color: '#0f172a',
};

const TREEMAP_COLORS = [
  '#1e3a8a',
  '#1d4ed8',
  '#0f766e',
  '#0369a1',
  '#2563eb',
  '#334155',
  '#475569',
];

interface TreemapContentProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  index?: number;
  name?: string;
  size?: number;
  totalSize: number;
  activeSector: string;
  onSelect: (name: string) => void;
}

function SectorTreemapCell({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  index = 0,
  name = '',
  size = 0,
  totalSize,
  activeSector,
  onSelect,
}: TreemapContentProps) {
  if (width < 4 || height < 4) return null;
  const fill = TREEMAP_COLORS[index % TREEMAP_COLORS.length];
  const isDimmed = activeSector !== 'all' && activeSector !== name;
  const shortName = name
    .replace('Enterprise Tech', 'Enterprise')
    .replace('Consumer Services', 'Consumer')
    .replace('Health Tech', 'Health')
    .replace('Advanced Hardware & Technology', 'Hardware');
  const pct = totalSize > 0 ? Math.round((size / totalSize) * 100) : 0;
  const showName = width > 42 && height > 24;
  const showVal = width > 48 && height > 40;
  const showPct = width > 92 && height > 58;
  const maxChars = Math.max(3, Math.floor((width - 14) / 6.6));
  const label =
    shortName.length > maxChars ? `${shortName.slice(0, maxChars - 1)}…` : shortName;
  return (
    <g
      onClick={() => name && onSelect(name)}
      className="cursor-pointer transition-opacity duration-150 hover:opacity-90"
      style={{ opacity: isDimmed ? 0.42 : 1 }}
    >
      <rect
        x={x + 2}
        y={y + 2}
        width={Math.max(0, width - 4)}
        height={Math.max(0, height - 4)}
        rx={8}
        fill={fill}
        stroke={activeSector === name ? '#0f172a' : 'rgba(255,255,255,0.2)'}
        strokeWidth={activeSector === name ? 2 : 1}
      />
      {showName ? (
        <text
          x={x + 12}
          y={y + 22}
          fill="#ffffff"
          fontSize={width > 120 ? 13 : 11}
          fontWeight={700}
        >
          {label}
        </text>
      ) : null}
      {showVal ? (
        <text
          x={x + 12}
          y={y + 39}
          fill="rgba(255,255,255,0.86)"
          fontSize={11}
          fontWeight={500}
        >
          {formatUsd(size * 1_000_000)}
          {showPct ? ` · ${pct}%` : ''}
        </text>
      ) : null}
    </g>
  );
}

export function IndiaFundingTracker() {
  const [subView, setSubView] = useState<SubView>('rounds');
  const [rounds, setRounds] = useState<IndiaFundingRound[] | null>(null);
  const [companies, setCompanies] = useState<IndiaFundingCompany[] | null>(null);
  const [founders, setFounders] = useState<IndiaFundingFounder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [sectorFilter, setSectorFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stillThereOnly, setStillThereOnly] = useState(false);

  // Drawers
  const [selectedRound, setSelectedRound] = useState<IndiaFundingRound | null>(null);
  const [selectedCompany, setSelectedCompany] = useState<IndiaFundingCompany | null>(null);
  const [selectedFounder, setSelectedFounder] = useState<IndiaFundingFounder | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError(null);
      window.mindcase?.start?.();
      try {
        if (subView === 'rounds' && rounds === null) {
          const res = await fetch('/data/india-funding-rounds.json');
          if (!res.ok) throw new Error('Failed to load India Funding Rounds');
          const data = (await res.json()) as IndiaFundingRound[];
          if (!cancelled) {
            setRounds(data);
            window.mindcase?.finish?.();
          }
        } else if (subView === 'companies' && companies === null) {
          const res = await fetch('/data/india-funding-companies.json');
          if (!res.ok) throw new Error('Failed to load India Funding Companies');
          const data = (await res.json()) as IndiaFundingCompany[];
          if (!cancelled) {
            setCompanies(data);
            window.mindcase?.finish?.();
          }
        } else if (subView === 'founders' && founders === null) {
          const res = await fetch('/data/india-funding-founders.json');
          if (!res.ok) throw new Error('Failed to load India Funding Founders');
          const data = (await res.json()) as IndiaFundingFounder[];
          if (!cancelled) {
            setFounders(data);
            window.mindcase?.finish?.();
          }
        } else {
          window.mindcase?.finish?.();
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load data');
        }
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [subView, rounds, companies, founders]);

  // Reset filters when switching sub-views
  const switchView = (next: SubView) => {
    setSubView(next);
    setQuery('');
    setSectorFilter('all');
    setStageFilter('all');
    setStatusFilter('all');
    setStillThereOnly(false);
  };

  /* ---- Rounds derived data ---- */
  const roundSectors = useMemo(
    () => uniqueSorted((rounds ?? []).map((r) => r.sector)),
    [rounds]
  );
  const roundStages = useMemo(
    () => uniqueSorted((rounds ?? []).map((r) => r.stage)),
    [rounds]
  );
  const filteredRounds = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    return (rounds ?? []).filter((r) => {
      if (sectorFilter !== 'all' && r.sector !== sectorFilter) return false;
      if (stageFilter !== 'all' && r.stage !== stageFilter) return false;
      if (words.length > 0) {
        const hay = [
          r.company,
          r.sector ?? '',
          r.stage ?? '',
          ...r.leadInvestors,
          ...r.investors,
        ]
          .join(' ')
          .toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }, [rounds, deferredQuery, sectorFilter, stageFilter]);

  const roundTimeline = useMemo(() => {
    const map = new Map<string, { month: string; capitalM: number; count: number }>();
    for (const r of rounds ?? []) {
      const m = r.date?.slice(0, 7);
      if (!m) continue;
      const entry = map.get(m) ?? { month: m, capitalM: 0, count: 0 };
      entry.capitalM += (r.amountUsd ?? 0) / 1_000_000;
      entry.count += 1;
      map.set(m, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-18)
      .map((d) => ({ ...d, capitalM: Math.round(d.capitalM) }));
  }, [rounds]);

  const roundBySector = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of rounds ?? []) {
      if (!r.sector || !r.amountUsd) continue;
      map.set(r.sector, (map.get(r.sector) ?? 0) + r.amountUsd);
    }
    return Array.from(map.entries())
      .map(([name, usd]) => ({ name, size: Math.round(usd / 1_000_000) }))
      .filter((d) => d.size > 0)
      .sort((a, b) => b.size - a.size)
      .slice(0, 7);
  }, [rounds]);

  const roundSizeBuckets = useMemo(() => {
    const buckets = [
      { bucket: '<$1M', min: 0, max: 1_000_000, count: 0 },
      { bucket: '$1–5M', min: 1_000_000, max: 5_000_000, count: 0 },
      { bucket: '$5–15M', min: 5_000_000, max: 15_000_000, count: 0 },
      { bucket: '$15–50M', min: 15_000_000, max: 50_000_000, count: 0 },
      { bucket: '$50M+', min: 50_000_000, max: Infinity, count: 0 },
    ];
    for (const r of rounds ?? []) {
      if (r.amountUsd === null || r.amountUsd <= 0) continue;
      const b = buckets.find((x) => r.amountUsd! >= x.min && r.amountUsd! < x.max);
      if (b) b.count += 1;
    }
    return buckets.map(({ bucket, count }) => ({ bucket, count }));
  }, [rounds]);

  const roundColumns = useMemo<TableColumn<IndiaFundingRound>[]>(
    () => [
      {
        key: 'company',
        header: 'Company',
        sortValue: (r) => r.company,
        render: (r) => <span className="font-semibold text-[#0f172a]">{r.company}</span>,
      },
      {
        key: 'date',
        header: 'Month',
        sortValue: (r) => r.date ?? '',
        render: (r) => <span className="tabular-nums text-xs text-[#475569]">{r.date ?? '—'}</span>,
      },
      {
        key: 'stage',
        header: 'Stage',
        sortValue: (r) => r.stage ?? '',
        render: (r) => <Badge tone="cobalt">{r.stage ?? 'Unknown'}</Badge>,
      },
      {
        key: 'sector',
        header: 'Sector',
        sortValue: (r) => r.sector ?? '',
        render: (r) => <span className="text-xs text-[#475569]">{r.sector ?? '—'}</span>,
      },
      {
        key: 'amount',
        header: 'Amount (USD)',
        align: 'right',
        sortValue: (r) => r.amountUsd ?? -1,
        render: (r) => (
          <span className="tabular-nums font-semibold text-[#047857]">
            {formatUsd(r.amountUsd)}
          </span>
        ),
      },
      {
        key: 'investors',
        header: 'Investors',
        render: (r) => {
          const all = r.leadInvestors.length > 0 ? r.leadInvestors : r.investors;
          return (
            <span className="line-clamp-1 max-w-[260px] text-xs text-[#475569]">
              {all.length > 0 ? all.join(', ') : '—'}
            </span>
          );
        },
      },
    ],
    []
  );

  /* ---- Companies derived data ---- */
  const companySectors = useMemo(
    () => uniqueSorted((companies ?? []).map((c) => c.sector)),
    [companies]
  );
  const companyStatuses = useMemo(
    () => uniqueSorted((companies ?? []).map((c) => c.status)),
    [companies]
  );
  const filteredCompanies = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    return (companies ?? []).filter((c) => {
      if (sectorFilter !== 'all' && c.sector !== sectorFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (words.length > 0) {
        const hay = [
          c.company,
          c.sector ?? '',
          c.subSector ?? '',
          c.website ?? '',
          c.acquirer ?? '',
          ...c.founders,
          ...c.allInvestors,
        ]
          .join(' ')
          .toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }, [companies, deferredQuery, sectorFilter, statusFilter]);

  const companyColumns = useMemo<TableColumn<IndiaFundingCompany>[]>(
    () => [
      {
        key: 'company',
        header: 'Company',
        sortValue: (r) => r.company,
        render: (r) => (
          <div>
            <div className="font-semibold text-[#0f172a]">{r.company}</div>
            <div className="text-[11px] text-[#64748b]">{r.website ?? r.hqCountry ?? '—'}</div>
          </div>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        sortValue: (r) => r.status ?? '',
        render: (r) => (
          <Badge tone={STATUS_TONE[r.status ?? ''] ?? 'neutral'}>
            {(r.status ?? 'unknown').replace('_', ' ')}
          </Badge>
        ),
      },
      {
        key: 'sector',
        header: 'Sector',
        sortValue: (r) => r.sector ?? '',
        render: (r) => <span className="text-xs text-[#475569]">{r.sector ?? '—'}</span>,
      },
      {
        key: 'rounds',
        header: 'Rounds',
        align: 'right',
        sortValue: (r) => r.rounds ?? -1,
        render: (r) => <span className="tabular-nums text-xs text-[#475569]">{r.rounds ?? '—'}</span>,
      },
      {
        key: 'total',
        header: 'Total raised',
        align: 'right',
        sortValue: (r) => r.totalRaisedUsd ?? -1,
        render: (r) => (
          <span className="tabular-nums font-semibold text-[#047857]">
            {formatUsd(r.totalRaisedUsd)}
          </span>
        ),
      },
      {
        key: 'last',
        header: 'Last round',
        sortValue: (r) => r.lastRoundDate ?? '',
        render: (r) => (
          <span className="tabular-nums text-xs text-[#475569]">
            {r.lastRoundDate ?? '—'}
            {r.lastRoundStage ? ` · ${r.lastRoundStage}` : ''}
          </span>
        ),
      },
    ],
    []
  );

  /* ---- Founders derived data ---- */
  const filteredFounders = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    return (founders ?? []).filter((f) => {
      if (stillThereOnly && f.stillAtCompany !== true) return false;
      if (words.length > 0) {
        const hay = [
          f.founder,
          f.company,
          f.nowCompany ?? '',
          f.education ?? '',
          f.headline ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }, [founders, deferredQuery, stillThereOnly]);

  const founderColumns = useMemo<TableColumn<IndiaFundingFounder>[]>(
    () => [
      {
        key: 'founder',
        header: 'Founder',
        sortValue: (r) => r.founder,
        render: (r) => (
          <div>
            <div className="font-semibold text-[#0f172a]">{r.founder}</div>
            <div className="text-[11px] text-[#64748b]">{r.titleAtCompany ?? 'Founder'}</div>
          </div>
        ),
      },
      {
        key: 'company',
        header: 'Startup',
        sortValue: (r) => r.company,
        render: (r) => <span className="font-medium text-[#0f172a]">{r.company}</span>,
      },
      {
        key: 'status',
        header: 'Still there?',
        sortValue: (r) => (r.stillAtCompany === null ? -1 : r.stillAtCompany ? 1 : 0),
        render: (r) =>
          r.stillAtCompany === true ? (
            <Badge tone="emerald">Active</Badge>
          ) : r.stillAtCompany === false ? (
            <Badge tone="amber">Moved on</Badge>
          ) : (
            <Badge tone="neutral">Unknown</Badge>
          ),
      },
      {
        key: 'now',
        header: 'Now at',
        sortValue: (r) => r.nowCompany ?? '',
        render: (r) => <span className="text-xs text-[#475569]">{r.nowCompany ?? '—'}</span>,
      },
      {
        key: 'followers',
        header: 'Followers',
        align: 'right',
        sortValue: (r) => r.linkedinFollowers ?? -1,
        render: (r) => (
          <span className="tabular-nums text-xs font-medium text-[#475569]">
            {formatCompact(r.linkedinFollowers)}
          </span>
        ),
      },
      {
        key: 'linkedin',
        header: 'LinkedIn',
        align: 'center',
        render: (r) =>
          safeUrl(r.linkedinUrl) ? (
            <a
              href={safeUrl(r.linkedinUrl)!}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
            >
              <Linkedin className="h-3.5 w-3.5" />
              Profile
            </a>
          ) : (
            <span className="text-xs text-[#64748b]">—</span>
          ),
      },
    ],
    []
  );

  const stats = useMemo(() => {
    if (subView === 'companies' && companies) {
      const total = companies.length;
      const acquired = companies.filter((c) => c.status === 'acquired').length;
      const listed = companies.filter((c) => c.status === 'listed').length;
      const totalUsd = companies.reduce((s, c) => s + (c.totalRaisedUsd ?? 0), 0);
      return [
        { label: 'Funded startups', value: total.toLocaleString(), detail: 'India Funding index' },
        { label: 'Total capital', value: formatUsd(totalUsd), detail: 'Cumulative raised', tone: 'green' as const },
        { label: 'Acquired', value: acquired.toLocaleString(), detail: 'M&A exits', tone: 'blue' as const },
        { label: 'Listed', value: listed.toLocaleString(), detail: 'Public companies', tone: 'amber' as const },
      ];
    }
    if (subView === 'founders' && founders) {
      const total = founders.length;
      const active = founders.filter((f) => f.stillAtCompany === true).length;
      const left = founders.filter((f) => f.stillAtCompany === false).length;
      const linked = founders.filter((f) => Boolean(f.linkedinUrl)).length;
      return [
        { label: 'Founders indexed', value: total.toLocaleString(), detail: 'Verified LinkedIn graph' },
        { label: 'Still at startup', value: active.toLocaleString(), detail: 'Active operators', tone: 'green' as const },
        { label: 'Moved on', value: left.toLocaleString(), detail: 'Alumni founders', tone: 'amber' as const },
        { label: 'With LinkedIn', value: linked.toLocaleString(), detail: 'Direct outreach ready', tone: 'blue' as const },
      ];
    }
    const list = rounds ?? [];
    const totalUsd = list.reduce((s, r) => s + (r.amountUsd ?? 0), 0);
    const disclosed = list.filter((r) => r.amountUsd !== null && r.amountUsd > 0);
    const avgUsd = disclosed.length ? totalUsd / disclosed.length : 0;
    return [
      { label: 'Rounds tracked', value: list.length.toLocaleString(), detail: 'Latest Indian VC deals' },
      { label: 'Capital deployed', value: formatUsd(totalUsd), detail: 'Disclosed round volume', tone: 'green' as const },
      { label: 'Average round', value: formatUsd(avgUsd), detail: `${disclosed.length.toLocaleString()} disclosed`, tone: 'blue' as const },
      { label: 'Active sectors', value: String(roundSectors.length), detail: 'Across India tech' },
    ];
  }, [subView, rounds, companies, founders, roundSectors.length]);

  const handleExport = () => {
    if (subView === 'rounds') {
      downloadCsv(
        'india-funding-rounds.csv',
        ['Company', 'Month', 'Stage', 'Sector', 'Amount (USD)', 'Lead Investors', 'Investors'],
        filteredRounds.map((r) => [
          r.company, r.date, r.stage, r.sector, r.amountUsd,
          r.leadInvestors.join('; '), r.investors.join('; '),
        ])
      );
    } else if (subView === 'companies') {
      downloadCsv(
        'india-funding-companies.csv',
        ['Company', 'Status', 'Sector', 'Sub-sector', 'Rounds', 'Total Raised (USD)', 'Last Round Date', 'Last Round Stage', 'Website'],
        filteredCompanies.map((c) => [
          c.company, c.status, c.sector, c.subSector, c.rounds, c.totalRaisedUsd,
          c.lastRoundDate, c.lastRoundStage, c.website,
        ])
      );
    } else {
      downloadCsv(
        'india-funding-founders.csv',
        ['Founder', 'Startup', 'Title', 'Still At Company', 'Now Company', 'Followers', 'LinkedIn URL'],
        filteredFounders.map((f) => [
          f.founder, f.company, f.titleAtCompany, f.stillAtCompany, f.nowCompany,
          f.linkedinFollowers, f.linkedinUrl,
        ])
      );
    }
  };

  const resetFilters = () => {
    setQuery('');
    setSectorFilter('all');
    setStageFilter('all');
    setStatusFilter('all');
    setStillThereOnly(false);
  };

  const isLoading =
    (subView === 'rounds' && rounds === null) ||
    (subView === 'companies' && companies === null) ||
    (subView === 'founders' && founders === null);

  return (
    <div className="space-y-6">
      {/* Sub-view pill bar: Rounds / Companies / Founders */}
      <div className="inline-flex rounded-xl border border-[#e2e8f0] bg-white p-1">
        {(
          [
            { id: 'rounds', label: 'Funding rounds' },
            { id: 'companies', label: 'Funded companies' },
            { id: 'founders', label: 'Founders' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => switchView(item.id)}
            className={`cursor-pointer rounded-[9px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
              subView === item.id
                ? 'bg-[#eff6ff] text-[#1d4ed8]'
                : 'text-[#64748b] hover:text-[#0f172a]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="sheet px-6 py-10 text-center text-sm text-[#be123c]">{error}</div>
      ) : isLoading ? (
        <div className="sheet px-6 py-16 text-center text-sm text-[#475569]">
          Loading {subView}…
        </div>
      ) : (
        <>
          <StatsBar items={stats} />

          {subView === 'rounds' ? (
            <div className="grid gap-4 lg:grid-cols-12">
              <ChartCard
                className="lg:col-span-5"
                title="Capital raised by month"
                insight="Disclosed Indian venture funding (USD billions)"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={roundTimeline} margin={{ top: 8, right: 10, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="gradCap" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLORS.emerald} stopOpacity={0.25} />
                        <stop offset="95%" stopColor={CHART_COLORS.emerald} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: CHART_COLORS.tick, fontSize: 10.5 }} axisLine={false} tickLine={false} />
                    <YAxis
                      width={48}
                      tickFormatter={(v) => (Number(v) === 0 ? '$0' : `$${(Number(v) / 1000).toFixed(1)}B`)}
                      tick={{ fill: CHART_COLORS.tick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(v: unknown) => [formatUsd(Number(v) * 1_000_000), 'Raised']}
                    />
                    <Area type="monotone" dataKey="capitalM" name="Capital" stroke={CHART_COLORS.emerald} fill="url(#gradCap)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                className="lg:col-span-4"
                title="Sector capital share"
                insight="Tile size shows total raised — click any sector to filter"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                    data={roundBySector}
                    dataKey="size"
                    nameKey="name"
                    isAnimationActive={false}
                    content={
                      <SectorTreemapCell
                        totalSize={roundBySector.reduce((s, d) => s + d.size, 0)}
                        activeSector={sectorFilter}
                        onSelect={(name) =>
                          setSectorFilter((prev) => (prev === name ? 'all' : name))
                        }
                      />
                    }
                  >
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(v: unknown) => [formatUsd(Number(v) * 1_000_000), 'Capital raised']}
                    />
                  </Treemap>
                </ResponsiveContainer>
              </ChartCard>

              <ChartCard
                className="lg:col-span-3"
                title="Round size distribution"
                insight="Disclosed Indian VC checks by deal size"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={roundSizeBuckets} margin={{ top: 18, right: 6, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
                    <XAxis dataKey="bucket" tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                      formatter={(v: unknown) => [`${Number(v).toLocaleString()} rounds`, 'Count']}
                    />
                    <Bar dataKey="count" name="Rounds" radius={[5, 5, 0, 0]}>
                      {roundSizeBuckets.map((entry, i) => (
                        <Cell
                          key={entry.bucket}
                          fill={i >= 3 ? CHART_COLORS.emerald : i === 2 ? CHART_COLORS.cobalt : CHART_COLORS.sky}
                        />
                      ))}
                      <LabelList dataKey="count" position="top" fill="#334155" fontSize={11} fontWeight={600} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </ChartCard>
            </div>
          ) : null}

          <FilterBar
            query={query}
            onQueryChange={setQuery}
            placeholder={
              subView === 'rounds'
                ? 'Search company, sector, stage, or investor…'
                : subView === 'companies'
                ? 'Search startup, sector, website, or founder…'
                : 'Search founder, startup, education, or current role…'
            }
            controls={
              <>
                {subView === 'rounds' ? (
                  <>
                    <Dropdown
                      ariaLabel="Filter by sector"
                      value={sectorFilter}
                      onChange={setSectorFilter}
                      options={[
                        { value: 'all', label: 'All sectors' },
                        ...roundSectors.map((s) => ({ value: s, label: s })),
                      ]}
                    />
                    <Dropdown
                      ariaLabel="Filter by stage"
                      value={stageFilter}
                      onChange={setStageFilter}
                      options={[
                        { value: 'all', label: 'All stages' },
                        ...roundStages.map((s) => ({ value: s, label: s })),
                      ]}
                    />
                  </>
                ) : null}
                {subView === 'companies' ? (
                  <>
                    <Dropdown
                      ariaLabel="Filter by sector"
                      value={sectorFilter}
                      onChange={setSectorFilter}
                      options={[
                        { value: 'all', label: 'All sectors' },
                        ...companySectors.map((s) => ({ value: s, label: s })),
                      ]}
                    />
                    <Dropdown
                      ariaLabel="Filter by status"
                      value={statusFilter}
                      onChange={setStatusFilter}
                      options={[
                        { value: 'all', label: 'Any status' },
                        ...companyStatuses.map((s) => ({ value: s, label: s.replace('_', ' ') })),
                      ]}
                    />
                  </>
                ) : null}
              </>
            }
            toggles={
              subView === 'founders' ? (
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569]">
                  <input
                    type="checkbox"
                    checked={stillThereOnly}
                    onChange={(e) => setStillThereOnly(e.target.checked)}
                    className="h-3.5 w-3.5 accent-[#1d4ed8]"
                  />
                  Still at startup only
                </label>
              ) : undefined
            }
            sortControl={<span className="text-xs text-[#64748b]">Click column headers to sort</span>}
            showing={
              subView === 'rounds'
                ? filteredRounds.length
                : subView === 'companies'
                ? filteredCompanies.length
                : filteredFounders.length
            }
            total={
              subView === 'rounds'
                ? (rounds ?? []).length
                : subView === 'companies'
                ? (companies ?? []).length
                : (founders ?? []).length
            }
            hasActiveFilters={
              query !== '' ||
              sectorFilter !== 'all' ||
              stageFilter !== 'all' ||
              statusFilter !== 'all' ||
              stillThereOnly
            }
            onReset={resetFilters}
            onExport={handleExport}
          />

          {subView === 'rounds' ? (
            <DataTable
              rows={filteredRounds}
              columns={roundColumns}
              getRowKey={(r) => r.roundId}
              onRowClick={setSelectedRound}
              emptyMessage="No funding rounds match these filters."
              onResetFilters={resetFilters}
            />
          ) : subView === 'companies' ? (
            <DataTable
              rows={filteredCompanies}
              columns={companyColumns}
              getRowKey={(c) => c.companyId}
              onRowClick={setSelectedCompany}
              emptyMessage="No funded companies match these filters."
              onResetFilters={resetFilters}
            />
          ) : (
            <DataTable
              rows={filteredFounders}
              columns={founderColumns}
              getRowKey={(f) => f.founderId}
              onRowClick={setSelectedFounder}
              emptyMessage="No founders match these filters."
              onResetFilters={resetFilters}
            />
          )}
        </>
      )}

      {/* Round Drawer */}
      <DossierDrawer
        open={Boolean(selectedRound)}
        onClose={() => setSelectedRound(null)}
        eyebrow={selectedRound ? `${selectedRound.date ?? ''} — ${selectedRound.stage ?? 'Round'}` : undefined}
        title={selectedRound?.company ?? ''}
        subtitle={selectedRound?.sector ?? undefined}
      >
        {selectedRound ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <DrawerField label="Amount raised">
                <span className="tabular-nums font-bold text-[#047857]">
                  {formatUsd(selectedRound.amountUsd)}
                </span>
              </DrawerField>
              <DrawerField label="Stage">{selectedRound.stage ?? '—'}</DrawerField>
              <DrawerField label="Month">{selectedRound.date ?? '—'}</DrawerField>
              <DrawerField label="Sector">{selectedRound.sector ?? '—'}</DrawerField>
            </div>
            <DrawerField label="Lead investors">
              {selectedRound.leadInvestors.length > 0 ? selectedRound.leadInvestors.join(', ') : 'None listed'}
            </DrawerField>
            <DrawerField label="All investors">
              {selectedRound.investors.length > 0 ? selectedRound.investors.join(', ') : 'None listed'}
            </DrawerField>
          </div>
        ) : null}
      </DossierDrawer>

      {/* Company Drawer */}
      <DossierDrawer
        open={Boolean(selectedCompany)}
        onClose={() => setSelectedCompany(null)}
        eyebrow={selectedCompany?.sector ?? 'Indian Startup'}
        title={selectedCompany?.company ?? ''}
        subtitle={selectedCompany?.website ?? undefined}
        footer={
          selectedCompany ? (
            <div className="flex flex-wrap gap-2">
              {safeUrl(
                selectedCompany.website?.startsWith('http')
                  ? selectedCompany.website
                  : selectedCompany.website
                  ? `https://${selectedCompany.website}`
                  : null
              ) ? (
                <a
                  href={
                    selectedCompany.website!.startsWith('http')
                      ? selectedCompany.website!
                      : `https://${selectedCompany.website!}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary"
                >
                  Open website
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
              {safeUrl(selectedCompany.companyLinkedin) ? (
                <a
                  href={safeUrl(selectedCompany.companyLinkedin)!}
                  target="_blank"
                  rel="noreferrer"
                  className="btn"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                </a>
              ) : null}
            </div>
          ) : null
        }
      >
        {selectedCompany ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge tone={STATUS_TONE[selectedCompany.status ?? ''] ?? 'neutral'}>
                {(selectedCompany.status ?? 'unknown').replace('_', ' ')}
              </Badge>
              {selectedCompany.acquirer ? (
                <Badge tone="sky">Acquired by {selectedCompany.acquirer}</Badge>
              ) : null}
            </div>
            {selectedCompany.description ? (
              <p className="text-sm leading-relaxed text-[#475569]">
                {selectedCompany.description}
              </p>
            ) : null}
            <div className="grid grid-cols-2 gap-4">
              <DrawerField label="Total raised">
                <span className="tabular-nums font-bold text-[#047857]">
                  {formatUsd(selectedCompany.totalRaisedUsd)}
                </span>
              </DrawerField>
              <DrawerField label="Rounds">{selectedCompany.rounds ?? '—'}</DrawerField>
              <DrawerField label="First round">{selectedCompany.firstRoundDate ?? '—'}</DrawerField>
              <DrawerField label="Last round">
                {selectedCompany.lastRoundDate ?? '—'}
                {selectedCompany.lastRoundStage ? ` (${selectedCompany.lastRoundStage})` : ''}
              </DrawerField>
            </div>
            <DrawerField label="Founders">
              {selectedCompany.founders.length > 0 ? selectedCompany.founders.join(', ') : '—'}
            </DrawerField>
            <DrawerField label="Investors">
              {selectedCompany.allInvestors.length > 0 ? selectedCompany.allInvestors.join(', ') : '—'}
            </DrawerField>
          </div>
        ) : null}
      </DossierDrawer>

      {/* Founder Drawer */}
      <DossierDrawer
        open={Boolean(selectedFounder)}
        onClose={() => setSelectedFounder(null)}
        eyebrow={selectedFounder?.company ?? 'Founder'}
        title={selectedFounder?.founder ?? ''}
        subtitle={selectedFounder?.headline ?? undefined}
        footer={
          safeUrl(selectedFounder?.linkedinUrl) ? (
            <a
              href={safeUrl(selectedFounder?.linkedinUrl)!}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              <Linkedin className="h-3.5 w-3.5" />
              Open LinkedIn
            </a>
          ) : null
        }
      >
        {selectedFounder ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <DrawerField label="Startup">{selectedFounder.company}</DrawerField>
              <DrawerField label="Title">{selectedFounder.titleAtCompany ?? '—'}</DrawerField>
              <DrawerField label="Started">{selectedFounder.startedAtCompany ?? '—'}</DrawerField>
              <DrawerField label="Left">{selectedFounder.leftCompany ?? 'Still active'}</DrawerField>
              <DrawerField label="Now at">{selectedFounder.nowCompany ?? '—'}</DrawerField>
              <DrawerField label="Followers">
                <span className="tabular-nums">{formatCompact(selectedFounder.linkedinFollowers)}</span>
              </DrawerField>
            </div>
            {selectedFounder.education ? (
              <DrawerField label="Education">{selectedFounder.education}</DrawerField>
            ) : null}
          </div>
        ) : null}
      </DossierDrawer>
    </div>
  );
}
