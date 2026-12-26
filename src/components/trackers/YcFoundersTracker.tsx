import { useDeferredValue, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Linkedin, Mail } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from 'recharts';
import type { YcFounder } from '../../types/radar';
import {
  downloadCsv,
  safeUrl,
  uniqueSorted,
} from '../../utils/format';
import { Badge, type BadgeTone } from '../ui/Badge';
import { DataTable, type TableColumn } from '../ui/DataTable';
import { DossierDrawer, DrawerField } from '../ui/DossierDrawer';
import { Dropdown } from '../ui/Dropdown';
import { FilterBar, StatsBar } from '../ui/TrackerPrimitives';
import { CHART_COLORS, ChartCard } from '../charts/RadarCharts';

interface YcFoundersTrackerProps {
  data: YcFounder[];
}

const STATUS_TONE: Record<string, BadgeTone> = {
  Active: 'emerald',
  Acquired: 'sky',
  Public: 'cobalt',
  Inactive: 'rose',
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
  '#ea580c',
  '#1d4ed8',
  '#0f766e',
  '#0369a1',
  '#4338ca',
  '#047857',
  '#6d28d9',
  '#475569',
];

function IndustryCell({
  x = 0,
  y = 0,
  width = 0,
  height = 0,
  index = 0,
  name = '',
  size = 0,
  onSelect,
}: {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  index?: number;
  name?: string;
  size?: number;
  onSelect: (name: string) => void;
}) {
  if (width < 4 || height < 4) return null;
  const fill = TREEMAP_COLORS[index % TREEMAP_COLORS.length];
  const showName = width > 34 && height > 22;
  const showVal = width > 42 && height > 38;
  const maxChars = Math.max(2, Math.floor((width - 12) / 6.2));
  const label = name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name;
  return (
    <g onClick={() => name && onSelect(name)} className="cursor-pointer">
      <rect
        x={x + 1.5}
        y={y + 1.5}
        width={Math.max(0, width - 3)}
        height={Math.max(0, height - 3)}
        rx={6}
        fill={fill}
        stroke="#ffffff"
        strokeWidth={1}
      />
      {showName ? (
        <text x={x + 8} y={y + 18} fill="#ffffff" fontSize={width > 110 ? 12 : 10.5} fontWeight={600}>
          {label}
        </text>
      ) : null}
      {showVal ? (
        <text x={x + 8} y={y + 33} fill="rgba(255,255,255,0.88)" fontSize={10} fontWeight={500}>
          {size.toLocaleString()}
        </text>
      ) : null}
    </g>
  );
}

