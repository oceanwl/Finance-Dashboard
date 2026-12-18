import type {
  AccentId,
  CellEntry,
  DashboardState,
  GroupAnalytics,
  GroupKey,
  ItemAnalytics,
  SchemaSubcategory,
  SubcatAnalytics,
  YearAnalytics,
  YearData,
} from '../types/finance';

export const STORAGE_KEY = 'pf_dashboard_v1';
export const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const ACCENTS: { id: AccentId; hex: string; label: string }[] = [
  { id: 'indigo', hex: '#4F46E5', label: 'Indigo' },
  { id: 'emerald', hex: '#10B981', label: 'Emerald' },
  { id: 'ocean', hex: '#0EA5E9', label: 'Ocean' },
  { id: 'violet', hex: '#8B5CF6', label: 'Violet' },
  { id: 'rose', hex: '#F43F5E', label: 'Rose' },
  { id: 'amber', hex: '#F59E0B', label: 'Amber' },
];

export const AUTO_SAVING_ID = 'bk_auto_saving';

export function isAutoSavingItem(itemId: string): boolean {
  return itemId === AUTO_SAVING_ID;
}

export const MAIN_GROUPS: Record<GroupKey, { id: GroupKey; name: string; color: string }> = {
  income: { id: 'income', name: 'Income', color: '#D97706' },
  liquid_assets: { id: 'liquid_assets', name: 'Liquid Asset', color: '#4F46E5' },
  non_liquid_assets: { id: 'non_liquid_assets', name: 'Non-Liquid Asset', color: '#10B981' },
  liabilities: { id: 'liabilities', name: 'Liabilities', color: '#F43F5E' },
};

export const GROUP_CATEGORY_PALETTES: Record<GroupKey, string[]> = {
  income: ['#D97706', '#F59E0B', '#EA580C', '#CA8A04', '#B45309', '#FB923C'],
  liquid_assets: ['#4F46E5', '#0EA5E9', '#38BDF8', '#6366F1', '#2563EB', '#0284C7'],
  non_liquid_assets: ['#10B981', '#8B5CF6', '#14B8A6', '#059669', '#A855F7', '#0D9488'],
  liabilities: ['#F43F5E', '#F59E0B', '#DC2626', '#EC4899', '#E11D48', '#FB7185'],
};

export function isAssetGroup(groupKey: string): boolean {
  return groupKey === 'liquid_assets' || groupKey === 'non_liquid_assets';
}

export function getGroupDisplayName(groupKey: GroupKey): string {
  return MAIN_GROUPS[groupKey]?.name || 'Other';
}

