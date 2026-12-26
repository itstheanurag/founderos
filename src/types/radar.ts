export type TrackerTab =
  | 'shark-tank'
  | 'india-funding'
  | 'yc-founders'
  | 'ai-jobs'
  | 'directories'
  | 'x-launches'
  | 'alumni';

export interface FounderLink {
  name: string;
  linkedinUrl: string | null;
}

export interface SharkTankStartup {
  companyId: string;
  company: string;
  description: string | null;
  category: string | null;
  season: number | null;
  episode: number | null;
  city: string | null;
  gotDealOnAir: boolean;
  dealTerms: string | null;
  dealClosed: string | null;
  valuationOnShowCr: number | null;
  sharks: string[];
  status: string | null;
  acquiredBy: string | null;
  latestUpdate: string | null;
  latestUpdateDate: string | null;
  fundingAfterShow: string | null;
  latestRevenue: string | null;
  website: string | null;
  sourceUrl: string | null;
  founders: FounderLink[];
  mcaStatus: string | null;
  lastAgm: string | null;
}

export interface StartupDirectory {
  domain: string;
  name: string;
  category: string | null;
  submitUrl: string | null;
  domainRating: number | null;
  monthlyVisits: number | null;
  previousMonthVisits: number | null;
  twoMonthsAgoVisits: number | null;
  trafficMonth: string | null;
  trafficTrendPct: number | null;
  aiTrafficPct: number | null;
  topCountry: string | null;
  globalRank: number | null;
  metricsFor: string | null;
  costToList: string | null;
  dofollow: string | null;
  notes: string | null;
}

export interface XLaunch {
  launchId: string;
  company: string | null;
  product: string | null;
  category: string | null;
  launchType: string | null;
  postedOn: string | null;
  postedBy: string | null;
  handle: string | null;
  followers: number | null;
  views: number | null;
  likes: number | null;
  quotes: number | null;
  bookmarks: number | null;
  reposts: number | null;
  replies: number | null;
  vsUsual: number | null;
  likelyPaidViews: boolean | null;
  hasVideo: boolean;
  hasSpeech: boolean | null;
  videoStyle: string | null;
  videoSeconds: number | null;
  videoUrl: string | null;
  videoShows: string | null;
  mediaType: string | null;
  hookType: string | null;
  firstLine: string | null;
  text: string | null;
  transcript: string | null;
  onScreenText: string | null;
  language: string | null;
  showsProduct: boolean | null;
  postUrl: string | null;
}

export interface AiLabAlumnus {
  personId: string;
  name: string;
  linkedinUrl: string | null;
  headline: string | null;
  lab: string | null;
  roleAtLab: string | null;
  roleArea: string | null;
  joinedLab: string | null;
  leftLab: string | null;
  monthsAtLab: number | null;
  doingNow: string | null;
  currentCompany: string | null;
  currentTitle: string | null;
  currentSince: string | null;
  foundedCompany: string | null;
  foundedWhat: string | null;
  companyWebsite: string | null;
  companyLinkedin: string | null;
  companyFoundedYear: number | null;
  companyEmployees: number | null;
  companyHq: string | null;
  latest2026Round: string | null;
  latest2026RoundSource: string | null;
  location: string | null;
  country: string | null;
  linkedinFollowers: number | null;
  firstSeen: string | null;
}

export interface IndiaFundingRound {
  roundId: string;
  companyId: string;
  company: string;
  sector: string | null;
  date: string | null;
  stage: string | null;
  amountUsd: number | null;
  leadInvestors: string[];
  investors: string[];
}

export interface IndiaFundingCompany {
  companyId: string;
  company: string;
  status: string | null;
  acquirer: string | null;
  exitYear: number | null;
  statusNote: string | null;
  hqCountry: string | null;
  sector: string | null;
  subSector: string | null;
  foundedYear: number | null;
  website: string | null;
  companyLinkedin: string | null;
  description: string | null;
  rounds: number | null;
  totalRaisedUsd: number | null;
  firstRoundDate: string | null;
  lastRoundDate: string | null;
  lastRoundStage: string | null;
  lastRoundUsd: number | null;
  leadInvestors: string[];
  allInvestors: string[];
  founders: string[];
  founderLinkedins: string[];
}

export interface IndiaFundingFounder {
  founderId: string;
  companyId: string;
  company: string;
  founder: string;
  linkedinUrl: string | null;
  titleAtCompany: string | null;
  startedAtCompany: string | null;
  leftCompany: string | null;
  stillAtCompany: boolean | null;
  nowTitle: string | null;
  nowCompany: string | null;
  linkedinFollowers: number | null;
  education: string | null;
  headline: string | null;
}

export interface YcFounder {
  urlSlug: string;
  fullName: string;
  title: string | null;
  currentCompany: string | null;
  email: string | null;
  companyBatch: string | null;
  companyBatchName: string | null;
  companyOneLiner: string | null;
  ycParentIndustries: string[];
  companyTeamSize: number | null;
  companyLocation: string | null;
  companyCountry: string | null;
  companyYcdcStatus: string | null;
  linkedinUrl: string | null;
  twitterUrl: string | null;
  companyWebsite: string | null;
  companyLinkedinUrl: string | null;
  ycUrl: string | null;
  companyUrl: string | null;
}

export interface AiJobIndia {
  jobId: string;
  jobTitle: string;
  companyName: string | null;
  companyUrl: string | null;
  companyWebsite: string | null;
  companyType: string | null;
  companyEmployees: number | null;
  metro: string | null;
  city: string | null;
  state: string | null;
  roleType: string | null;
  workplaceType: string | null;
  employmentType: string | null;
  experienceLevel: string | null;
  applicants: number | null;
  easyApply: boolean | null;
  postedAt: string | null;
  jobUrl: string | null;
  applyUrl: string | null;
  description: string | null;
}

export interface RadarDatasetMeta {
  mode: 'sample' | 'live';
  syncedAt: string;
  source: string;
  counts: Record<TrackerTab, number>;
  expectedTotals: Record<TrackerTab, number>;
}
