import { useDeferredValue, useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AiJobIndia } from '../../types/radar';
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

interface AiJobsTrackerProps {
  data: AiJobIndia[];
}

const WORKPLACE_TONE: Record<string, BadgeTone> = {
  remote: 'emerald',
  hybrid: 'sky',
  on_site: 'neutral',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '10px',
  boxShadow: '0 10px 24px -6px rgba(15, 23, 42, 0.16)',
  fontSize: '12px',
  color: '#0f172a',
};

export function AiJobsTracker({ data }: AiJobsTrackerProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [metroFilter, setMetroFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [companyTypeFilter, setCompanyTypeFilter] = useState('all');
  const [workplaceFilter, setWorkplaceFilter] = useState('all');
  const [easyApplyOnly, setEasyApplyOnly] = useState(false);
  const [selected, setSelected] = useState<AiJobIndia | null>(null);

  const metros = useMemo(() => uniqueSorted(data.map((d) => d.metro)), [data]);
  const roles = useMemo(() => uniqueSorted(data.map((d) => d.roleType)), [data]);
  const companyTypes = useMemo(() => uniqueSorted(data.map((d) => d.companyType)), [data]);
  const workplaces = useMemo(() => uniqueSorted(data.map((d) => d.workplaceType)), [data]);

  const stats = useMemo(() => {
    const total = data.length;
    const flex = data.filter((d) => d.workplaceType === 'remote' || d.workplaceType === 'hybrid').length;
    const startups = data.filter((d) => (d.companyType ?? '').toLowerCase().includes('startup')).length;
    const apps = data.map((d) => d.applicants).filter((n): n is number => n !== null && n > 0);
    const avgApps = apps.length ? Math.round(apps.reduce((s, n) => s + n, 0) / apps.length) : 0;
    return [
      { label: 'Live AI jobs', value: total.toLocaleString(), detail: 'India LinkedIn listings' },
      {
        label: 'Remote / hybrid',
        value: total ? `${Math.round((flex / total) * 100)}%` : '0%',
        detail: `${flex.toLocaleString()} flexible roles`,
        tone: 'green' as const,
      },
      {
        label: 'Startup roles',
        value: startups.toLocaleString(),
        detail: 'Under 200 employees',
        tone: 'blue' as const,
      },
      {
        label: 'Avg applicants',
        value: avgApps.toLocaleString(),
        detail: 'Per tracked listing',
        tone: 'amber' as const,
      },
    ];
  }, [data]);

  const metroData = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of data) {
      if (!d.metro) continue;
      map.set(d.metro, (map.get(d.metro) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([metro, count]) => ({ metro, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [data]);

  const roleData = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of data) {
      if (!d.roleType) continue;
      map.set(d.roleType, (map.get(d.roleType) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([role, count]) => ({ role, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 7);
  }, [data]);

  const employerData = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of data) {
      if (!d.companyType) continue;
      map.set(d.companyType, (map.get(d.companyType) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([type, count]) => ({
        type: type.replace(' and ', ' & ').replace(' (under 200 staff)', ''),
        raw: type,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [data]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    return data.filter((row) => {
      if (metroFilter !== 'all' && row.metro !== metroFilter) return false;
      if (roleFilter !== 'all' && row.roleType !== roleFilter) return false;
      if (companyTypeFilter !== 'all' && row.companyType !== companyTypeFilter) return false;
      if (workplaceFilter !== 'all' && row.workplaceType !== workplaceFilter) return false;
      if (easyApplyOnly && !row.easyApply) return false;
      if (words.length > 0) {
        const hay = [
          row.jobTitle,
          row.companyName ?? '',
          row.city ?? '',
          row.metro ?? '',
          row.roleType ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }, [data, deferredQuery, metroFilter, roleFilter, companyTypeFilter, workplaceFilter, easyApplyOnly]);

  const columns = useMemo<TableColumn<AiJobIndia>[]>(
    () => [
      {
        key: 'title',
        header: 'Role',
        sortValue: (r) => r.jobTitle,
        render: (r) => (
          <div className="max-w-[260px]">
            <div className="truncate font-semibold text-[#0f172a]">{r.jobTitle}</div>
            <div className="text-[11px] text-[#64748b]">{r.companyName ?? '—'}</div>
          </div>
        ),
      },
      {
        key: 'metro',
        header: 'Metro',
        sortValue: (r) => r.metro ?? '',
        render: (r) => (
          <span className="text-xs text-[#475569]">
            {r.metro ?? r.city ?? '—'}
          </span>
        ),
      },
      {
        key: 'roleType',
        header: 'Track',
        sortValue: (r) => r.roleType ?? '',
        render: (r) => <Badge tone="neutral">{r.roleType ?? '—'}</Badge>,
      },
      {
        key: 'workplace',
        header: 'Mode',
        sortValue: (r) => r.workplaceType ?? '',
        render: (r) =>
          r.workplaceType ? (
            <Badge tone={WORKPLACE_TONE[r.workplaceType] ?? 'neutral'}>
              {r.workplaceType.replace('_', '-')}
            </Badge>
          ) : (
            <span className="text-xs text-[#64748b]">—</span>
          ),
      },
      {
        key: 'companyType',
        header: 'Employer',
        sortValue: (r) => r.companyType ?? '',
        render: (r) => (
          <span className="line-clamp-1 max-w-[160px] text-xs text-[#475569]">
            {(r.companyType ?? '—').replace(' (under 200 staff)', '')}
          </span>
        ),
      },
      {
        key: 'applicants',
        header: 'Applicants',
        align: 'right',
        sortValue: (r) => r.applicants ?? -1,
        render: (r) => (
          <span className="tabular-nums text-xs font-medium text-[#475569]">
            {r.applicants !== null ? r.applicants.toLocaleString() : '—'}
          </span>
        ),
      },
      {
        key: 'posted',
        header: 'Posted',
        sortValue: (r) => r.postedAt ?? '',
        render: (r) => (
          <span className="tabular-nums whitespace-nowrap text-xs text-[#64748b]">
            {r.postedAt ? r.postedAt.slice(0, 10) : '—'}
          </span>
        ),
      },
      {
        key: 'apply',
        header: 'Apply',
        align: 'center',
        render: (r) => {
          const url = safeUrl(r.jobUrl) ?? safeUrl(r.applyUrl);
          return url ? (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="btn btn-sm !h-7"
            >
              Open
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : (
            <span className="text-xs text-[#64748b]">—</span>
          );
        },
      },
    ],
    []
  );

  const hasActiveFilters =
    query !== '' ||
    metroFilter !== 'all' ||
    roleFilter !== 'all' ||
    companyTypeFilter !== 'all' ||
    workplaceFilter !== 'all' ||
    easyApplyOnly;

  const resetFilters = () => {
    setQuery('');
    setMetroFilter('all');
    setRoleFilter('all');
    setCompanyTypeFilter('all');
    setWorkplaceFilter('all');
    setEasyApplyOnly(false);
  };

  const handleExport = () => {
    downloadCsv(
      'ai-jobs-india-filtered.csv',
      ['Title', 'Company', 'Metro', 'City', 'Role Type', 'Company Type', 'Workplace', 'Experience', 'Applicants', 'Posted', 'Job URL'],
      filtered.map((r) => [
        r.jobTitle, r.companyName, r.metro, r.city, r.roleType, r.companyType,
        r.workplaceType, r.experienceLevel, r.applicants, r.postedAt?.slice(0, 10), r.jobUrl,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <StatsBar items={stats} />

      <div className="grid gap-4 lg:grid-cols-12">
        <ChartCard
          className="lg:col-span-4"
          title="Jobs by metro"
          insight="Click a city bar to filter openings"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={metroData}
              layout="vertical"
              margin={{ top: 4, right: 36, left: 4, bottom: 0 }}
              onClick={(state) => {
                const label = state?.activeLabel;
                if (typeof label === 'string') {
                  setMetroFilter((prev) => (prev === label ? 'all' : label));
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="metro" width={82} tick={{ fill: '#334155', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Jobs" fill={CHART_COLORS.cobalt} radius={[0, 5, 5, 0]} className="cursor-pointer">
                <LabelList dataKey="count" position="right" fill="#475569" fontSize={10.5} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          className="lg:col-span-4"
          title="Jobs by AI track"
          insight="Click a role track to filter"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={roleData}
              layout="vertical"
              margin={{ top: 4, right: 36, left: 4, bottom: 0 }}
              onClick={(state) => {
                const label = state?.activeLabel;
                if (typeof label === 'string') {
                  setRoleFilter((prev) => (prev === label ? 'all' : label));
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} horizontal={false} />
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="role" width={132} tick={{ fill: '#334155', fontSize: 10.5 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Jobs" fill={CHART_COLORS.violet} radius={[0, 5, 5, 0]} className="cursor-pointer">
                <LabelList dataKey="count" position="right" fill="#475569" fontSize={10.5} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          className="lg:col-span-4"
          title="Employer type"
          insight="Who is actively hiring AI talent in India"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={employerData}
              margin={{ top: 14, right: 6, left: -18, bottom: 26 }}
              onClick={(state) => {
                const label = state?.activeLabel;
                if (typeof label === 'string') {
                  const found = employerData.find((d) => d.type === label);
                  if (found) {
                    setCompanyTypeFilter((prev) => (prev === found.raw ? 'all' : found.raw));
                  }
                }
              }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_COLORS.grid} vertical={false} />
              <XAxis
                dataKey="type"
                tick={{ fill: '#334155', fontSize: 9.5 }}
                axisLine={false}
                tickLine={false}
                interval={0}
                angle={-18}
                textAnchor="end"
              />
              <YAxis tick={{ fill: CHART_COLORS.tick, fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" name="Jobs" radius={[4, 4, 0, 0]} className="cursor-pointer">
                {employerData.map((entry, idx) => (
                  <Cell key={entry.type} fill={idx === 0 ? CHART_COLORS.emerald : idx === 1 ? CHART_COLORS.cobalt : CHART_COLORS.sky} />
                ))}
                <LabelList dataKey="count" position="top" fill="#475569" fontSize={10.5} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <FilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search job title, company, city, or AI skill…"
        controls={
          <>
            <Dropdown
              ariaLabel="Filter by metro"
              value={metroFilter}
              onChange={setMetroFilter}
              options={[
                { value: 'all', label: 'All metros' },
                ...metros.map((m) => ({ value: m, label: m })),
              ]}
            />
            <Dropdown
              ariaLabel="Filter by role track"
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: 'all', label: 'All AI tracks' },
                ...roles.map((r) => ({ value: r, label: r })),
              ]}
            />
            <Dropdown
              ariaLabel="Filter by employer type"
              value={companyTypeFilter}
              onChange={setCompanyTypeFilter}
              options={[
                { value: 'all', label: 'All employers' },
                ...companyTypes.map((c) => ({ value: c, label: c.replace(' (under 200 staff)', '') })),
              ]}
            />
            <Dropdown
              ariaLabel="Filter by workplace"
              value={workplaceFilter}
              onChange={setWorkplaceFilter}
              options={[
                { value: 'all', label: 'Any mode' },
                ...workplaces.map((w) => ({ value: w, label: w.replace('_', '-') })),
              ]}
            />
          </>
        }
        toggles={
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569]">
            <input
              type="checkbox"
              checked={easyApplyOnly}
              onChange={(e) => setEasyApplyOnly(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#1d4ed8]"
            />
            Easy Apply only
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
        getRowKey={(r) => r.jobId}
        onRowClick={setSelected}
        emptyMessage="No AI jobs match these filters."
        onResetFilters={resetFilters}
      />

      <DossierDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow={selected ? `${selected.companyName ?? 'Company'} — ${selected.metro ?? selected.city ?? 'India'}` : undefined}
        title={selected?.jobTitle ?? ''}
        subtitle={selected?.roleType ?? undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap gap-2">
              {safeUrl(selected.jobUrl) ? (
                <a href={safeUrl(selected.jobUrl)!} target="_blank" rel="noreferrer" className="btn btn-primary">
                  Open on LinkedIn
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
              {safeUrl(selected.companyWebsite) ? (
                <a href={safeUrl(selected.companyWebsite)!} target="_blank" rel="noreferrer" className="btn">
                  Company site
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
              {selected.workplaceType ? (
                <Badge tone={WORKPLACE_TONE[selected.workplaceType] ?? 'neutral'}>
                  {selected.workplaceType.replace('_', '-')}
                </Badge>
              ) : null}
              {selected.easyApply ? <Badge tone="emerald">Easy Apply</Badge> : null}
              {selected.experienceLevel ? <Badge tone="cobalt">{selected.experienceLevel}</Badge> : null}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <DrawerField label="City / State">{selected.city ?? selected.metro ?? '—'}</DrawerField>
              <DrawerField label="Applicants">
                <span className="tabular-nums">{selected.applicants ?? '—'}</span>
              </DrawerField>
              <DrawerField label="Employer type">{selected.companyType ?? '—'}</DrawerField>
              <DrawerField label="Company size">
                <span className="tabular-nums">
                  {selected.companyEmployees ? `${selected.companyEmployees.toLocaleString()} staff` : '—'}
                </span>
              </DrawerField>
            </div>
            {selected.description ? (
              <DrawerField label="Role description">
                <p className="whitespace-pre-line text-sm font-normal leading-relaxed text-[#475569]">
                  {selected.description}
                </p>
              </DrawerField>
            ) : null}
          </div>
        ) : null}
      </DossierDrawer>
    </div>
  );
}