export function getDefaultSchema(): SchemaSubcategory[] {
  return [
    {
      id: 'inc_salary',
      group: 'income',
      name: 'Salary',
      entryLabel: 'Salary',
      color: '#D97706',
      carryOpening: false,
      items: [
        { id: 'inc_sal_main', name: 'Monthly Salary' },
        { id: 'inc_sal_bonus', name: 'Bonus / Variable' },
        { id: 'inc_sal_other', name: 'Others' },
      ],
    },
    {
      id: 'inc_div_int',
      group: 'income',
      name: 'Dividend and interest',
      entryLabel: 'Dividend and interest',
      color: '#F59E0B',
      carryOpening: false,
      items: [
        { id: 'inc_di_div', name: 'Dividends' },
        { id: 'inc_di_int', name: 'Bank / Bond Interest' },
        { id: 'inc_di_other', name: 'Others' },
      ],
    },
    {
      id: 'inc_others',
      group: 'income',
      name: 'Others',
      entryLabel: 'Others (Income)',
      color: '#EA580C',
      carryOpening: false,
      items: [{ id: 'inc_oth_main', name: 'Other Income' }],
    },
    {
      id: 'shares',
      group: 'liquid_assets',
      name: 'Shares',
      entryLabel: 'Shares',
      color: '#4F46E5',
      carryOpening: true,
      items: [
        { id: 'sh_sg', name: 'SG Equities' },
        { id: 'sh_global', name: 'US / Global Equities' },
        { id: 'sh_div', name: 'Dividends & Distributions' },
        { id: 'sh_other', name: 'Others' },
      ],
    },
    {
      id: 'bank_savings',
      group: 'liquid_assets',
      name: 'Bank',
      entryLabel: 'Bank',
      color: '#0EA5E9',
      carryOpening: true,
      items: [
        { id: AUTO_SAVING_ID, name: 'Saving', locked: true },
        { id: 'bk_main', name: 'Checking / Salary Account' },
        { id: 'bk_hy', name: 'High-Yield Savings' },
        { id: 'bk_fd', name: 'Fixed Deposit / T-Bills' },
        { id: 'bk_other', name: 'Others' },
      ],
    },
    {
      id: 'liquid_others',
      group: 'liquid_assets',
      name: 'Others',
      entryLabel: 'Others (Liquid)',
      color: '#38BDF8',
      carryOpening: true,
      items: [
        { id: 'lq_fx', name: 'Cash / Multi-Currency Wallet' },
        { id: 'lq_other', name: 'Others' },
      ],
    },
    {
      id: 'cpf',
      group: 'non_liquid_assets',
      name: 'CPF',
      entryLabel: 'CPF',
      color: '#10B981',
      carryOpening: true,
      items: [
        { id: 'cpf_oa', name: 'Ordinary Account (OA)' },
        { id: 'cpf_sa', name: 'Special Account (SA)' },
        { id: 'cpf_ma', name: 'MediSave Account (MA)' },
        { id: 'cpf_other', name: 'Others' },
      ],
    },
    {
      id: 'srs',
      group: 'non_liquid_assets',
      name: 'SRS',
      entryLabel: 'SRS',
      color: '#8B5CF6',
      carryOpening: true,
      items: [
        { id: 'srs_inv', name: 'SRS Invested' },
        { id: 'srs_cash', name: 'SRS Cash Balance' },
        { id: 'srs_other', name: 'Others' },
      ],
    },
    {
      id: 'non_liquid_others',
      group: 'non_liquid_assets',
      name: 'Others',
      entryLabel: 'Others (Non-Liquid)',
      color: '#14B8A6',
      carryOpening: true,
      items: [
        { id: 'nlq_endow', name: 'Endowment / Bonds' },
        { id: 'nlq_other', name: 'Others' },
      ],
    },
    {
      id: 'general_spending',
      group: 'liabilities',
      name: 'General Spending',
      entryLabel: 'General Spending',
      color: '#F43F5E',
      carryOpening: false,
      items: [
        { id: 'sp_gen', name: 'General spending' },
        { id: 'sp_big', name: 'Big ticket item' },
        { id: 'sp_other', name: 'Others' },
      ],
    },
    {
      id: 'recurrence_spending',
      group: 'liabilities',
      name: 'Recurrence spending',
      entryLabel: 'Recurrence spending',
      color: '#F59E0B',
      carryOpening: false,
      items: [
        { id: 'rc_ins', name: 'Insurance' },
        { id: 'rc_tax', name: 'Tax' },
        { id: 'rc_sub', name: 'Subscription' },
        { id: 'rc_other', name: 'Others' },
      ],
    },
    {
      id: 'loans',
      group: 'liabilities',
      name: 'Loans',
      entryLabel: 'Loans',
      color: '#DC2626',
      carryOpening: true,
      items: [
        { id: 'ln_house', name: 'Housing' },
        { id: 'ln_other', name: 'Others' },
      ],
    },
  ];
}

