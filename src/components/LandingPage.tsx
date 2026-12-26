import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  ChevronDown,
  Compass,
  Flame,
  IndianRupee,
  Rocket,
  Users,
} from 'lucide-react';
import type { RadarDatasetMeta, TrackerTab } from '../types/radar';

interface LandingPageProps {
  meta: RadarDatasetMeta | null;
  onOpenTab: (tab: TrackerTab) => void;
}

interface TrackerRowSpec {
  id: TrackerTab;
  title: string;
  hook: string;
  audience: string;
  icon: typeof Flame;
  accent: string;
}

const TRACKERS: TrackerRowSpec[] = [
  {
    id: 'shark-tank',
    title: 'Shark Tank India',
    hook: 'Compare on-air deals with what actually closed, who raised next, and who shut down across Seasons 1 to 5.',
    audience: 'India startups',
    icon: Flame,
    accent: 'text-[#ea580c]',
  },
  {
    id: 'india-funding',
    title: 'India Funding',
    hook: 'Indian venture rounds, funded companies, exits, and verified founder moves in one unified view.',
    audience: 'Investors',
    icon: IndianRupee,
    accent: 'text-[#059669]',
  },
  {
    id: 'yc-founders',
    title: 'YC Founders',
    hook: 'Y Combinator founders from 2020 to Fall 2026 batches with one-click work email copy and socials.',
    audience: 'Builders & sales',
    icon: Award,
    accent: 'text-[#c2410c]',
  },
  {
    id: 'ai-jobs',
    title: 'AI Jobs in India',
    hook: 'Daily LinkedIn AI, ML, GenAI, and Data Science roles across Bengaluru, Hyderabad, Pune, NCR, and Remote.',
    audience: 'Engineers',
    icon: Briefcase,
    accent: 'text-[#4338ca]',
  },
  {
    id: 'directories',
    title: 'Startup Directories',
    hook: 'High-DR launch platforms, AI directories, and MCP listings with 3-month traffic trends and AI share.',
    audience: 'Indie hackers',
    icon: Compass,
    accent: 'text-[#0369a1]',
  },
  {
    id: 'x-launches',
    title: 'X Launches 2026',
    hook: 'Product launches ranked by how far they beat normal reach, with video styles, hooks, and transcripts.',
    audience: 'Growth teams',
    icon: Rocket,
    accent: 'text-[#b45309]',
  },
  {
    id: 'alumni',
    title: 'AI Lab Alumni',
    hook: 'Where former OpenAI and Anthropic researchers and leaders went next, plus their 2026 rounds.',
    audience: 'AI Twitter & VCs',
    icon: Users,
    accent: 'text-[#0284c7]',
  },
];

const AUDIENCES: Array<{
  title: string;
  desc: string;
  tab: TrackerTab;
  cta: string;
}> = [
  {
    title: 'Founders & makers',
    desc: 'Pick high-DR directories to launch on and study X launches that broke past usual reach.',
    tab: 'directories',
    cta: 'Open Directories',
  },
  {
    title: 'Investors & analysts',
    desc: 'Track Indian VC rounds, sector capital flow, and OpenAI/Anthropic alumni starting companies.',
    tab: 'india-funding',
    cta: 'Open India Funding',
  },
  {
    title: 'Engineers & job seekers',
    desc: 'Scan daily AI, ML, and GenAI openings across Indian metros with remote and Easy Apply filters.',
    tab: 'ai-jobs',
    cta: 'Open AI Jobs',
  },
  {
    title: 'Sales & partnerships',
    desc: 'Filter YC founders by batch, industry, and location—then copy work emails in one click.',
    tab: 'yc-founders',
    cta: 'Open YC Founders',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Mindcase data feeds',
    desc: 'Pulls 9 free public datasets covering startups, funding rounds, launches, directories, founders, and jobs.',
  },
  {
    num: '02',
    title: 'Instant local snapshots',
    desc: 'Each tracker loads only its own cached JSON, so searching and sorting thousands of rows never stalls.',
  },
  {
    num: '03',
    title: 'Charts, tables & export',
    desc: 'Click chart elements to filter, inspect full dossier drawers, and download filtered CSVs anytime.',
  },
];