export function YcFoundersTracker({ data }: YcFoundersTrackerProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [batchFilter, setBatchFilter] = useState('all');
  const [industryFilter, setIndustryFilter] = useState('all');
  const [countryFilter, setCountryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [emailOnly, setEmailOnly] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [selected, setSelected] = useState<YcFounder | null>(null);

  const batches = useMemo(() => uniqueSorted(data.map((d) => d.companyBatch)), [data]);
  const countries = useMemo(() => uniqueSorted(data.map((d) => d.companyCountry)), [data]);
  const statuses = useMemo(() => uniqueSorted(data.map((d) => d.companyYcdcStatus)), [data]);
  const industries = useMemo(() => {
    const set = new Set<string>();
    for (const row of data) {
      for (const ind of row.ycParentIndustries ?? []) {
        if (ind) set.add(ind);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data]);

  const stats = useMemo(() => {
    const total = data.length;
    const withEmail = data.filter((d) => Boolean(d.email)).length;
    const active = data.filter((d) => d.companyYcdcStatus === 'Active').length;
    const usCount = data.filter((d) => d.companyCountry === 'US').length;
    return [
      { label: 'YC founders', value: total.toLocaleString(), detail: '2020 to Fall 2026' },
      {
        label: 'With work email',
        value: withEmail.toLocaleString(),
        detail: total ? `${Math.round((withEmail / total) * 100)}% reachable` : '—',
        tone: 'green' as const,
      },
      {
        label: 'Active startups',
        value: active.toLocaleString(),
        detail: `${countries.length} countries represented`,
        tone: 'blue' as const,
      },
      {
        label: 'US-based share',
        value: total ? `${Math.round((usCount / total) * 100)}%` : '0%',
        detail: `${usCount.toLocaleString()} founders in US`,
        tone: 'amber' as const,
      },
    ];
  }, [data, countries.length]);

  const batchChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of data) {
      if (!d.companyBatch) continue;
      map.set(d.companyBatch, (map.get(d.companyBatch) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([batch, count]) => ({ batch, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [data]);

  const industryChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of data) {
      for (const ind of d.ycParentIndustries ?? []) {
        if (!ind) continue;
        map.set(ind, (map.get(ind) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, size]) => ({ name, size }))
      .sort((a, b) => b.size - a.size)
      .slice(0, 6);
  }, [data]);

  const countryChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of data) {
      if (!d.companyCountry) continue;
      map.set(d.companyCountry, (map.get(d.companyCountry) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [data]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    return data.filter((row) => {
      if (batchFilter !== 'all' && row.companyBatch !== batchFilter) return false;
      if (countryFilter !== 'all' && row.companyCountry !== countryFilter) return false;
      if (statusFilter !== 'all' && row.companyYcdcStatus !== statusFilter) return false;
      if (industryFilter !== 'all' && !(row.ycParentIndustries ?? []).includes(industryFilter)) {
        return false;
      }
      if (emailOnly && !row.email) return false;
      if (words.length > 0) {
        const hay = [
          row.fullName,
          row.currentCompany ?? '',
          row.companyOneLiner ?? '',
          row.email ?? '',
          row.companyLocation ?? '',
          row.companyBatch ?? '',
          ...(row.ycParentIndustries ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }, [data, deferredQuery, batchFilter, industryFilter, countryFilter, statusFilter, emailOnly]);

  const copyEmail = async (e: React.MouseEvent, row: YcFounder) => {
    e.stopPropagation();
    if (!row.email) return;
    try {
      await navigator.clipboard.writeText(row.email);
      setCopiedSlug(row.urlSlug);
      window.setTimeout(() => setCopiedSlug(null), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const columns = useMemo<TableColumn<YcFounder>[]>(
    () => [
      {
        key: 'name',
        header: 'Founder',
        sortValue: (r) => r.fullName,
        render: (r) => (
          <div>
            <div className="font-semibold text-[#0f172a]">{r.fullName}</div>
            <div className="text-[11px] text-[#64748b]">{r.title ?? 'Founder'}</div>
          </div>
        ),
      },
      {
        key: 'company',
        header: 'Company',
        sortValue: (r) => r.currentCompany ?? '',
        render: (r) => (
          <div className="max-w-[260px]">
            <div className="font-semibold text-[#0f172a]">{r.currentCompany ?? '—'}</div>
            <div className="line-clamp-1 text-[11px] text-[#64748b]">
              {r.companyOneLiner ?? '—'}
            </div>
          </div>
        ),
      },
      {
        key: 'batch',
        header: 'Batch',
        sortValue: (r) => r.companyBatch ?? '',
        render: (r) => <Badge tone="amber">{r.companyBatch ?? '—'}</Badge>,
      },
      {
        key: 'industry',
        header: 'Industry',
        sortValue: (r) => (r.ycParentIndustries ?? [])[0] ?? '',
        render: (r) => (
          <span className="text-xs text-[#475569]">
            {(r.ycParentIndustries ?? []).slice(0, 2).join(', ') || '—'}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        sortValue: (r) => r.companyYcdcStatus ?? '',
        render: (r) => (
          <Badge tone={STATUS_TONE[r.companyYcdcStatus ?? ''] ?? 'neutral'}>
            {r.companyYcdcStatus ?? 'Unknown'}
          </Badge>
        ),
      },
      {
        key: 'country',
        header: 'Location',
        sortValue: (r) => r.companyCountry ?? '',
        render: (r) => (
          <span className="text-xs text-[#475569]">
            {r.companyLocation ?? r.companyCountry ?? '—'}
          </span>
        ),
      },
      {
        key: 'email',
        header: 'Email',
        sortValue: (r) => r.email ?? 'zz',
        render: (r) =>
          r.email ? (
            <button
              type="button"
              onClick={(e) => copyEmail(e, r)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#e2e8f0] bg-[#f8f9fb] px-2 py-1 text-[11.5px] font-medium text-[#0f172a] hover:border-[#1d4ed8] hover:text-[#1d4ed8]"
              title="Copy email"
            >
              {copiedSlug === r.urlSlug ? (
                <>
                  <Check className="h-3 w-3 text-[#047857]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#64748b]" />
                  <span className="max-w-[160px] truncate">{r.email}</span>
                </>
              )}
            </button>
          ) : (
            <span className="text-xs text-[#64748b]">—</span>
          ),
      },
    ],
    [copiedSlug]
  );

  const hasActiveFilters =
    query !== '' ||
    batchFilter !== 'all' ||
    industryFilter !== 'all' ||
    countryFilter !== 'all' ||
    statusFilter !== 'all' ||
    emailOnly;

  const resetFilters = () => {
    setQuery('');
    setBatchFilter('all');
    setIndustryFilter('all');
    setCountryFilter('all');
    setStatusFilter('all');
    setEmailOnly(false);
  };

  const handleExport = () => {
    downloadCsv(
      'yc-founders-filtered.csv',
      ['Name', 'Title', 'Company', 'Batch', 'Industry', 'Status', 'Team Size', 'Location', 'Country', 'Email', 'LinkedIn', 'Twitter', 'Website'],
      filtered.map((r) => [
        r.fullName, r.title, r.currentCompany, r.companyBatch,
        (r.ycParentIndustries ?? []).join('; '), r.companyYcdcStatus,
        r.companyTeamSize, r.companyLocation, r.companyCountry, r.email,
        r.linkedinUrl, r.twitterUrl, r.companyWebsite,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <StatsBar items={stats} />

      <div className="grid gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-5"
          title="Founders by YC batch"
          insight="Top batches in this snapshot — click a bar to filter"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={batchChartData}
              margin={{ top: 14, right: 8, left: -16, bottom: 0 }}
              onClick={(state) => {
                const label = state?.activeLabel;
                if (typeof label === 'string') {
                  setBatchFilter((prev) => (prev === label ? 'all' : label));
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
              <XAxis dataKey="batch" tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Founders" fill="#ea580c" radius={[4, 4, 0, 0]} className="cursor-pointer">
                <LabelList dataKey="count" position="top" fill="#475569" fontSize={10.5} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          className="lg:col-span-4"
          title="Industry share"
          insight="Click any industry tile to filter founders"
        >
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={industryChartData}
              dataKey="size"
              nameKey="name"
              isAnimationActive={false}
              content={
                <IndustryCell
                  onSelect={(name) =>
                    setIndustryFilter((prev) => (prev === name ? 'all' : name))
                  }
                />
              }
            >
              <Tooltip contentStyle={TOOLTIP_STYLE} />
            </Treemap>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          className="lg:col-span-3"
          title="Top countries"
          insight="Click a country to filter"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={countryChartData}
              layout="vertical"
              margin={{ top: 4, right: 34, left: 4, bottom: 0 }}
              onClick={(state) => {
                const label = state?.activeLabel;
                if (typeof label === 'string') {
                  setCountryFilter((prev) => (prev === label ? 'all' : label));
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="country" width={40} tick={{ fill: '#334155', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Founders" fill={CHART_COLORS.cobalt} radius={[0, 4, 4, 0]} className="cursor-pointer">
                <LabelList dataKey="count" position="right" fill="#475569" fontSize={10.5} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <FilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search founder, company, one-liner, email, or city…"
        controls={
          <>
            <Dropdown
              ariaLabel="Filter by YC batch"
              value={batchFilter}
              onChange={setBatchFilter}
              options={[
                { value: 'all', label: 'All batches' },
                ...batches.map((b) => ({ value: b, label: b })),
              ]}
            />
            <Dropdown
              ariaLabel="Filter by industry"
              value={industryFilter}
              onChange={setIndustryFilter}
              options={[
                { value: 'all', label: 'All industries' },
                ...industries.map((i) => ({ value: i, label: i })),
              ]}
            />
            <Dropdown
              ariaLabel="Filter by country"
              value={countryFilter}
              onChange={setCountryFilter}
              options={[
                { value: 'all', label: 'All countries' },
                ...countries.map((c) => ({ value: c, label: c })),
              ]}
            />
            <Dropdown
              ariaLabel="Filter by status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'all', label: 'Any status' },
                ...statuses.map((s) => ({ value: s, label: s })),
              ]}
            />
          </>
        }
        toggles={
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569]">
            <input
              type="checkbox"
              checked={emailOnly}
              onChange={(e) => setEmailOnly(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#1d4ed8]"
            />
            Has email
          </label>
        }
        sortControl={<span className="text-xs text-[#64748b]">Click headers to sort</span>}
        showing={filtered.length}
        total={data.length}
        hasActiveFilters={hasActiveFilters}
        onReset={resetFilters}
        onExport={handleExport}
      />

      <DataTable
        rows={filtered}
        columns={columns}
        getRowKey={(r) => `${r.urlSlug}-${r.currentCompany ?? ''}`}
        onRowClick={setSelected}
        emptyMessage="No YC founders match these filters."
        onResetFilters={resetFilters}
      />

      <DossierDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow={
          selected
            ? `${selected.companyBatchName ?? selected.companyBatch ?? 'YC'} — ${selected.currentCompany ?? ''}`
            : undefined
        }
        title={selected?.fullName ?? ''}
        subtitle={selected?.companyOneLiner ?? undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap gap-2">
              {selected.email ? (
                <a href={`mailto:${selected.email}`} className="btn btn-primary">
                  <Mail className="h-3.5 w-3.5" />
                  Email founder
                </a>
              ) : null}
              {safeUrl(selected.linkedinUrl) ? (
                <a href={safeUrl(selected.linkedinUrl)!} target="_blank" rel="noreferrer" className="btn">
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                </a>
              ) : null}
              {safeUrl(selected.twitterUrl) ? (
                <a href={safeUrl(selected.twitterUrl)!} target="_blank" rel="noreferrer" className="btn">
                  X / Twitter
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
              {safeUrl(selected.companyWebsite) ? (
                <a href={safeUrl(selected.companyWebsite)!} target="_blank" rel="noreferrer" className="btn">
                  Website
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <Badge tone="amber">{selected.companyBatch ?? 'YC'}</Badge>
              <Badge tone={STATUS_TONE[selected.companyYcdcStatus ?? ''] ?? 'neutral'}>
                {selected.companyYcdcStatus ?? 'Unknown'}
              </Badge>
              {(selected.ycParentIndustries ?? []).map((ind) => (
                <Badge key={ind} tone="cobalt">{ind}</Badge>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <DrawerField label="Role">{selected.title ?? '—'}</DrawerField>
              <DrawerField label="Team size">
                <span className="tabular-nums">{selected.companyTeamSize ?? '—'}</span>
              </DrawerField>
              <DrawerField label="Location">{selected.companyLocation ?? selected.companyCountry ?? '—'}</DrawerField>
              <DrawerField label="Work email">{selected.email ?? '—'}</DrawerField>
            </div>
            {safeUrl(selected.ycUrl) || safeUrl(selected.companyUrl) ? (
              <div className="flex flex-wrap gap-3 border-t border-[#e2e8f0] pt-4 text-xs font-semibold text-[#1d4ed8]">
                {safeUrl(selected.ycUrl) ? (
                  <a href={safeUrl(selected.ycUrl)!} target="_blank" rel="noreferrer" className="hover:underline">
                    YC Founder Profile ↗
                  </a>
                ) : null}
                {safeUrl(selected.companyUrl) ? (
                  <a href={safeUrl(selected.companyUrl)!} target="_blank" rel="noreferrer" className="hover:underline">
                    YC Company Page ↗
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </DossierDrawer>
    </div>
  );
}
