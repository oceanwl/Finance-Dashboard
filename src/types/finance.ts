export type GroupKey = 'income' | 'liquid_assets' | 'non_liquid_assets' | 'liabilities';

export type DashboardMode = 'overall' | 'entry';
export type MobileTab = 'overall' | 'matrix' | 'entry' | 'tools';
export type ThemeMode = 'light' | 'dark';
export type DarkPreset = 'midnight' | 'obsidian' | 'nordic' | 'espresso';
export type AccentId = 'indigo' | 'emerald' | 'ocean' | 'violet' | 'rose' | 'amber';
export type OverallBasis = 'accumulated' | 'ytd_only' | 'monthly';

export interface SplitRow {
  label: string;
  amount: number;
}

export interface CellEntry {
  amount: number;
  remark: string;
  splits?: SplitRow[];
  hasActual?: boolean;
  auto?: boolean;
}

export interface SchemaItem {
  id: string;
  name: string;
  locked?: boolean;
}

export interface SchemaSubcategory {
  id: string;
  group: GroupKey;
  name: string;
  entryLabel: string;
  color: string;
  carryOpening: boolean;
  items: SchemaItem[];
}

export interface YearStocktake {
  lockedAt: string | null;
  entries: Record<string, CellEntry>;
  adjustments?: Record<string, { amount: number; remark: string }>;
}

export interface YearData {
  startStocktake: {
    lockedAt: string | null;
    entries: Record<string, CellEntry>;
  };
  months: Record<number, Record<string, CellEntry>>;
  endStocktake: YearStocktake;
}

export interface ThemeConfig {
  mode: ThemeMode;
  darkPreset: DarkPreset;
  accent: AccentId;
}

export interface SheetSyncConfig {
  url: string;
  tabName: string;
  writeMode: 'merge' | 'replace';
}

export interface DashboardState {
  mode: DashboardMode;
  selectedYear: number;
  cutoffMonth: number;
  overallBasis: OverallBasis;
  summaryMonth: number;
  entryView: 'monthly' | 'matrix';
  selectedMonth: number; // -1 = From prevYear, 0..11 = Jan..Dec, 12 = EOY Stocktake
  entryGroupFilter: string;
  entrySearch: string;
  collapsedSubcats: Record<string, boolean>;
  collapsedMatrixSubcats: Record<string, boolean>;
  sheetSync: SheetSyncConfig;
  isDemoData: boolean;
  theme: ThemeConfig;
  schemaVersion: number;
  schema: SchemaSubcategory[];
  years: Record<number, YearData>;
}

export interface ItemRemark {
  month: string;
  remark: string;
  amount: number;
}

export interface ItemAnalytics {
  id: string;
  name: string;
  opening: number;
  openingRemark: string;
  ytd: number;
  monthVal: number;
  monthRemark: string;
  fullYear: number;
  recorded: number;
  eoyHasActual: boolean;
  eoyActual: number;
  eoyRemark: string;
  eoySplits: SplitRow[];
  eoyDiff: number;
  adj: number;
  adjRemark: string;
  accumulated: number;
  closing: number;
  barValue: number;
  activeMonths: number;
  remarksList: ItemRemark[];
  monthly: CellEntry[];
}

export interface SubcatAnalytics {
  id: string;
  group: GroupKey;
  name: string;
  entryLabel: string;
  color: string;
  carryOpening: boolean;
  opening: number;
  ytd: number;
  monthVal: number;
  fullYear: number;
  recorded: number;
  eoyDiff: number;
  adj: number;
  accumulated: number;
  closing: number;
  barValue: number;
  monthlySeries: number[];
  items: ItemAnalytics[];
}

export interface GroupAnalytics {
  totalBar: number;
  opening: number;
  ytd: number;
  monthTotal: number;
  adj: number;
  fullEoyDiff: number;
  closing: number;
  accumulated: number;
  monthlySeries: number[];
  subcats: SubcatAnalytics[];
}

export interface YearAnalytics {
  yrObj: YearData;
  groups: Record<GroupKey, GroupAnalytics>;
  activeEntriesCount: number;
  summaryMonth: number;
}

export interface SheetNewItemDesc {
  tempId: string;
  subId: string;
  name: string;
  insertAfterId: string | null;
}

export interface SheetItemAccumulator {
  sub: SchemaSubcategory;
  it: SchemaItem;
  isNew: boolean;
  cells: Map<number, { amount: number; remark: string }>;
}

export interface SheetImportPlan {
  error?: string;
  layoutKind?: 'matrix' | 'log' | 'single';
  itemMap?: Map<string, SheetItemAccumulator>;
  newItems?: SheetNewItemDesc[];
  unmatched?: string[];
  touchedPeriods?: number[];
  totalCells?: number;
}