const FAQS = [
  {
    q: 'Is FounderOS free to use?',
    a: 'Yes. Every tracker, chart, filter, dossier drawer, and CSV export is free to browse with no account or paywall.',
  },
  {
    q: 'Where does the data come from?',
    a: 'All 9 datasets come from Mindcase’s free public startup APIs—covering Shark Tank India, India Funding (rounds, companies, founders), Y Combinator founders, AI Jobs in India, Startup Directories, X Launches 2026, and OpenAI/Anthropic Alumni.',
  },
  {
    q: 'Why is filtering so fast with 20,000+ rows?',
    a: 'Snapshots are synced into static JSON files and loaded per tab on demand. All filtering, sorting, and pagination run directly in the browser.',
  },
  {
    q: 'Can I export filtered rows to CSV?',
    a: 'Yes. Every tracker includes an Export CSV button that downloads the exact subset matching your active search and filters.',
  },
  {
    q: 'Can I link straight to a specific tracker?',
    a: 'Yes. Each tracker has its own clean URL (for example, /shark-tank or /yc). Click Share in the navbar to copy it.',
  },
  {
    q: 'How often are the snapshots refreshed?',
    a: 'Datasets are updated via a single sync script against Mindcase’s APIs whenever new rounds, pitches, launches, or AI jobs drop. The latest date is shown in the footer.',
  },
];