export function migrateSchema(rawSchema: unknown, schemaVersion = 1): SchemaSubcategory[] {
  if (!Array.isArray(rawSchema) || rawSchema.length === 0) return getDefaultSchema();
  const defaults = getDefaultSchema();
  const hadIncomeGroup = rawSchema.some(
    (s: SchemaSubcategory) => s.group === 'income' || String(s.id || '').startsWith('inc_')
  );
  const isModernSchema = schemaVersion >= 2 || hadIncomeGroup;

  const migrated: SchemaSubcategory[] = rawSchema.map((sub: SchemaSubcategory) => {
    const copy: SchemaSubcategory = {
      ...sub,
      items: Array.isArray(sub.items) ? sub.items.map((x) => ({ ...x })) : [],
    };
    if (copy.id === 'bank_savings' || copy.name === 'Bank Savings' || copy.name === 'Bank Saving') {
      copy.name = 'Bank';
      copy.entryLabel = 'Bank';
    }
    if (copy.id === 'general_spending' && (copy.entryLabel === 'Spending' || copy.name === 'General spending')) {
      copy.name = 'General Spending';
      copy.entryLabel = 'General Spending';
    }
    if (copy.id === 'inc_salary') {
      copy.group = 'income';
      copy.color = copy.color || '#D97706';
    } else if (copy.id === 'inc_div_int') {
      copy.group = 'income';
      copy.color = copy.color || '#F59E0B';
    } else if (copy.id === 'inc_others') {
      copy.group = 'income';
      copy.color = copy.color || '#EA580C';
    } else if (copy.group === 'income') {
      copy.group = 'income';
    } else if (copy.id === 'cpf' || copy.id === 'srs' || copy.id === 'non_liquid_others') {
      copy.group = 'non_liquid_assets';
    } else if (
      copy.id === 'shares' ||
      copy.id === 'bank_savings' ||
      copy.id === 'liquid_others' ||
      (copy.group as string) === 'assets'
    ) {
      copy.group = 'liquid_assets';
    } else if (!MAIN_GROUPS[copy.group]) {
      copy.group = 'liabilities';
    }
    return copy;
  });

  if (!isModernSchema) {
    const incomeDefaults = defaults.filter((s) => s.group === 'income');
    for (let k = incomeDefaults.length - 1; k >= 0; k--) {
      const defInc = incomeDefaults[k];
      if (!migrated.some((s) => s.id === defInc.id)) {
        migrated.unshift(defInc);
      }
    }
    if (!migrated.some((s) => s.id === 'liquid_others')) {
      const defLiqOther = defaults.find((s) => s.id === 'liquid_others');
      if (defLiqOther) {
        let lastLiqIdx = -1;
        migrated.forEach((s, i) => {
          if (s.group === 'liquid_assets') lastLiqIdx = i;
        });
        migrated.splice(lastLiqIdx >= 0 ? lastLiqIdx + 1 : 0, 0, defLiqOther);
      }
    }
    if (!migrated.some((s) => s.id === 'non_liquid_others')) {
      const defNonLiqOther = defaults.find((s) => s.id === 'non_liquid_others');
      if (defNonLiqOther) {
        let lastNonLiqIdx = -1;
        migrated.forEach((s, i) => {
          if (s.group === 'non_liquid_assets') lastNonLiqIdx = i;
        });
        migrated.splice(lastNonLiqIdx >= 0 ? lastNonLiqIdx + 1 : migrated.length, 0, defNonLiqOther);
      }
    }
  }

  migrated.forEach((s) => {
    if (s.id !== 'bank_savings') {
      s.items = s.items.filter((it) => it.id !== AUTO_SAVING_ID);
    }
  });
  const bankSub = migrated.find((s) => s.id === 'bank_savings');
  if (bankSub) {
    const existingAuto = bankSub.items.find((it) => it.id === AUTO_SAVING_ID);
    if (existingAuto) {
      existingAuto.name = 'Saving';
      existingAuto.locked = true;
    } else {
      bankSub.items.unshift({ id: AUTO_SAVING_ID, name: 'Saving', locked: true });
    }
  }
  return migrated;
}

export function createEmptyYear(): YearData {
  const months: Record<number, Record<string, CellEntry>> = {};
  for (let m = 0; m < 12; m++) months[m] = {};
  return {
    startStocktake: { lockedAt: null, entries: {} },
    months,
    endStocktake: { lockedAt: null, entries: {}, adjustments: {} },
  };
}

