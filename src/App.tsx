import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  Check,
  Coffee,
  Compass,
  Flame,
  IndianRupee,
  Radar,
  Rocket,
  Share2,
  Star,
  Users,
} from 'lucide-react';
import type {
  AiJobIndia,
  AiLabAlumnus,
  RadarDatasetMeta,
  SharkTankStartup,
  StartupDirectory,
  TrackerTab,
  XLaunch,
  YcFounder,
} from './types/radar';
import { SegmentedTabs, type SegmentedTabItem } from './components/ui/SegmentedTabs';
import { LandingPage } from './components/LandingPage';
import { SharkTankTracker } from './components/trackers/SharkTankTracker';
import { IndiaFundingTracker } from './components/trackers/IndiaFundingTracker';
import { YcFoundersTracker } from './components/trackers/YcFoundersTracker';
import { AiJobsTracker } from './components/trackers/AiJobsTracker';
import { DirectoriesTracker } from './components/trackers/DirectoriesTracker';
import { XLaunchesTracker } from './components/trackers/XLaunchesTracker';
import { AiAlumniTracker } from './components/trackers/AiAlumniTracker';

interface TabMeta {
  id: TrackerTab;
  label: string;
  headline: string;
  lead: string;
  icon: typeof Flame;
  dataFile: string;
}

const TABS: TabMeta[] = [
  {
    id: 'shark-tank',
    label: 'Tank',
    headline: 'What happened after the Shark Tank pitch',
    lead: 'Every startup from seasons 1 to 5: compare on-air deals with what actually closed, who raised next, and who shut down.',
    icon: Flame,
    dataFile: '/data/shark-tank-india.json',
  },
  {
    id: 'india-funding',
    label: 'Funding',
    headline: 'Indian startup funding, companies and founders',
    lead: 'Explore venture funding rounds, funded startups, exits, and verified founder moves across India.',
    icon: IndianRupee,
    dataFile: '/data/india-funding-rounds.json',
  },
  {
    id: 'yc-founders',
    label: 'YC',
    headline: 'Y Combinator founders with work emails',
    lead: 'Browse YC founders from 2020 to Fall 2026 batches with verified emails, industries, locations, and one-click copy.',
    icon: Award,
    dataFile: '/data/yc-founders.json',
  },
  {
    id: 'ai-jobs',
    label: 'Jobs',
    headline: 'Live AI jobs in India',
    lead: 'Daily LinkedIn AI, ML, GenAI, and Data Science roles across Bengaluru, Hyderabad, Pune, Mumbai, Delhi NCR, and Remote.',
    icon: Briefcase,
    dataFile: '/data/ai-jobs-india.json',
  },
  {
    id: 'directories',
    label: 'Directories',
    headline: 'Where founders launch in 2026',
    lead: 'Filter launch platforms, AI tool directories, and MCP listings by Domain Rating, 3-month traffic trend, and AI referral share.',
    icon: Compass,
    dataFile: '/data/directories.json',
  },
  {
    id: 'x-launches',
    label: 'Launches',
    headline: 'Launches that broke past usual reach',
    lead: 'Ranked by how far each 2026 launch beat its account’s normal views, complete with video formats, hooks, and transcripts.',
    icon: Rocket,
    dataFile: '/data/x-launches.json',
  },
  {
    id: 'alumni',
    label: 'Alumni',
    headline: 'Where OpenAI and Anthropic alumni went next',
    lead: 'Track former researchers, engineers, and leaders—what they founded, how long they stayed, and which companies raised in 2026.',
    icon: Users,
    dataFile: '/data/ai-lab-alumni.json',
  },
];

const ROUTE_TO_TAB: Record<string, TrackerTab> = {
  '/shark-tank': 'shark-tank',
  '/funding': 'india-funding',
  '/yc': 'yc-founders',
  '/jobs': 'ai-jobs',
  '/directories': 'directories',
  '/launches': 'x-launches',
  '/alumni': 'alumni',
};