export function LandingPage({ meta, onOpenTab }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const totalRecords = meta
    ? Object.values(meta.counts).reduce((sum, n) => sum + n, 0) + 5000
    : 21733;

  return (
    <div className="space-y-16 pt-6 pb-8 sm:space-y-20 sm:pt-12">
      {/* Open Hero — no outer card wrapper */}
      <section className="max-w-3xl">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1d4ed8]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" aria-hidden="true" />
          Built with Mindcase · 9 live public datasets
        </div>

        <h1 className="font-display mt-4 text-4xl font-bold leading-[1.06] tracking-tight text-[#0f172a] sm:text-5xl lg:text-[58px]">
          Every startup signal, charted and searchable.
        </h1>

        <p className="mt-5 max-w-2xl text-[16px] leading-relaxed text-[#475569] sm:text-[17.5px]">
          Shark Tank India reality checks, Indian VC funding, YC founders with work emails, live AI jobs, launch directories, 2026 X launches, and OpenAI & Anthropic alumni—in one fast workspace.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenTab('shark-tank')}
            className="btn btn-primary !h-11 !px-5 !text-[14px]"
          >
            Explore Shark Tank India
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('india-funding')}
            className="btn !h-11 !px-5 !text-[14px]"
          >
            Browse India Funding
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('yc-founders')}
            className="btn !h-11 !px-5 !text-[14px]"
          >
            YC Founders + Emails
          </button>
        </div>
      </section>

      {/* Open horizontal stats rule */}
      <section className="grid grid-cols-2 gap-6 border-y border-[#dbe1ea] py-7 sm:grid-cols-4">
        <div>
          <div className="font-display tabular-nums text-3xl font-bold text-[#0f172a] sm:text-4xl">
            {totalRecords.toLocaleString()}+
          </div>
          <div className="mt-1 text-xs font-medium text-[#64748b]">Live indexed records</div>
        </div>
        <div>
          <div className="font-display tabular-nums text-3xl font-bold text-[#1d4ed8] sm:text-4xl">
            7
          </div>
          <div className="mt-1 text-xs font-medium text-[#64748b]">Interactive trackers</div>
        </div>
        <div>
          <div className="font-display tabular-nums text-3xl font-bold text-[#047857] sm:text-4xl">
            21
          </div>
          <div className="mt-1 text-xs font-medium text-[#64748b]">Cross-filterable charts</div>
        </div>
        <div>
          <div className="font-display tabular-nums text-3xl font-bold text-[#0f172a] sm:text-4xl">
            Free
          </div>
          <div className="mt-1 text-xs font-medium text-[#64748b]">No login or paywall</div>
        </div>
      </section>

      {/* Clean Editorial Tracker Ledger — replaces 7 boxed cards */}
      <section aria-label="Available trackers" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0f172a] sm:text-3xl">
              Explore the index
            </h2>
            <p className="mt-1 text-sm text-[#475569]">
              Every tracker ships with interactive charts, filters, sortable tables, and CSV export.
            </p>
          </div>
        </div>

        <div className="grid gap-px overflow-hidden rounded-xl border border-[#dde3ec] bg-[#dde3ec] md:grid-cols-2 lg:grid-cols-3">
          {TRACKERS.map((row, idx) => {
            const Icon = row.icon;
            const count = meta?.counts[row.id];
            const isHero = idx === 0;
            return (
              <button
                key={row.id}
                type="button"
                onClick={() => onOpenTab(row.id)}
                className={`group flex cursor-pointer flex-col justify-between bg-white p-5 text-left transition-colors hover:bg-[#f8faff] sm:p-6 ${
                  isHero ? 'md:col-span-2 lg:col-span-3' : ''
                }`}
              >
                <div className={isHero ? 'flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between' : ''}>
                  <div className={isHero ? 'max-w-2xl' : ''}>
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className={`h-4 w-4 shrink-0 ${row.accent}`} strokeWidth={2.2} />
                        <span className="font-display text-[17px] font-bold text-[#0f172a] group-hover:text-[#1d4ed8]">
                          {row.title}
                        </span>
                      </span>
                      {!isHero && typeof count === 'number' ? (
                        <span className="tabular-nums text-xs font-semibold text-[#64748b]">
                          {count.toLocaleString()}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#475569]">
                      {row.hook}
                    </p>
                  </div>

                  {isHero ? (
                    <div className="flex shrink-0 items-center gap-4">
                      <span className="text-xs font-medium text-[#64748b]">{row.audience}</span>
                      {typeof count === 'number' ? (
                        <span className="tabular-nums text-xs font-semibold text-[#0f172a]">
                          {count.toLocaleString()} rows
                        </span>
                      ) : null}
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] transition-transform duration-150 group-hover:translate-x-0.5">
                        Open
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  ) : null}
                </div>

                {!isHero ? (
                  <div className="mt-5 flex items-center justify-between text-xs">
                    <span className="font-medium text-[#64748b]">{row.audience}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#1d4ed8] transition-transform duration-150 group-hover:translate-x-0.5">
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* Open 4-column audience band with vertical hairlines (no individual boxes) */}
      <section className="space-y-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#0f172a] sm:text-3xl">
            Built for how you research
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Skip scattered spreadsheets—jump directly to the tracker that answers your question.
          </p>
        </div>

        <div className="grid gap-8 border-t border-[#dde3ec] pt-7 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-[#dde3ec]">
          {AUDIENCES.map((item, idx) => (
            <div
              key={item.title}
              className={`flex flex-col justify-between ${
                idx === 0 ? 'lg:pr-6' : idx === 3 ? 'lg:pl-6' : 'lg:px-6'
              }`}
            >
              <div>
                <h3 className="font-display text-[17px] font-bold text-[#0f172a]">
                  {item.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#475569]">
                  {item.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenTab(item.tab)}
                className="mt-5 inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
              >
                {item.cta}
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Open 3-step numbered process strip */}
      <section className="space-y-6">
        <h2 className="font-display text-2xl font-bold text-[#0f172a] sm:text-3xl">
          How it works
        </h2>
        <div className="grid gap-8 border-t border-[#dde3ec] pt-7 md:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.num}>
              <div className="font-display tabular-nums text-sm font-bold text-[#1d4ed8]">
                {step.num}
              </div>
              <h3 className="font-display mt-2 text-lg font-bold text-[#0f172a]">
                {step.title}
              </h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#475569]">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 2-column open FAQ accordion (zero outer box) */}
      <section aria-label="Frequently asked questions" className="grid gap-8 border-t border-[#dde3ec] pt-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="font-display text-2xl font-bold text-[#0f172a] sm:text-3xl">
            FAQ
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#475569]">
            Quick answers on where the data comes from, how often it updates, and how exports work.
          </p>
        </div>

        <div className="divide-y divide-[#dde3ec] border-y border-[#dde3ec] lg:col-span-8">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left"
                >
                  <span className="text-[15px] font-semibold text-[#0f172a]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#64748b] transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-[#1d4ed8]' : ''
                    }`}
                  />
                </button>
                {isOpen ? (
                  <p className="pb-4 pr-8 text-[14px] leading-relaxed text-[#475569]">
                    {item.a}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </section>

      {/* Single bold CTA anchor at bottom */}
      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#0f172a] px-7 py-10 text-white sm:px-10">
        <div>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">
            Start exploring real startup data.
          </h2>
          <p className="mt-1.5 text-sm text-[#cbd5e1]">
            Jump right into any tracker—free, fast, and no sign-up needed.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenTab('shark-tank')}
          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-[10px] bg-white px-5 text-sm font-semibold text-[#0f172a] transition-transform duration-150 hover:bg-[#f1f5f9] active:scale-[0.97]"
        >
          Open Shark Tank tracker
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>
    </div>
  );
}