export function buildSampleYear2026(): YearData {
  const y = createEmptyYear();
  y.startStocktake.lockedAt = '2026-01-02';
  y.startStocktake.entries = {
    sh_sg: { amount: 24500, remark: 'STI ETF & local REITs opening' },
    sh_global: { amount: 42000, remark: 'VWRA / S&P 500 core portfolio' },
    sh_div: { amount: 0, remark: '' },
    bk_main: { amount: 8500, remark: 'DBS Multiplier working balance' },
    bk_hy: { amount: 26000, remark: 'Emergency fund (6 months)' },
    bk_fd: { amount: 15000, remark: '6-month SG T-Bill tranche' },
    lq_fx: { amount: 1800, remark: 'Multi-currency travel & cash wallet' },
    cpf_oa: { amount: 48200, remark: 'CPF Jan statement OA' },
    cpf_sa: { amount: 29400, remark: 'CPF Jan statement SA' },
    cpf_ma: { amount: 18600, remark: 'CPF Jan statement MA' },
    srs_inv: { amount: 15300, remark: 'Endowus SRS index fund' },
    srs_cash: { amount: 1200, remark: 'Uninvested SRS cash' },
    nlq_endow: { amount: 6000, remark: 'Singapore Savings Bonds (SSB)' },
    ln_house: { amount: 0, remark: 'Tracking annual housing loan repayments' },
  };

  for (let m = 0; m <= 10; m++) {
    const mo = y.months[m];
    mo.inc_sal_main = { amount: 7600, remark: 'Monthly take-home salary' };
    if (m === 6 || m === 10) {
      mo.inc_sal_bonus = {
        amount: 4000,
        remark: m === 6 ? 'Mid-year performance bonus' : 'Year-end AWS / bonus',
      };
    }
    if (m === 2 || m === 5 || m === 8) {
      mo.inc_di_div = { amount: 420 + m * 25, remark: 'Quarterly ETF & REIT dividends' };
    }
    mo.inc_di_int = { amount: 165, remark: 'High-yield account & T-Bill interest' };
    if (m === 0 || m === 10) {
      mo.inc_oth_main = { amount: 250, remark: 'Card cashback & rebates' };
    }

    mo.sh_sg = { amount: m % 2 === 0 ? 500 : 0, remark: m % 2 === 0 ? 'Bi-monthly SG REIT top-up' : '' };
    mo.sh_global = { amount: 1200, remark: 'Monthly DCA global ETF' };
    if (m === 2 || m === 5 || m === 8) {
      mo.sh_div = { amount: 420 + m * 25, remark: 'Quarterly dividend payout reinvested' };
    }
    mo.bk_main = { amount: 350, remark: 'Net cash buffer retained' };
    mo.bk_hy = { amount: 600, remark: 'Monthly savings transfer + interest' };
    if (m === 6) {
      mo.bk_fd = { amount: 5000, remark: 'Mid-year bonus allocated to T-Bills' };
    }
    mo.cpf_oa = { amount: 1380, remark: 'Employee + Employer OA contribution' };
    mo.cpf_sa = { amount: 360, remark: 'Monthly SA contribution' };
    mo.cpf_ma = { amount: 480, remark: 'Monthly MA contribution' };
    if (m === 0 || m === 10) {
      mo.srs_inv = {
        amount: 3500,
        remark: m === 0 ? 'Early-year SRS top-up' : 'Nov SRS tax-relief contribution',
      };
    }
    if (m === 4 || m === 9) {
      mo.lq_fx = { amount: 300, remark: 'FX travel wallet top-up' };
    }
    if (m === 3) {
      mo.nlq_endow = { amount: 2000, remark: 'Additional SSB allotment' };
    }

    mo.sp_gen = {
      amount: 1150 + ((m * 73) % 280),
      remark: 'Dining, groceries, transport & daily essentials',
    };
    if (m === 1) {
      mo.sp_big = { amount: 1899, remark: '14" Laptop replacement ($1,699); USB-C Dock ($200)' };
    } else if (m === 5) {
      mo.sp_big = { amount: 2450, remark: 'Mid-year regional flight & hotel package' };
    } else if (m === 10) {
      mo.sp_big = { amount: 980, remark: 'Year-end home appliance replacement' };
    }
    mo.sp_other = {
      amount: m % 3 === 0 ? 140 : 65,
      remark: m % 3 === 0 ? 'Gifts & family gatherings' : 'Misc household items',
    };

    mo.rc_ins = {
      amount: m === 3 ? 1680 : 245,
      remark: m === 3 ? 'Annual HealthShield + monthly life/hospital plan' : 'Monthly life & personal accident policy',
    };
    mo.rc_tax = { amount: 290, remark: 'GIRO monthly IRAS income tax instalment' };
    mo.rc_sub = { amount: 88, remark: 'Cloud storage, mobile plan, streaming & gym' };
    mo.rc_other = {
      amount: m === 0 ? 180 : 45,
      remark: m === 0 ? 'Annual Town Council / conservancy & memberships' : 'Town council conservancy charges',
    };

    mo.ln_house = { amount: 1650, remark: 'Monthly mortgage instalment' };
    mo.ln_other = {
      amount: m < 6 ? 220 : 0,
      remark: m < 6 ? '0% renovation instalment (settled in Jun)' : '',
    };
  }

  y.endStocktake.lockedAt = '2026-12-31';
  y.endStocktake.entries = {
    sh_global: { hasActual: true, amount: 59050, remark: 'YTD unrealized market gain on global ETFs' },
    sh_sg: { hasActual: true, amount: 28140, remark: 'SG portfolio mark-to-market uplift' },
    cpf_sa: { hasActual: true, amount: 34570, remark: '4.0% p.a. CPF SA accrued interest estimate' },
    cpf_oa: { hasActual: true, amount: 64620, remark: '2.5% p.a. CPF OA accrued interest estimate' },
  };
  return y;
}