const TAB_TO_ROUTE: Record<TrackerTab, string> = {
  'shark-tank': '/shark-tank',
  'india-funding': '/funding',
  'yc-founders': '/yc',
  'ai-jobs': '/jobs',
  directories: '/directories',
  'x-launches': '/launches',
  alumni: '/alumni',
};

function getInitialTab(): TrackerTab | null {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (ROUTE_TO_TAB[path]) return ROUTE_TO_TAB[path];
  // Backward-compat redirect for old ?tab= links
  const param = new URLSearchParams(window.location.search).get('tab');
  if (
    param === 'shark-tank' ||
    param === 'india-funding' ||
    param === 'yc-founders' ||
    param === 'ai-jobs' ||
    param === 'directories' ||
    param === 'x-launches' ||
    param === 'alumni'
  ) {
    return param;
  }
  return null;
}

function ShareButton() {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <button type="button" onClick={handleShare} className="btn btn-sm shrink-0">
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#047857]" />
          Copied
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" />
          Share
        </>
      )}
    </button>
  );
}

export function App() {
  const [activeTab, setActiveTab] = useState<TrackerTab | null>(getInitialTab);
  const [meta, setMeta] = useState<RadarDatasetMeta | null>(null);
  const [sharkTank, setSharkTank] = useState<SharkTankStartup[] | null>(null);
  const [ycFounders, setYcFounders] = useState<YcFounder[] | null>(null);
  const [aiJobs, setAiJobs] = useState<AiJobIndia[] | null>(null);
  const [directories, setDirectories] = useState<StartupDirectory[] | null>(null);
  const [xLaunches, setXLaunches] = useState<XLaunch[] | null>(null);
  const [alumni, setAlumni] = useState<AiLabAlumnus[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const navigateTo = useCallback((tab: TrackerTab | null) => {
    const nextPath = tab ? TAB_TO_ROUTE[tab] : '/';
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  }, []);

  // Support browser back/forward buttons
  useEffect(() => {
    const onPopState = () => {
      setActiveTab(getInitialTab());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Normalize old ?tab=... URLs to clean paths on initial load
  useEffect(() => {
    const target = activeTab ? TAB_TO_ROUTE[activeTab] : '/';
    if (window.location.search.includes('tab=') || (activeTab && window.location.pathname !== target)) {
      window.history.replaceState({}, '', target);
    }
  }, [activeTab]);

  useEffect(() => {
    let cancelled = false;
    async function loadMeta() {
      try {
        const res = await fetch('/data/meta.json');
        if (!res.ok) return;
        const json = (await res.json()) as RadarDatasetMeta;
        if (!cancelled) setMeta(json);
      } catch {
        // Non-fatal
      }
    }
    loadMeta();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeTab) return;
    let cancelled = false;
    const config = TABS.find((t) => t.id === activeTab);
    if (!config) return;

    const alreadyLoaded =
      activeTab === 'india-funding' ||
      (activeTab === 'shark-tank' && sharkTank !== null) ||
      (activeTab === 'yc-founders' && ycFounders !== null) ||
      (activeTab === 'ai-jobs' && aiJobs !== null) ||
      (activeTab === 'directories' && directories !== null) ||
      (activeTab === 'x-launches' && xLaunches !== null) ||
      (activeTab === 'alumni' && alumni !== null);

    if (alreadyLoaded) {
      setError(null);
      return;
    }

    async function loadTabData() {
      setError(null);
      try {
        const res = await fetch(config!.dataFile);
        if (!res.ok) throw new Error(`Could not load ${config!.dataFile} (${res.status})`);
        const rows = await res.json();
        if (cancelled) return;
        if (activeTab === 'shark-tank') setSharkTank(rows as SharkTankStartup[]);
        if (activeTab === 'yc-founders') setYcFounders(rows as YcFounder[]);
        if (activeTab === 'ai-jobs') setAiJobs(rows as AiJobIndia[]);
        if (activeTab === 'directories') setDirectories(rows as StartupDirectory[]);
        if (activeTab === 'x-launches') setXLaunches(rows as XLaunch[]);
        if (activeTab === 'alumni') setAlumni(rows as AiLabAlumnus[]);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load dataset');
        }
      }
    }

    loadTabData();
    return () => {
      cancelled = true;
    };
  }, [activeTab, sharkTank, ycFounders, aiJobs, directories, xLaunches, alumni]);

  const currentTab = activeTab ? TABS.find((t) => t.id === activeTab) ?? null : null;
  const tabItems = useMemo<SegmentedTabItem[]>(
    () =>
      TABS.map((t) => ({
        id: t.id,
        label: t.label,
        icon: t.icon,
      })),
    []
  );

  const totalRecords = meta
    ? Object.values(meta.counts).reduce((sum, n) => sum + n, 0)
    : null;

  const isLoading =
    activeTab !== null &&
    ((activeTab === 'shark-tank' && sharkTank === null) ||
      (activeTab === 'yc-founders' && ycFounders === null) ||
      (activeTab === 'ai-jobs' && aiJobs === null) ||
      (activeTab === 'directories' && directories === null) ||
      (activeTab === 'x-launches' && xLaunches === null) ||
      (activeTab === 'alumni' && alumni === null));

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#0f172a]">
      {/* Crafted single-bar navbar: logo left, concise links + Share right */}
      <header className="sticky top-0 z-30 border-b border-[#e2e8f0] bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigateTo(null);
            }}
            className="flex shrink-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d4ed8]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0f172a] text-white">
              <Radar className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <span className="font-display text-[15.5px] font-bold tracking-tight text-[#0f172a]">
              FounderOS
            </span>
          </a>

          <div className="flex h-full items-center gap-4">
            <nav className="hidden h-full items-stretch lg:flex" aria-label="Primary navigation">
              <SegmentedTabs
                items={tabItems}
                activeId={activeTab}
                onChange={(next) => navigateTo(next)}
              />
            </nav>

            <span className="hidden h-4 w-px bg-[#e2e8f0] lg:block" aria-hidden="true" />

            <div className="flex shrink-0 items-center gap-2">
              <a
                href="https://github.com/itstheanurag/founderos"
                target="_blank"
                rel="noreferrer"
                className="btn btn-sm"
                aria-label="Star FounderOS on GitHub"
              >
                <Star className="h-3.5 w-3.5 fill-[#f59e0b] text-[#d97706]" />
                Star
              </a>
              <ShareButton />
            </div>
          </div>
        </div>

        {/* Mobile/tablet scrollable underline row */}
        <div className="h-11 border-t border-[#eef1f5] px-2 sm:px-6 lg:hidden">
          <SegmentedTabs
            items={tabItems}
            activeId={activeTab}
            onChange={(next) => navigateTo(next)}
          />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 pb-16 sm:px-6 sm:pt-8">
        {!activeTab || !currentTab ? (
          <div key="landing" className="panel-fade">
            <LandingPage meta={meta} onOpenTab={(tab) => navigateTo(tab)} />
          </div>
        ) : (
          <>
            <section className="mb-6">
              <div className="max-w-2xl">
                <h1 className="font-display text-2xl font-bold leading-[1.15] text-[#0f172a] sm:text-3xl">
                  {currentTab.headline}
                </h1>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#475569]">
                  {currentTab.lead}
                </p>
              </div>
            </section>

            {/* Opacity-only fade so fixed-position drawers are never trapped */}
            <div key={activeTab} className="panel-fade">
              {error ? (
                <div className="sheet px-6 py-10 text-center text-sm font-medium text-[#be123c]">
                  {error}
                </div>
              ) : isLoading ? (
                <div className="sheet px-6 py-16 text-center text-sm text-[#475569]">
                  Loading {currentTab.label}…
                </div>
              ) : (
                <>
                  {activeTab === 'shark-tank' && sharkTank ? (
                    <SharkTankTracker data={sharkTank} />
                  ) : null}
                  {activeTab === 'india-funding' ? <IndiaFundingTracker /> : null}
                  {activeTab === 'yc-founders' && ycFounders ? (
                    <YcFoundersTracker data={ycFounders} />
                  ) : null}
                  {activeTab === 'ai-jobs' && aiJobs ? (
                    <AiJobsTracker data={aiJobs} />
                  ) : null}
                  {activeTab === 'directories' && directories ? (
                    <DirectoriesTracker data={directories} />
                  ) : null}
                  {activeTab === 'x-launches' && xLaunches ? (
                    <XLaunchesTracker data={xLaunches} />
                  ) : null}
                  {activeTab === 'alumni' && alumni ? (
                    <AiAlumniTracker data={alumni} />
                  ) : null}
                </>
              )}
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-[#e2e8f0] bg-white pt-10 pb-24 sm:pb-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-8 pb-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0f172a] text-white">
                  <Radar className="h-4 w-4" strokeWidth={2.2} />
                </span>
                <span className="font-display text-[16px] font-bold text-[#0f172a]">
                  FounderOS
                </span>
              </div>
              <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-[#475569]">
                A fast, free multi-tracker hub aggregating Shark Tank India, Indian VC funding, YC founders, AI jobs, launch directories, 2026 X launches, and AI lab alumni.
              </p>
              <div className="tabular-nums mt-3 text-xs font-medium text-[#64748b]">
                {totalRecords !== null ? `${totalRecords.toLocaleString()} indexed records` : ''}
                {meta?.syncedAt ? ` · Updated ${meta.syncedAt.slice(0, 10)}` : ''}
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#0f172a]">
                Trackers
              </div>
              <ul className="mt-3 space-y-2 text-[13px] text-[#475569]">
                {TABS.map((t) => (
                  <li key={t.id}>
                    <button
                      type="button"
                      onClick={() => navigateTo(t.id)}
                      className="cursor-pointer transition-colors hover:text-[#1d4ed8]"
                    >
                      {t.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#0f172a]">
                Links
              </div>
              <ul className="mt-3 space-y-2 text-[13px] text-[#475569]">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo(null)}
                    className="cursor-pointer transition-colors hover:text-[#1d4ed8]"
                  >
                    Overview
                  </button>
                </li>
                <li>
                  <a
                    href="https://mindcase.co/break-the-feed"
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-[#1d4ed8]"
                  >
                    Break the Feed
                  </a>
                </li>
                <li>
                  <a
                    href="https://mindcase.co"
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-[#1d4ed8]"
                  >
                    Mindcase Data APIs
                  </a>
                </li>
                <li>
                  <a
                    href="https://buymeacoffee.com/itstheanurag"
                    target="_blank"
                    rel="noreferrer"
                    className="transition-colors hover:text-[#1d4ed8]"
                  >
                    Buy me a coffee
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-5 text-xs text-[#64748b]">
            <span>© {new Date().getFullYear()} FounderOS. Data sourced from Mindcase public APIs.</span>
            <span>Free to browse · Export any view as CSV</span>
          </div>
        </div>
      </footer>

      {/* Floating bottom-right badges (compact on mobile so content stays unobstructed) */}
      <div className="fixed right-3 bottom-3 z-40 flex flex-col items-end gap-1.5 sm:right-4 sm:bottom-4 sm:gap-2">
        {/* Replace this placeholder with the exact official badge snippet from mindcase.co/break-the-feed after submitting */}
        <a
          href="https://mindcase.co/break-the-feed"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd5e1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0f172a] shadow-[0_6px_20px_-4px_rgba(15,23,42,0.18)] transition-colors hover:border-[#1d4ed8] hover:text-[#1d4ed8] sm:px-3.5 sm:py-1.5 sm:text-[12px]"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#1d4ed8] sm:h-2 sm:w-2" aria-hidden="true" />
          Built with Mindcase
        </a>
        <a
          href="https://buymeacoffee.com/itstheanurag"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full border border-[#f59e0b]/40 bg-[#ffdd00] px-2.5 py-1 text-[11px] font-bold text-[#111827] shadow-[0_6px_20px_-4px_rgba(15,23,42,0.2)] transition-transform duration-150 hover:bg-[#ffe438] active:scale-[0.97] sm:px-3.5 sm:py-1.5 sm:text-[12px]"
        >
          <Coffee className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.3} />
          Buy me a coffee
        </a>
      </div>
    </div>
  );
}

export default App;
