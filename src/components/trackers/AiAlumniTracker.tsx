import { useDeferredValue, useMemo, useState } from 'react';
import { ExternalLink, Linkedin } from 'lucide-react';
import type { AiLabAlumnus } from '../../types/radar';
import {
  downloadCsv,
  formatCompact,
  safeUrl,
  uniqueSorted,
} from '../../utils/format';
import { Badge } from '../ui/Badge';
import { DossierDrawer, DrawerField } from '../ui/DossierDrawer';
import {
  FilterBar,
  StatsBar,
} from '../ui/TrackerPrimitives';
import { DataTable, type TableColumn } from '../ui/DataTable';
import { Dropdown } from '../ui/Dropdown';
import { AlumniCharts, PALETTE_CYCLE } from '../charts/RadarCharts';

interface AiAlumniTrackerProps {
  data: AiLabAlumnus[];
}

type SortKey = 'followers' | 'tenure' | 'left';

const PAGE_SIZE = 48;

export function AiAlumniTracker({ data }: AiAlumniTrackerProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [labFilter, setLabFilter] = useState('all');
  const [doingFilter, setDoingFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [fundedOnly, setFundedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('followers');
  const [, setLimit] = useState(PAGE_SIZE);
  const [selected, setSelected] = useState<AiLabAlumnus | null>(null);

  const doingOptions = useMemo(() => uniqueSorted(data.map((d) => d.doingNow)), [data]);
  const roleOptions = useMemo(() => uniqueSorted(data.map((d) => d.roleArea)), [data]);

  const stats = useMemo(() => {
    const total = data.length;
    const founders = data.filter((d) => d.doingNow === 'founded a company').length;
    const rounds = data.filter((d) => Boolean(d.latest2026Round)).length;
    const openai = data.filter((d) => d.lab === 'OpenAI').length;
    const anthropic = data.filter((d) => d.lab === 'Anthropic').length;
    return [
      { label: 'Alumni tracked', value: total.toLocaleString(), detail: 'Refreshed monthly' },
      { label: 'Founded a company', value: founders.toLocaleString(), detail: 'New AI startups', tone: 'blue' as const },
      { label: '2026 funding round', value: rounds.toLocaleString(), detail: 'Raised this year', tone: 'green' as const },
      { label: 'OpenAI / Anthropic', value: `${openai} / ${anthropic}`, detail: 'Origin lab split' },
    ];
  }, [data]);

  const destinationData = useMemo(() => {
    const map = new Map<string, { path: string; OpenAI: number; Anthropic: number }>();
    for (const row of data) {
      const path = row.doingNow;
      if (!path) continue;
      const entry = map.get(path) ?? { path, OpenAI: 0, Anthropic: 0 };
      if (row.lab === 'OpenAI') entry.OpenAI += 1;
      if (row.lab === 'Anthropic') entry.Anthropic += 1;
      map.set(path, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => b.OpenAI + b.Anthropic - (a.OpenAI + a.Anthropic))
      .slice(0, 7);
  }, [data]);

  const departureData = useMemo(() => {
    const map = new Map<string, { year: string; OpenAI: number; Anthropic: number }>();
    for (const row of data) {
      const yr = row.leftLab?.slice(0, 4);
      if (!yr || !/^\d{4}$/.test(yr) || Number(yr) < 2019 || Number(yr) > 2026) continue;
      const entry = map.get(yr) ?? { year: yr, OpenAI: 0, Anthropic: 0 };
      if (row.lab === 'OpenAI') entry.OpenAI += 1;
      if (row.lab === 'Anthropic') entry.Anthropic += 1;
      map.set(yr, entry);
    }
    return Array.from(map.values()).sort((a, b) => a.year.localeCompare(b.year));
  }, [data]);

  const rolePieData = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of data) {
      const area = row.roleArea ?? 'other';
      map.set(area, (map.get(area) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, value], idx) => ({
        name,
        value,
        color: PALETTE_CYCLE[idx % PALETTE_CYCLE.length],
      }));
  }, [data]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    const list = data.filter((row) => {
      if (labFilter !== 'all' && row.lab !== labFilter) return false;
      if (doingFilter !== 'all' && row.doingNow !== doingFilter) return false;
      if (roleFilter !== 'all' && row.roleArea !== roleFilter) return false;
      if (fundedOnly && !row.latest2026Round) return false;
      if (words.length > 0) {
        const haystack = [
          row.name,
          row.roleAtLab ?? '',
          row.currentCompany ?? '',
          row.foundedCompany ?? '',
          row.foundedWhat ?? '',
          row.headline ?? '',
          row.location ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!words.every((w) => haystack.includes(w))) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'tenure') return (b.monthsAtLab ?? -1) - (a.monthsAtLab ?? -1);
      if (sortBy === 'left') return (b.leftLab ?? '').localeCompare(a.leftLab ?? '');
      return (b.linkedinFollowers ?? -1) - (a.linkedinFollowers ?? -1);
    });
    return list;
  }, [data, deferredQuery, labFilter, doingFilter, roleFilter, fundedOnly, sortBy]);

  const visibleRows = filtered;
  const columns = useMemo<TableColumn<AiLabAlumnus>[]>(
    () => [
      {
        key: 'name',
        header: 'Person',
        sortValue: (r) => r.name,
        render: (r) => (
          <div>
            <div className="font-semibold text-[#0f172a]">{r.name}</div>
            <div className="text-[11px] text-[#64748b]">{r.roleAtLab ?? r.roleArea ?? '—'}</div>
          </div>
        ),
      },
      {
        key: 'lab',
        header: 'Lab',
        sortValue: (r) => r.lab ?? '',
        render: (r) => (
          <Badge tone={r.lab === 'Anthropic' ? 'amber' : 'sky'}>{r.lab ?? '—'}</Badge>
        ),
      },
      {
        key: 'tenure',
        header: 'Tenure',
        sortValue: (r) => r.monthsAtLab ?? -1,
        render: (r) => (
          <div className="tabular-nums whitespace-nowrap text-xs text-[#475569]">
            {r.monthsAtLab ? `${r.monthsAtLab} mo` : '—'}
            {r.leftLab ? <div className="text-[11px] text-[#64748b]">left {r.leftLab}</div> : null}
          </div>
        ),
      },
      {
        key: 'company',
        header: 'Now / Founded',
        sortValue: (r) => r.foundedCompany ?? r.currentCompany ?? '',
        render: (r) => (
          <span className="font-semibold text-[#0f172a]">
            {r.foundedCompany ?? r.currentCompany ?? '—'}
          </span>
        ),
      },
      {
        key: 'path',
        header: 'Path',
        sortValue: (r) => r.doingNow ?? '',
        render: (r) => <Badge tone="neutral">{r.doingNow ?? '—'}</Badge>,
      },
      {
        key: 'round',
        header: '2026 round',
        sortValue: (r) => r.latest2026Round ?? '',
        render: (r) =>
          r.latest2026Round ? (
            <Badge tone="emerald">{r.latest2026Round}</Badge>
          ) : (
            <span className="text-xs text-[#64748b]">—</span>
          ),
      },
      {
        key: 'followers',
        header: 'Followers',
        align: 'right',
        sortValue: (r) => r.linkedinFollowers ?? -1,
        render: (r) => (
          <span className="tabular-nums font-medium text-[#475569]">
            {formatCompact(r.linkedinFollowers)}
          </span>
        ),
      },
    ],
    []
  );
  const hasActiveFilters =
    query !== '' || labFilter !== 'all' || doingFilter !== 'all' || roleFilter !== 'all' || fundedOnly;

  const resetFilters = () => {
    setQuery('');
    setLabFilter('all');
    setDoingFilter('all');
    setRoleFilter('all');
    setFundedOnly(false);
    setLimit(PAGE_SIZE);
  };

  const handleExport = () => {
    downloadCsv(
      'ai-lab-alumni-filtered.csv',
      ['Name', 'Lab', 'Role At Lab', 'Role Area', 'Joined', 'Left', 'Months At Lab', 'Doing Now', 'Founded Company', 'Current Company', 'Latest 2026 Round', 'Employees', 'LinkedIn URL'],
      filtered.map((r) => [
        r.name, r.lab, r.roleAtLab, r.roleArea, r.joinedLab, r.leftLab, r.monthsAtLab,
        r.doingNow, r.foundedCompany, r.currentCompany, r.latest2026Round, r.companyEmployees, r.linkedinUrl,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <StatsBar items={stats} />

      <AlumniCharts
        destinationData={destinationData}
        departureData={departureData}
        roleData={rolePieData}
        totalAlumni={data.length}
        onSelectPath={(path) => {
          setDoingFilter((prev) => (prev === path ? 'all' : path));
          setLimit(PAGE_SIZE);
        }}
        onSelectRole={(role) => {
          setRoleFilter((prev) => (prev === role ? 'all' : role));
          setLimit(PAGE_SIZE);
        }}
      />

      <FilterBar
        query={query}
        onQueryChange={(val) => {
          setQuery(val);
          setLimit(PAGE_SIZE);
        }}
        placeholder="Search name, role, founded company, or city…"
        controls={
          <>
            <Dropdown
              ariaLabel="Filter by origin lab"
              value={labFilter}
              onChange={(val) => {
                setLabFilter(val);
                setLimit(PAGE_SIZE);
              }}
              options={[
                { value: 'all', label: 'Both labs' },
                { value: 'OpenAI', label: 'OpenAI' },
                { value: 'Anthropic', label: 'Anthropic' },
              ]}
            />

            <Dropdown
              ariaLabel="Filter by outcome"
              value={doingFilter}
              onChange={(val) => {
                setDoingFilter(val);
                setLimit(PAGE_SIZE);
              }}
              options={[
                { value: 'all', label: 'All paths' },
                ...doingOptions.map((o) => ({ value: o, label: o })),
              ]}
            />

            <Dropdown
              ariaLabel="Filter by role area"
              value={roleFilter}
              onChange={(val) => {
                setRoleFilter(val);
                setLimit(PAGE_SIZE);
              }}
              options={[
                { value: 'all', label: 'All role areas' },
                ...roleOptions.map((o) => ({ value: o, label: o })),
              ]}
            />
          </>
        }
        toggles={
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#475569]">
            <input
              type="checkbox"
              checked={fundedOnly}
              onChange={(e) => {
                setFundedOnly(e.target.checked);
                setLimit(PAGE_SIZE);
              }}
              className="h-3.5 w-3.5 accent-[#1d4ed8]"
            />
            Has 2026 round
          </label>
        }
        sortControl={
          <Dropdown
            ariaLabel="Sort alumni"
            value={sortBy}
            onChange={(val) => setSortBy(val as SortKey)}
            options={[
              { value: 'followers', label: 'Most followed' },
              { value: 'tenure', label: 'Longest tenure' },
              { value: 'left', label: 'Most recently left' },
            ]}
          />
        }
        showing={visibleRows.length}
        total={filtered.length}
        hasActiveFilters={hasActiveFilters}
        onReset={resetFilters}
        onExport={handleExport}
      />

      <DataTable
        rows={filtered}
        columns={columns}
        getRowKey={(row) => row.personId}
        onRowClick={(row) => setSelected(row)}
        emptyMessage="No alumni match these filters."
        onResetFilters={resetFilters}
      />

      <DossierDrawer
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        eyebrow={selected ? `${selected.lab ?? 'AI Lab'} alumni` : undefined}
        title={selected?.name ?? ''}
        subtitle={selected?.headline ?? undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap items-center gap-2">
              {safeUrl(selected.linkedinUrl) ? (
                <a
                  href={safeUrl(selected.linkedinUrl)!}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary"
                >
                  <Linkedin className="h-3.5 w-3.5" />
                  LinkedIn
                </a>
              ) : null}
              {safeUrl(selected.companyWebsite) ? (
                <a
                  href={safeUrl(selected.companyWebsite)!}
                  target="_blank"
                  rel="noreferrer"
                  className="btn"
                >
                  Company site
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
              {safeUrl(selected.latest2026RoundSource) ? (
                <a
                  href={safeUrl(selected.latest2026RoundSource)!}
                  target="_blank"
                  rel="noreferrer"
                  className="btn"
                >
                  Round source
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : null}
            </div>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2">
              <Badge tone={selected.lab === 'Anthropic' ? 'amber' : 'sky'}>{selected.lab ?? '—'}</Badge>
              {selected.doingNow ? <Badge tone="neutral">{selected.doingNow}</Badge> : null}
              {selected.latest2026Round ? <Badge tone="emerald">{selected.latest2026Round}</Badge> : null}
            </div>

            <div className="grid grid-cols-2 gap-5">
              <DrawerField label="Lab tenure">
                <span className="tabular-nums">
                  {selected.joinedLab ?? '?'} to {selected.leftLab ?? '?'}
                  {selected.monthsAtLab ? ` (${selected.monthsAtLab} mo)` : ''}
                </span>
              </DrawerField>
              <DrawerField label="Role at lab">{selected.roleAtLab ?? '—'}</DrawerField>
              <DrawerField label="Founded or current">
                {selected.foundedCompany ?? selected.currentCompany ?? '—'}
              </DrawerField>
              <DrawerField label="Current title">{selected.currentTitle ?? '—'}</DrawerField>
              <DrawerField label="Team size">
                <span className="tabular-nums">
                  {selected.companyEmployees ? `${selected.companyEmployees.toLocaleString()} people` : '—'}
                </span>
              </DrawerField>
              <DrawerField label="Location">{selected.companyHq ?? selected.location ?? '—'}</DrawerField>
            </div>

            {selected.foundedWhat ? (
              <DrawerField label="What they are building">
                <p className="text-sm font-normal leading-relaxed text-[#475569]">
                  {selected.foundedWhat}
                </p>
              </DrawerField>
            ) : null}
          </div>
        ) : null}
      </DossierDrawer>
    </div>
  );
}