export function createInitialState(): DashboardState {
  const initial: DashboardState = {
    mode: 'overall',
    selectedYear: 2026,
    cutoffMonth: 11,
    overallBasis: 'accumulated',
    summaryMonth: 10,
    entryView: 'monthly',
    selectedMonth: 10,
    entryGroupFilter: 'all',
    entrySearch: '',
    collapsedSubcats: {},
    collapsedMatrixSubcats: {},
    sheetSync: { url: '', tabName: '', writeMode: 'merge' },
    isDemoData: true,
    theme: { mode: 'light', darkPreset: 'midnight', accent: 'indigo' },
    schemaVersion: 2,
    schema: getDefaultSchema(),
    years: { 2026: buildSampleYear2026() },
  };
  return initial;
}

export function loadPersistedState(): DashboardState {
  const fallback = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      savePersistedState(fallback);
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<DashboardState>;
    const merged: DashboardState = {
      ...fallback,
      ...parsed,
      theme: { ...fallback.theme, ...(parsed.theme || {}) },
      schema: migrateSchema(parsed.schema, parsed.schemaVersion),
      schemaVersion: 2,
      years: parsed.years && typeof parsed.years === 'object' ? parsed.years : { 2026: buildSampleYear2026() },
      collapsedSubcats:
        parsed.collapsedSubcats && typeof parsed.collapsedSubcats === 'object' ? parsed.collapsedSubcats : {},
      collapsedMatrixSubcats:
        parsed.collapsedMatrixSubcats && typeof parsed.collapsedMatrixSubcats === 'object'
          ? parsed.collapsedMatrixSubcats
          : {},
      sheetSync:
        parsed.sheetSync && typeof parsed.sheetSync === 'object'
          ? parsed.sheetSync
          : { url: '', tabName: '', writeMode: 'merge' },
      cutoffMonth: 11,
    };

    if (!Number.isInteger(merged.summaryMonth) || merged.summaryMonth < 0 || merged.summaryMonth > 11) {
      merged.summaryMonth = 10;
    }
    if (!Number.isInteger(merged.selectedMonth) || merged.selectedMonth < -1 || merged.selectedMonth > 12) {
      merged.selectedMonth = 10;
    }
    if (merged.entryView !== 'monthly' && merged.entryView !== 'matrix') {
      merged.entryView = 'monthly';
    }
    if (!merged.years[merged.selectedYear]) {
      merged.years[merged.selectedYear] = createEmptyYear();
    }
    return merged;
  } catch {
    return fallback;
  }
}

export function savePersistedState(st: DashboardState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch (e) {
    console.warn('Failed to persist state:', e);
  }
}

export function fmtMoney(val: number, opts: { decimals?: number; plus?: boolean } = {}): string {
  let n = Number(val) || 0;
  if (opts.decimals === 0) {
    n = Math.round(n);
    if (Object.is(n, -0)) n = 0;
  }
  const abs = Math.abs(n);
  const dec = opts.decimals !== undefined ? opts.decimals : abs % 1 !== 0 ? 2 : 0;
  const formatted = abs.toLocaleString('en-SG', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  const sign = n < 0 ? '-' : opts.plus && n > 0 ? '+' : '';
  return `${sign}$${formatted}`;
}

export function fmtPct(val: number): string {
  if (!isFinite(val)) return '0.0%';
  return `${val.toFixed(1)}%`;
}

export function parseMathAmount(raw: string | number): number {
  if (typeof raw === 'number') return isFinite(raw) ? raw : 0;
  const cleaned = String(raw || '').replace(/[$,\s]/g, '');
  if (!cleaned) return 0;
  if (/^[+-]?\d+(\.\d+)?([+-]\d+(\.\d+)?)*$/.test(cleaned)) {
    const tokens = cleaned.match(/[+-]?\d+(\.\d+)?/g) || [];
    return Math.round(tokens.reduce((acc, t) => acc + parseFloat(t), 0) * 100) / 100;
  }
  const parsed = parseFloat(cleaned);
  return isFinite(parsed) ? Math.round(parsed * 100) / 100 : 0;
}

export function normalizeCellObj(cell?: Partial<CellEntry>): CellEntry {
  if (!cell) return { amount: 0, remark: '', splits: [] };
  if (Array.isArray(cell.splits) && cell.splits.length > 0) {
    const sum = cell.splits.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    return {
      amount: Math.round(sum * 100) / 100,
      remark: cell.remark || cell.splits.map((s) => s.label).filter(Boolean).join('; '),
      splits: cell.splits,
    };
  }
  return { amount: Number(cell.amount) || 0, remark: cell.remark || '', splits: [] };
}

export function getOpeningEntry(yrObj: YearData, itemId: string): CellEntry {
  return normalizeCellObj(yrObj.startStocktake?.entries?.[itemId]);
}

export function getEoyEntry(yrObj: YearData, itemId: string, recordedTotal = 0): CellEntry {
  const raw = yrObj.endStocktake?.entries?.[itemId];
  if (raw) {
    const norm = normalizeCellObj(raw);
    const hasActual = Boolean(raw.hasActual) || (norm.splits?.length ?? 0) > 0;
    return { ...norm, hasActual };
  }
  const legAdj = yrObj.endStocktake?.adjustments?.[itemId];
  if (legAdj && (Number(legAdj.amount) !== 0 || legAdj.remark)) {
    const adjNum = Number(legAdj.amount) || 0;
    return {
      amount: Math.round((recordedTotal + adjNum) * 100) / 100,
      remark: legAdj.remark || '',
      splits: [],
      hasActual: true,
    };
  }
  return { amount: 0, remark: '', splits: [], hasActual: false };
}

export function computeAutoSavingForMonth(schema: SchemaSubcategory[], yrObj: YearData, m: number): number {
  if (m < 0 || m > 11) return 0;
  const mo = yrObj.months?.[m] || {};
  let incSum = 0;
  let otherOutSum = 0;
  for (const sub of schema) {
    if (sub.group === 'non_liquid_assets') continue;
    for (const it of sub.items) {
      if (isAutoSavingItem(it.id)) continue;
      const amt = normalizeCellObj(mo[it.id]).amount;
      if (sub.group === 'income') {
        incSum += amt;
      } else if (sub.group === 'liquid_assets' || sub.group === 'liabilities') {
        otherOutSum += amt;
      }
    }
  }
  return Math.round((incSum - otherOutSum) * 100) / 100;
}

export function getMonthEntry(
  schema: SchemaSubcategory[],
  yrObj: YearData,
  m: number,
  itemId: string,
  recordedTotal = 0
): CellEntry {
  if (m === -1) return getOpeningEntry(yrObj, itemId);
  if (m === 12) return getEoyEntry(yrObj, itemId, recordedTotal);
  if (isAutoSavingItem(itemId)) {
    return { amount: computeAutoSavingForMonth(schema, yrObj, m), remark: '', splits: [], auto: true };
  }
  return normalizeCellObj(yrObj.months?.[m]?.[itemId]);
}

export function getItemRecordedTotal(schema: SchemaSubcategory[], yrObj: YearData, itemId: string): number {
  let total = getOpeningEntry(yrObj, itemId).amount;
  for (let m = 0; m < 12; m++) {
    total += getMonthEntry(schema, yrObj, m, itemId).amount;
  }
  return Math.round(total * 100) / 100;
}

export function computeYearAnalytics(st: DashboardState, cutoffMonth = 11): YearAnalytics {
  const yrObj = st.years[st.selectedYear] || createEmptyYear();
  const sm =
    Number.isInteger(st.summaryMonth) && st.summaryMonth >= 0 && st.summaryMonth <= 11
      ? st.summaryMonth
      : 10;

  const emptyGroup = (): GroupAnalytics => ({
    totalBar: 0,
    opening: 0,
    ytd: 0,
    monthTotal: 0,
    adj: 0,
    fullEoyDiff: 0,
    closing: 0,
    accumulated: 0,
    monthlySeries: new Array(12).fill(0),
    subcats: [],
  });

  const groups: Record<GroupKey, GroupAnalytics> = {
    income: emptyGroup(),
    liquid_assets: emptyGroup(),
    non_liquid_assets: emptyGroup(),
    liabilities: emptyGroup(),
  };

  let activeEntriesCount = 0;

  for (const sub of st.schema) {
    let subOpening = 0;
    let subYtd = 0;
    let subMonth = 0;
    let subFullYear = 0;
    let subAdj = 0;
    let subFullEoyDiff = 0;
    const monthlySeries = new Array(12).fill(0);
    const itemStats: ItemAnalytics[] = [];
    const isAsset = isAssetGroup(sub.group);

    for (const item of sub.items) {
      const openCell = getOpeningEntry(yrObj, item.id);
      const openVal = isAsset ? openCell.amount : 0;
      const openRem = isAsset ? openCell.remark : '';

      let itemYtd = 0;
      let itemFullYr = 0;
      let activeMonths = 0;
      const remarksList: { month: string; remark: string; amount: number }[] = [];
      const itemMonthly: CellEntry[] = [];

      for (let m = 0; m < 12; m++) {
        const e = getMonthEntry(st.schema, yrObj, m, item.id);
        itemMonthly.push(e);
        itemFullYr += e.amount;
        monthlySeries[m] += e.amount;
        if (e.amount !== 0 || e.remark) {
          activeEntriesCount++;
        }
        if (m <= cutoffMonth) {
          itemYtd += e.amount;
          if (e.amount !== 0) activeMonths++;
          if (e.remark) remarksList.push({ month: MONTHS_SHORT[m], remark: e.remark, amount: e.amount });
        }
      }

      const recordedVal = Math.round((openVal + itemFullYr) * 100) / 100;
      const eoyCell = !isAsset
        ? { amount: 0, remark: '', splits: [], hasActual: false }
        : getEoyEntry(yrObj, item.id, recordedVal);
      const eoyDiff = eoyCell.hasActual ? Math.round((eoyCell.amount - recordedVal) * 100) / 100 : 0;
      const appliedEoyDiff = cutoffMonth === 11 ? eoyDiff : 0;

      const itemMonthVal = itemMonthly[sm]?.amount || 0;
      const itemMonthRem = itemMonthly[sm]?.remark || '';
      const itemAccum = Math.round((openVal + itemYtd + appliedEoyDiff) * 100) / 100;
      const itemClosing = Math.round((recordedVal + eoyDiff) * 100) / 100;
      const barVal =
        st.overallBasis === 'ytd_only'
          ? itemYtd
          : st.overallBasis === 'monthly'
          ? itemMonthVal
          : itemAccum;

      subOpening += openVal;
      subYtd += itemYtd;
      subMonth += itemMonthVal;
      subFullYear += itemFullYr;
      subAdj += appliedEoyDiff;
      subFullEoyDiff += eoyDiff;

      itemStats.push({
        id: item.id,
        name: item.name,
        opening: openVal,
        openingRemark: openRem,
        ytd: itemYtd,
        monthVal: itemMonthVal,
        monthRemark: itemMonthRem,
        fullYear: itemFullYr,
        recorded: recordedVal,
        eoyHasActual: Boolean(eoyCell.hasActual),
        eoyActual: eoyCell.amount,
        eoyRemark: eoyCell.remark,
        eoySplits: eoyCell.splits || [],
        eoyDiff,
        adj: appliedEoyDiff,
        adjRemark: eoyCell.remark,
        accumulated: itemAccum,
        closing: itemClosing,
        barValue: barVal,
        activeMonths,
        remarksList,
        monthly: itemMonthly,
      });
    }

    const subAccum = Math.round((subOpening + subYtd + subAdj) * 100) / 100;
    const subClosing = Math.round((subOpening + subFullYear + subFullEoyDiff) * 100) / 100;
    const subBarVal =
      st.overallBasis === 'ytd_only'
        ? subYtd
        : st.overallBasis === 'monthly'
        ? subMonth
        : subAccum;

    const subStat: SubcatAnalytics = {
      id: sub.id,
      group: sub.group,
      name: sub.name,
      entryLabel: sub.entryLabel,
      color: sub.color,
      carryOpening: sub.carryOpening,
      opening: subOpening,
      ytd: subYtd,
      monthVal: subMonth,
      fullYear: subFullYear,
      recorded: Math.round((subOpening + subFullYear) * 100) / 100,
      eoyDiff: subFullEoyDiff,
      adj: subAdj,
      accumulated: subAccum,
      closing: subClosing,
      barValue: subBarVal,
      monthlySeries,
      items: itemStats,
    };

    const g = groups[sub.group];
    g.opening += subOpening;
    g.ytd += subYtd;
    g.monthTotal += subMonth;
    g.adj += subAdj;
    g.fullEoyDiff += subFullEoyDiff;
    g.accumulated += subAccum;
    g.closing += subClosing;
    g.totalBar += Math.max(0, subBarVal);
    for (let m = 0; m < 12; m++) g.monthlySeries[m] += monthlySeries[m];
    g.subcats.push(subStat);
  }

  return { yrObj, groups, activeEntriesCount, summaryMonth: sm };
}

export function getPeriodShortLabel(periodIdx: number, selectedYear: number): string {
  if (periodIdx === -1) return `From ${selectedYear - 1}`;
  if (periodIdx === 12) return 'EOY Stocktake';
  return MONTHS_SHORT[periodIdx] || 'Jan';
}

export function getPeriodFullLabel(periodIdx: number, selectedYear: number): string {
  if (periodIdx === -1) return `From ${selectedYear - 1}`;
  if (periodIdx === 12) return `EOY Stocktake (${selectedYear})`;
  return `${MONTHS_FULL[periodIdx]} ${selectedYear}`;
}

export function pickNextCategoryColor(schema: SchemaSubcategory[], groupKey: GroupKey): string {
  const palette = GROUP_CATEGORY_PALETTES[groupKey] || GROUP_CATEGORY_PALETTES.liabilities;
  const used = new Set(
    schema.filter((s) => s.group === groupKey).map((s) => String(s.color || '').toUpperCase())
  );
  const unused = palette.find((c) => !used.has(c.toUpperCase()));
  if (unused) return unused;
  const cnt = schema.filter((s) => s.group === groupKey).length;
  return palette[cnt % palette.length];
}
