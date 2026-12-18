import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Database,
  DollarSign,
  Download,
  ListTree,
  MoreHorizontal,
  PenSquare,
  RotateCcw,
  Settings,
  Sun,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AccentId,
  CellEntry,
  DarkPreset,
  DashboardMode,
  DashboardState,
  GroupKey,
  MobileTab,
  SchemaSubcategory,
  SheetImportPlan,
  SplitRow,
  ThemeMode,
  YearData,
} from './types/finance';
import {
  ACCENTS,
  buildSampleYear2026,
  computeYearAnalytics,
  createEmptyYear,
  fmtMoney,
  getEoyEntry,
  getItemRecordedTotal,
  getMonthEntry,
  getOpeningEntry,
  getPeriodFullLabel,
  isAssetGroup,
  isAutoSavingItem,
  loadPersistedState,
  MAIN_GROUPS,
  migrateSchema,
  MONTHS_FULL,
  MONTHS_SHORT,
  parseMathAmount,
  savePersistedState,
} from './utils/financeEngine';
import { normSheetKey } from './utils/sheetParser';
import {
  BreakdownPopover,
  DonutChartSVG,
  HoverTarget,
  MonthlySankeySVG,
} from './components/Charts';
import { ConsolidatedMatrix } from './components/ConsolidatedMatrix';
import { EntryModeView } from './components/EntryModeView';
import {
  CategoriesModal,
  DataSourceModal,
  SplitEntriesModal,
  StocktakeModal,
  ThemePopover,
} from './components/Modals';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

const THEME_BAR_COLORS: Record<string, string> = {
  light: '#F1F5FA',
  midnight: '#080C16',
  obsidian: '#050608',
  nordic: '#161B25',
  espresso: '#12100E',
};

export default function App() {
  const [state, setState] = useState<DashboardState>(() => loadPersistedState());
  const [mobileTab, setMobileTab] = useState<MobileTab>(() =>
    state.mode === 'entry' ? 'entry' : 'overall'
  );
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);

  // Modals & Popovers
  const [stocktakeOpen, setStocktakeOpen] = useState(false);
  const [categoriesModalGroup, setCategoriesModalGroup] = useState<{
    open: boolean;
    group: GroupKey | null;
  }>({ open: false, group: null });
  const [sheetModalOpen, setSheetModalOpen] = useState(false);
  const [splitCtx, setSplitCtx] = useState<{ subId: string; itemId: string } | null>(null);
  const [themeOpen, setThemeOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  // Toast
  const [toastMsg, setToastMsg] = useState('');
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(''), 2600);
  }, []);

  // Sync HTML attributes & iOS theme-color meta tag
  useEffect(() => {
    const h = document.documentElement;
    h.setAttribute('data-theme', state.theme.mode);
    h.setAttribute('data-dark-preset', state.theme.darkPreset || 'midnight');
    h.setAttribute('data-accent', state.theme.accent || 'indigo');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const color =
        state.theme.mode === 'light'
          ? THEME_BAR_COLORS.light
          : THEME_BAR_COLORS[state.theme.darkPreset] || THEME_BAR_COLORS.midnight;
      metaTheme.setAttribute('content', color);
    }
    const metaApple = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (metaApple) {
      metaApple.setAttribute('content', state.theme.mode === 'dark' ? 'black-translucent' : 'default');
    }
  }, [state.theme]);

  // Persist on every state change
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const analytics = useMemo(
    () => computeYearAnalytics(state, state.cutoffMonth),
    [state]
  );

  const updateState = useCallback((updater: (prev: DashboardState) => DashboardState) => {
    setState((prev) => updater(prev));
  }, []);

  const ensureYearObj = (years: Record<number, YearData>, yr: number): Record<number, YearData> => {
    if (years[yr]) return years;
    return { ...years, [yr]: createEmptyYear() };
  };

  const setMode = (mode: DashboardMode) => {
    updateState((prev) => ({ ...prev, mode }));
    setMobileTab(mode === 'entry' ? 'entry' : 'overall');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleMobileTab = (tab: MobileTab) => {
    if (tab === 'tools') {
      setMobileToolsOpen(true);
      return;
    }
    setMobileTab(tab);
    if (tab === 'entry' && state.mode !== 'entry') {
      updateState((prev) => ({ ...prev, mode: 'entry' }));
    } else if ((tab === 'overall' || tab === 'matrix') && state.mode !== 'overall') {
      updateState((prev) => ({ ...prev, mode: 'overall' }));
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const jumpToPeriodCell = (periodIdx: number) => {
    if (!Number.isInteger(periodIdx) || periodIdx < -1 || periodIdx > 12) return;
    updateState((prev) => ({
      ...prev,
      selectedMonth: periodIdx,
      summaryMonth: periodIdx >= 0 && periodIdx <= 11 ? periodIdx : prev.summaryMonth,
      mode: 'entry',
    }));
    setMobileTab('entry');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const changeYear = (yr: number) => {
    updateState((prev) => ({
      ...prev,
      selectedYear: yr,
      years: ensureYearObj(prev.years, yr),
    }));
  };

  const setSummaryMonth = (idx: number) => {
    if (idx < 0 || idx > 11) return;
    updateState((prev) => ({
      ...prev,
      summaryMonth: idx,
      selectedMonth: prev.selectedMonth >= 0 && prev.selectedMonth <= 11 ? idx : prev.selectedMonth,
    }));
  };

  const selectEntryMonth = (idx: number) => {
    if (idx < -1 || idx > 12) return;
    updateState((prev) => ({
      ...prev,
      selectedMonth: idx,
      summaryMonth: idx >= 0 && idx <= 11 ? idx : prev.summaryMonth,
    }));
  };

  const mutatePeriodCell = (
    itemId: string,
    fn: (cell: CellEntry, yrObj: YearData) => CellEntry | null
  ) => {
    updateState((prev) => {
      const yr = prev.selectedYear;
      const m = prev.selectedMonth;
      const yearsCopy = { ...prev.years };
      const curYr: YearData = JSON.parse(JSON.stringify(yearsCopy[yr] || createEmptyYear()));
      const today = new Date().toISOString().slice(0, 10);

      if (m === -1) {
        if (!curYr.startStocktake) curYr.startStocktake = { lockedAt: null, entries: {} };
        const existing = curYr.startStocktake.entries[itemId] || { amount: 0, remark: '', splits: [] };
        const updated = fn(existing, curYr);
        if (updated === null) delete curYr.startStocktake.entries[itemId];
        else curYr.startStocktake.entries[itemId] = updated;
        curYr.startStocktake.lockedAt = today;
      } else if (m === 12) {
        if (!curYr.endStocktake) curYr.endStocktake = { lockedAt: null, entries: {}, adjustments: {} };
        if (curYr.endStocktake.adjustments) delete curYr.endStocktake.adjustments[itemId];
        const existing =
          curYr.endStocktake.entries[itemId] ||
          getEoyEntry(curYr, itemId, getItemRecordedTotal(prev.schema, curYr, itemId));
        const updated = fn(existing, curYr);
        if (updated === null) delete curYr.endStocktake.entries[itemId];
        else curYr.endStocktake.entries[itemId] = updated;
        curYr.endStocktake.lockedAt = today;
      } else {
        if (!curYr.months[m]) curYr.months[m] = {};
        const existing = curYr.months[m][itemId] || { amount: 0, remark: '', splits: [] };
        const updated = fn(existing, curYr);
        if (updated === null) delete curYr.months[m][itemId];
        else curYr.months[m][itemId] = updated;
      }

      yearsCopy[yr] = curYr;
      return { ...prev, years: yearsCopy, isDemoData: false };
    });
  };

  const handleUpdateAmount = (itemId: string, rawVal: string) => {
    if (isAutoSavingItem(itemId) && state.selectedMonth >= 0 && state.selectedMonth <= 11) return;
    const trimmed = String(rawVal ?? '').trim();
    mutatePeriodCell(itemId, (cell) => {
      if (state.selectedMonth === 12) {
        if (trimmed === '') {
          if (cell.remark) {
            return { ...cell, amount: 0, hasActual: false, splits: [] };
          }
          return null;
        }
        return { ...cell, amount: parseMathAmount(trimmed), splits: [], hasActual: true };
      }
      return { ...cell, amount: parseMathAmount(trimmed), splits: [] };
    });
  };

  const handleUpdateRemark = (itemId: string, remarkStr: string) => {
    if (isAutoSavingItem(itemId) && state.selectedMonth >= 0 && state.selectedMonth <= 11) return;
    const trimmed = remarkStr.trim();
    mutatePeriodCell(itemId, (cell) => {
      if (
        state.selectedMonth === 12 &&
        !trimmed &&
        !cell.hasActual &&
        (!cell.splits || cell.splits.length === 0)
      ) {
        return null;
      }
      return { ...cell, remark: trimmed };
    });
  };

  const handleCopyItemFromPrev = (itemId: string) => {
    if (isAutoSavingItem(itemId)) return;
    const m = state.selectedMonth;
    if (m < 0 || m > 11) return;
    const prevYrObj =
      m > 0
        ? state.years[state.selectedYear] || createEmptyYear()
        : state.years[state.selectedYear - 1] || createEmptyYear();
    const prevMonthIdx = m > 0 ? m - 1 : 11;
    const prevLabel = m > 0 ? MONTHS_SHORT[m - 1] : `Dec ${state.selectedYear - 1}`;

    let itemName = itemId;
    for (const sub of state.schema) {
      const found = sub.items.find((x) => x.id === itemId);
      if (found) {
        itemName = found.name;
        break;
      }
    }

    const prevVal = getMonthEntry(state.schema, prevYrObj, prevMonthIdx, itemId);
    if (prevVal.amount === 0 && !prevVal.remark) {
      showToast(`No entry in ${prevLabel} for ${itemName}`);
      return;
    }

    mutatePeriodCell(itemId, () => ({
      amount: prevVal.amount,
      remark: prevVal.remark || '',
      splits: [],
    }));
    showToast(`Copied ${itemName} from ${prevLabel} (${fmtMoney(prevVal.amount)})`);
  };

  const handleApplySplit = (itemId: string, cleaned: SplitRow[], clearToSingle = false) => {
    mutatePeriodCell(itemId, (cell) => {
      if (clearToSingle) {
        const total = cleaned.reduce((s, r) => s + r.amount, 0);
        const rem = cleaned
          .map((r) => r.label)
          .filter(Boolean)
          .join('; ');
        if (state.selectedMonth === 12 && cleaned.length === 0) return null;
        return {
          amount: total,
          remark: rem,
          splits: [],
          hasActual: state.selectedMonth === 12 ? cleaned.length > 0 : cell.hasActual,
        };
      }
      if (cleaned.length === 0) {
        if (state.selectedMonth === 12) return null;
        return { amount: 0, remark: '', splits: [] };
      }
      if (cleaned.length === 1) {
        return {
          amount: cleaned[0].amount,
          remark: cleaned[0].label || '',
          splits: [],
          hasActual: state.selectedMonth === 12 ? true : cell.hasActual,
        };
      }
      return {
        amount: cleaned.reduce((s, r) => s + r.amount, 0),
        remark: cleaned.map((r) => `${r.label || 'Item'} (${fmtMoney(r.amount)})`).join('; '),
        splits: cleaned,
        hasActual: state.selectedMonth === 12 ? true : cell.hasActual,
      };
    });
    setSplitCtx(null);
    showToast('Itemized breakdown updated');
  };

  const handleClearSingleMonth = (mIdx: number) => {
    const label = getPeriodFullLabel(mIdx, state.selectedYear);
    if (!window.confirm(`Clear all entries in ${label}?`)) return;
    updateState((prev) => {
      const yearsCopy = { ...prev.years };
      const curYr: YearData = JSON.parse(
        JSON.stringify(yearsCopy[prev.selectedYear] || createEmptyYear())
      );
      if (mIdx === -1) curYr.startStocktake = { lockedAt: null, entries: {} };
      else if (mIdx === 12) curYr.endStocktake = { lockedAt: null, entries: {}, adjustments: {} };
      else curYr.months[mIdx] = {};
      yearsCopy[prev.selectedYear] = curYr;
      return { ...prev, years: yearsCopy, isDemoData: false };
    });
    showToast(`Cleared ${label}`);
  };

  const handleClearAllYearData = () => {
    if (
      !window.confirm(
        `Reset ${state.selectedYear} (Start Stocktake, all 12 months, and EOY adjustments) to $0?`
      )
    )
      return;
    updateState((prev) => ({
      ...prev,
      years: { ...prev.years, [prev.selectedYear]: createEmptyYear() },
      isDemoData: false,
    }));
    setThemeOpen(false);
    setMobileToolsOpen(false);
    showToast(`${state.selectedYear} reset to $0 — ready for your figures`);
  };

  const handleLoadSampleData = (askConfirm: boolean) => {
    if (
      askConfirm &&
      !window.confirm(`Load sample demo figures into 2026? This replaces current 2026 entries.`)
    )
      return;
    updateState((prev) => ({
      ...prev,
      selectedYear: 2026,
      years: { ...prev.years, 2026: buildSampleYear2026() },
      isDemoData: true,
    }));
    setThemeOpen(false);
    setMobileToolsOpen(false);
    showToast('Sample 2026 data loaded');
  };

  const handleSaveStocktake = (entries: Record<string, { amount: number; remark: string }>) => {
    const today = new Date().toISOString().slice(0, 10);
    updateState((prev) => {
      const yearsCopy = { ...prev.years };
      const curYr: YearData = JSON.parse(
        JSON.stringify(yearsCopy[prev.selectedYear] || createEmptyYear())
      );
      const target = curYr.startStocktake.entries;
      for (const [id, { amount, remark }] of Object.entries(entries)) {
        if (amount !== 0 || remark) {
          target[id] = { amount, remark };
        } else {
          delete target[id];
        }
      }
      curYr.startStocktake.lockedAt = today;
      yearsCopy[prev.selectedYear] = curYr;
      return { ...prev, years: yearsCopy, isDemoData: false };
    });
    setStocktakeOpen(false);
    showToast(`${state.selectedYear - 1} balances updated`);
  };

  const handleRollOverToNextYear = () => {
    const curYr = state.selectedYear;
    const nextYr = curYr + 1;
    if (
      !window.confirm(`Carry ${curYr} Total Asset balances into ${nextYr} (as ${curYr} baseline)?`)
    )
      return;
    const fullAnalytics = computeYearAnalytics(state, 11);
    const today = new Date().toISOString().slice(0, 10);
    updateState((prev) => {
      const yearsCopy = { ...prev.years };
      const nextObj: YearData = JSON.parse(
        JSON.stringify(yearsCopy[nextYr] || createEmptyYear())
      );
      nextObj.startStocktake.lockedAt = today;
      for (const sub of [
        ...fullAnalytics.groups.liquid_assets.subcats,
        ...fullAnalytics.groups.non_liquid_assets.subcats,
      ]) {
        for (const it of sub.items) {
          if (it.closing !== 0) {
            nextObj.startStocktake.entries[it.id] = {
              amount: Math.round(it.closing * 100) / 100,
              remark: `Carried forward from ${curYr}`,
            };
          }
        }
      }
      yearsCopy[nextYr] = nextObj;
      return { ...prev, selectedYear: nextYr, years: yearsCopy, isDemoData: false };
    });
    setMobileToolsOpen(false);
    showToast(`Consolidated & rolled closing balances into ${nextYr}`);
  };

  const handleApplySheetPlan = (
    plan: SheetImportPlan,
    targetYr: number,
    writeMode: 'merge' | 'replace'
  ) => {
    if (!plan.itemMap) return;
    const today = new Date().toISOString().slice(0, 10);
    let createdRows = 0;
    let written = 0;

    updateState((prev) => {
      const schemaCopy: SchemaSubcategory[] = JSON.parse(JSON.stringify(prev.schema));
      const yearsCopy = { ...prev.years };
      const curYr: YearData = JSON.parse(
        JSON.stringify(yearsCopy[targetYr] || createEmptyYear())
      );

      const tempToRealId = new Map<string, string>();
      for (let idx = 0; idx < (plan.newItems || []).length; idx++) {
        const ni = plan.newItems![idx];
        const sub = schemaCopy.find((s) => s.id === ni.subId);
        if (!sub) continue;
        const existing = sub.items.find((x) => normSheetKey(x.name) === normSheetKey(ni.name));
        if (existing) {
          tempToRealId.set(ni.tempId, existing.id);
          continue;
        }
        const realId = `${sub.id}_${Date.now().toString(36)}_${idx}`;
        const newItemObj = { id: realId, name: ni.name };
        const resolvedAfterId =
          (ni.insertAfterId && tempToRealId.get(ni.insertAfterId)) || ni.insertAfterId;
        const afterPos = resolvedAfterId
          ? sub.items.findIndex((x) => x.id === resolvedAfterId)
          : -1;
        if (afterPos >= 0) sub.items.splice(afterPos + 1, 0, newItemObj);
        else sub.items.push(newItemObj);
        tempToRealId.set(ni.tempId, realId);
        createdRows++;
      }

      if (writeMode === 'replace') {
        for (const pIdx of plan.touchedPeriods || []) {
          if (pIdx === -1) curYr.startStocktake = { lockedAt: today, entries: {} };
          else if (pIdx === 12)
            curYr.endStocktake = { lockedAt: today, entries: {}, adjustments: {} };
          else if (pIdx >= 0 && pIdx <= 11) curYr.months[pIdx] = {};
        }
      }

      for (const { it, cells } of plan.itemMap!.values()) {
        const finalId = tempToRealId.get(it.id) || it.id;
        for (const [pIdx, valObj] of cells.entries()) {
          if (pIdx === -1) {
            const prevCell = curYr.startStocktake.entries[finalId] || { amount: 0, remark: '' };
            curYr.startStocktake.entries[finalId] = {
              amount: valObj.amount,
              remark: valObj.remark || prevCell.remark || '',
              splits: [],
            };
            curYr.startStocktake.lockedAt = today;
            written++;
          } else if (pIdx === 12) {
            const prevCell = curYr.endStocktake.entries[finalId] || { amount: 0, remark: '' };
            curYr.endStocktake.entries[finalId] = {
              amount: valObj.amount,
              remark: valObj.remark || prevCell.remark || '',
              splits: [],
              hasActual: true,
            };
            curYr.endStocktake.lockedAt = today;
            written++;
          } else if (pIdx >= 0 && pIdx <= 11 && !isAutoSavingItem(finalId)) {
            if (!curYr.months[pIdx]) curYr.months[pIdx] = {};
            const prevCell = curYr.months[pIdx][finalId] || { amount: 0, remark: '' };
            curYr.months[pIdx][finalId] = {
              amount: valObj.amount,
              remark: valObj.remark || prevCell.remark || '',
              splits: [],
            };
            written++;
          }
        }
      }

      yearsCopy[targetYr] = curYr;
      const singleP =
        plan.touchedPeriods && plan.touchedPeriods.length === 1 ? plan.touchedPeriods[0] : null;
      return {
        ...prev,
        schema: schemaCopy,
        schemaVersion: 2,
        years: yearsCopy,
        selectedYear: targetYr,
        selectedMonth:
          singleP !== null && singleP >= -1 && singleP <= 12 ? singleP : prev.selectedMonth,
        summaryMonth:
          singleP !== null && singleP >= 0 && singleP <= 11 ? singleP : prev.summaryMonth,
        isDemoData: false,
      };
    });

    setSheetModalOpen(false);
    if (createdRows > 0 && written > 0) {
      showToast(`Created ${createdRows} row(s) & imported ${written} value(s) into ${targetYr}`);
    } else if (createdRows > 0) {
      showToast(`Created ${createdRows} new breakdown row(s)`);
    } else {
      showToast(`Imported ${written} entry value(s) into ${targetYr}`);
    }
  };

  const handleExportJSON = () => {
    const payload = {
      app: 'personal_finance_dashboard',
      version: 1,
      exportedAt: new Date().toISOString(),
      state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `personal-finance-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported JSON backup');
  };

  const handleImportJSON = () => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.json,application/json';
    inp.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.target?.result || ''));
          const importedState = parsed.state || parsed;
          if (!importedState.years || !importedState.schema) {
            window.alert('Invalid backup file — missing schema or year entries.');
            return;
          }
          setState((prev) => ({
            ...prev,
            ...importedState,
            cutoffMonth: 11,
            schema: migrateSchema(importedState.schema, importedState.schemaVersion),
            schemaVersion: 2,
          }));
          showToast('Imported finance data successfully');
        } catch (err) {
          window.alert('Could not parse JSON file: ' + (err instanceof Error ? err.message : err));
        }
      };
      reader.readAsText(file);
    };
    inp.click();
  };

  const knownYears = Array.from(
    new Set([
      2024,
      2025,
      2026,
      2027,
      2028,
      2029,
      2030,
      state.selectedYear - 2,
      state.selectedYear - 1,
      state.selectedYear,
      state.selectedYear + 1,
      state.selectedYear + 2,
      ...Object.keys(state.years).map(Number),
    ])
  ).sort((a, b) => a - b);

  const hoveredKey = hoverTarget
    ? hoverTarget.filterSubId
      ? `${hoverTarget.chartMode}:${hoverTarget.groupKey}:${hoverTarget.filterSubId}`
      : `${hoverTarget.chartMode}:${hoverTarget.groupKey}`
    : null;

  const handleHoverChart = (t: HoverTarget) => {
    // Only show hover popover on pointer devices with hover capability
    if (window.matchMedia('(hover: hover)').matches) {
      setHoverTarget(t);
    }
  };
  const handleMoveChart = (x: number, y: number) => {
    setHoverTarget((prev) => (prev && !prev.pinned ? { ...prev, x, y } : prev));
  };
  const handleLeaveChart = () => {
    setHoverTarget((prev) => (prev && !prev.pinned ? null : prev));
  };
  const handleTapChart = (t: HoverTarget) => {
    setHoverTarget(t);
  };

  const ytdSlices = [
    {
      id: 'liquid_assets' as GroupKey,
      name: MAIN_GROUPS.liquid_assets.name,
      color: MAIN_GROUPS.liquid_assets.color,
      value: Math.max(0, analytics.groups.liquid_assets.ytd),
    },
    {
      id: 'non_liquid_assets' as GroupKey,
      name: MAIN_GROUPS.non_liquid_assets.name,
      color: MAIN_GROUPS.non_liquid_assets.color,
      value: Math.max(0, analytics.groups.non_liquid_assets.ytd),
    },
    {
      id: 'liabilities' as GroupKey,
      name: MAIN_GROUPS.liabilities.name,
      color: MAIN_GROUPS.liabilities.color,
      value: Math.max(0, analytics.groups.liabilities.ytd),
    },
  ];

  const totalSlices = [
    {
      id: 'liquid_assets' as GroupKey,
      name: MAIN_GROUPS.liquid_assets.name,
      color: MAIN_GROUPS.liquid_assets.color,
      value: Math.max(0, analytics.groups.liquid_assets.accumulated),
    },
    {
      id: 'non_liquid_assets' as GroupKey,
      name: MAIN_GROUPS.non_liquid_assets.name,
      color: MAIN_GROUPS.non_liquid_assets.color,
      value: Math.max(0, analytics.groups.non_liquid_assets.accumulated),
    },
  ];

  const yr = state.selectedYear;
  const prevYrLabel = String(yr - 1);
  const showChartsOnMobile = mobileTab === 'overall';
  const showMatrixOnMobile = mobileTab === 'matrix';

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Top Sticky Header */}
      <header
        className="sticky top-0 z-40 border-b border-[var(--border)] backdrop-blur-xl safe-top"
        style={{ background: 'var(--hdr-bg)' }}
      >
        <div className="px-3 sm:px-5 h-[54px] flex items-center justify-between gap-3">
          {/* Left: Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="w-8 h-8 rounded-[9px] flex items-center justify-center text-white shrink-0"
              style={{
                background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-hover) 100%)',
                boxShadow: '0 4px 12px var(--a-ring)',
              }}
            >
              <DollarSign className="w-4 h-4 stroke-[2.4]" />
            </div>
            <span className="font-display text-base font-extrabold tracking-tight text-[var(--text)] whitespace-nowrap">
              Personal Finance
            </span>
          </div>

          {/* Center (Desktop md+): Mode Switcher + Year */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <div
              className="inline-flex items-center bg-[var(--s2)] border border-[var(--border)] rounded-[11px] p-0.5 gap-0.5"
              role="tablist"
              aria-label="Dashboard Mode"
            >
              <button
                type="button"
                onClick={() => setMode('overall')}
                className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                  state.mode === 'overall'
                    ? 'bg-[var(--surface)] text-[var(--accent)] font-bold shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                Overall Mode
              </button>
              <button
                type="button"
                onClick={() => setMode('entry')}
                className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap ${
                  state.mode === 'entry'
                    ? 'bg-[var(--surface)] text-[var(--accent)] font-bold shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                <PenSquare className="w-3.5 h-3.5" />
                Entry Mode
              </button>
            </div>

            <select
              value={state.selectedYear}
              onChange={(e) => changeYear(parseInt(e.target.value, 10))}
              className="fin-select font-bold text-xs py-1.5 pl-3 pr-7"
              aria-label="Select Year"
            >
              {knownYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Right: Desktop Actions + Mobile Year & Install */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Mobile Compact Year Selector + Install */}
            <div className="flex md:hidden items-center gap-1.5">
              <select
                value={state.selectedYear}
                onChange={(e) => changeYear(parseInt(e.target.value, 10))}
                className="fin-select font-bold text-xs py-1.5 pl-2.5 pr-6 min-h-[34px]"
                aria-label="Select Year"
              >
                {knownYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <PWAInstallButton variant="header" />
            </div>

            {/* Desktop Actions */}
            <div className="hidden md:flex items-center gap-1.5">
              <PWAInstallButton variant="header" />
              <button
                type="button"
                onClick={() => setCategoriesModalGroup({ open: true, group: null })}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <ListTree className="w-3.5 h-3.5" />
                Sub-Items
              </button>
              <button
                type="button"
                onClick={() => setSheetModalOpen(true)}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5" />
                Data source
              </button>
              <button
                type="button"
                onClick={handleExportJSON}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                title="Export JSON Backup"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Export</span>
              </button>
              <button
                type="button"
                onClick={handleImportJSON}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                title="Import JSON Backup"
              >
                <Upload className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Import</span>
              </button>
              <div className="w-px h-5 bg-[var(--border)] mx-0.5" />
              <button
                type="button"
                onClick={() => setThemeOpen((o) => !o)}
                className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--accent)]"
                title="Theme & Appearance"
                aria-label="Theme and Appearance"
              >
                <Sun className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full px-3 sm:px-4 pt-3 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] md:pb-8 flex flex-col gap-3">
        {/* Sample Demo Banner */}
        {state.isDemoData && (
          <div
            className="rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs border"
            style={{ background: 'var(--a-dim)', borderColor: 'var(--a-ring)' }}
          >
            <div className="text-[var(--text)]">
              <strong>Sample {yr} data loaded</strong> — click <strong>Start Fresh ($0)</strong>{' '}
              when ready to enter your own numbers.
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleClearAllYearData}
                className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold"
              >
                Start Fresh ($0)
              </button>
              <button
                type="button"
                onClick={() => updateState((p) => ({ ...p, isDemoData: false }))}
                className="px-2 py-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {state.mode === 'overall' ? (
          <>
            {/* Summary 3-Chart Bento Card (Visible on Desktop OR Mobile 'Overview' tab) */}
            <section
              className={`${
                showChartsOnMobile ? 'flex' : 'hidden md:flex'
              } bg-[var(--surface)] border border-[var(--border)] rounded-[14px] shadow-[var(--sh)] flex-col overflow-hidden md:h-[calc(100vh-84px)] md:min-h-[480px]`}
            >
              <div className="px-3.5 py-2.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <h1 className="font-display text-[15px] font-extrabold tracking-tight text-[var(--text)]">
                  Summary
                </h1>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setStocktakeOpen(true)}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] text-xs font-semibold whitespace-nowrap"
                  >
                    Edit {prevYrLabel}
                  </button>
                  <button
                    type="button"
                    onClick={handleRollOverToNextYear}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] text-xs font-semibold whitespace-nowrap"
                  >
                    Roll to {yr + 1} &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoriesModalGroup({ open: true, group: null })}
                    className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--accent)]"
                    title="Manage Category & Breakdown"
                    aria-label="Manage Category & Breakdown"
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 p-2.5 sm:p-3 bg-[var(--s2)]">
                <div className="h-full grid grid-cols-1 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] md:grid-rows-2 gap-3">
                  {/* Left 2/3: Monthly Sankey */}
                  <div className="md:row-span-2 bg-[var(--surface)] border border-[var(--border)] rounded-xl p-3 flex flex-col min-h-[260px] md:min-h-0 shadow-xs">
                    <div className="flex items-center justify-between gap-2 mb-1 shrink-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm font-extrabold text-[var(--text)]">
                          Monthly
                        </span>
                        <select
                          value={analytics.summaryMonth}
                          onChange={(e) => setSummaryMonth(parseInt(e.target.value, 10))}
                          className="fin-select text-xs font-bold py-1 pl-2.5 pr-7"
                          aria-label="Select Month"
                        >
                          {MONTHS_FULL.map((mName, idx) => (
                            <option key={mName} value={idx}>
                              {mName}
                            </option>
                          ))}
                        </select>
                      </div>
                      <span className="text-[11px] text-[var(--muted)] md:hidden">
                        Tap a flow for breakdown
                      </span>
                    </div>
                    <div className="flex-1 min-h-0 relative">
                      <MonthlySankeySVG
                        analytics={analytics}
                        isLarge
                        hoveredKey={hoveredKey}
                        onHover={handleHoverChart}
                        onMove={handleMoveChart}
                        onLeave={handleLeaveChart}
                        onTap={handleTapChart}
                      />
                    </div>
                  </div>

                  {/* Top-Right 1/3: YTD Donut */}
                  <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-3 flex flex-col min-h-[230px] md:min-h-0 shadow-xs">
                    <div className="flex items-center justify-between gap-2 mb-1 shrink-0">
                      <span className="font-display text-sm font-extrabold text-[var(--text)]">
                        YTD
                      </span>
                      <span className="text-[11px] text-[var(--muted)]">Jan – Dec</span>
                    </div>
                    <div className="flex-1 min-h-0 relative">
                      <DonutChartSVG
                        slices={ytdSlices}
                        chartMode="ytd"
                        hoveredKey={hoveredKey}
                        onHover={handleHoverChart}
                        onMove={handleMoveChart}
                        onLeave={handleLeaveChart}
                        onTap={handleTapChart}
                      />
                    </div>
                  </div>

                  {/* Bottom-Right 1/3: Total Donut */}
                  <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-3 flex flex-col min-h-[230px] md:min-h-0 shadow-xs">
                    <div className="flex items-center justify-between gap-2 mb-1 shrink-0">
                      <span className="font-display text-sm font-extrabold text-[var(--text)]">
                        Total
                      </span>
                      <span className="text-[11px] text-[var(--muted)]">Net Assets</span>
                    </div>
                    <div className="flex-1 min-h-0 relative">
                      <DonutChartSVG
                        slices={totalSlices}
                        chartMode="total"
                        hoveredKey={hoveredKey}
                        onHover={handleHoverChart}
                        onMove={handleMoveChart}
                        onLeave={handleLeaveChart}
                        onTap={handleTapChart}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 12-Month Matrix (Visible on Desktop OR Mobile 'Matrix' tab) */}
            <div className={showMatrixOnMobile ? 'block' : 'hidden md:block'}>
              <ConsolidatedMatrix
                state={state}
                analytics={analytics}
                onSearchChange={(q) => updateState((p) => ({ ...p, entrySearch: q }))}
                onToggleCollapse={(subId) =>
                  updateState((p) => {
                    const next = { ...(p.collapsedMatrixSubcats || {}) };
                    if (next[subId]) delete next[subId];
                    else next[subId] = true;
                    return { ...p, collapsedMatrixSubcats: next };
                  })
                }
                onJumpToPeriod={jumpToPeriodCell}
              />
            </div>
          </>
        ) : (
          <EntryModeView
            state={state}
            analytics={analytics}
            hoveredKey={hoveredKey}
            onSelectMonth={selectEntryMonth}
            onSummaryMonthChange={setSummaryMonth}
            onSearchChange={(q) => updateState((p) => ({ ...p, entrySearch: q }))}
            onUpdateAmount={handleUpdateAmount}
            onUpdateRemark={handleUpdateRemark}
            onCopyItemFromPrev={handleCopyItemFromPrev}
            onToggleSubcatCollapse={(subId) =>
              updateState((p) => {
                const next = { ...(p.collapsedSubcats || {}) };
                if (next[subId]) delete next[subId];
                else next[subId] = true;
                return { ...p, collapsedSubcats: next };
              })
            }
            onClearSingleMonth={handleClearSingleMonth}
            onOpenCategories={(groupKey) =>
              setCategoriesModalGroup({ open: true, group: groupKey || null })
            }
            onOpenSheetSync={() => setSheetModalOpen(true)}
            onOpenSplitModal={(subId, itemId) => setSplitCtx({ subId, itemId })}
            onHoverChart={handleHoverChart}
            onMoveChart={handleMoveChart}
            onLeaveChart={handleLeaveChart}
            onTapChart={handleTapChart}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (iOS Thumb Zone, <= 15% Viewport Height) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-[var(--border)] backdrop-blur-xl safe-bottom"
        style={{ background: 'var(--hdr-bg)' }}
        aria-label="Mobile Navigation"
      >
        <div className="grid grid-cols-4 h-[58px]">
          {[
            { id: 'overall' as MobileTab, label: 'Overview', icon: BarChart3 },
            { id: 'matrix' as MobileTab, label: 'Matrix', icon: Table2 },
            { id: 'entry' as MobileTab, label: 'Entry', icon: PenSquare },
            { id: 'tools' as MobileTab, label: 'Tools', icon: MoreHorizontal },
          ].map((item) => {
            const Icon = item.icon;
            const active =
              item.id !== 'tools' &&
              ((state.mode === 'entry' && item.id === 'entry') ||
                (state.mode === 'overall' && mobileTab === item.id));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleMobileTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition ${
                  active ? 'text-[var(--accent)] font-bold' : 'text-[var(--muted)] font-medium'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10.5px] leading-tight">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Tools Bottom Sheet */}
      {mobileToolsOpen && (
        <div
          className="fixed inset-0 z-[280] flex items-end justify-center bg-[var(--overlay-bg)] backdrop-blur-sm md:hidden"
          onClick={() => setMobileToolsOpen(false)}
        >
          <div
            className="w-full bg-[var(--surface)] border-t border-[var(--border)] rounded-t-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] shadow-2xl animate-sheet-up max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-[var(--border)] rounded-full mx-auto mb-3" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-base font-extrabold text-[var(--text)]">
                Workspace &amp; Settings
              </h3>
              <button
                type="button"
                onClick={() => setMobileToolsOpen(false)}
                className="w-9 h-9 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              <PWAInstallButton variant="menu" />

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileToolsOpen(false);
                    setSheetModalOpen(true);
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-[var(--border)] bg-[var(--s2)] text-xs font-bold min-h-[44px]"
                >
                  <Database className="w-4 h-4 text-[var(--accent)]" />
                  Data source
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileToolsOpen(false);
                    setCategoriesModalGroup({ open: true, group: null });
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-[var(--border)] bg-[var(--s2)] text-xs font-bold min-h-[44px]"
                >
                  <ListTree className="w-4 h-4 text-[var(--accent)]" />
                  Sub-Items
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileToolsOpen(false);
                    setStocktakeOpen(true);
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-[var(--border)] bg-[var(--s2)] text-xs font-bold min-h-[44px]"
                >
                  <RotateCcw className="w-4 h-4 text-[var(--accent)]" />
                  Edit {prevYrLabel}
                </button>
                <button
                  type="button"
                  onClick={handleRollOverToNextYear}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-[var(--border)] bg-[var(--s2)] text-xs font-bold min-h-[44px]"
                >
                  Roll to {yr + 1} &rarr;
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileToolsOpen(false);
                    handleExportJSON();
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-[var(--border)] bg-[var(--s2)] text-xs font-bold min-h-[44px]"
                >
                  <Download className="w-4 h-4" />
                  Export JSON
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileToolsOpen(false);
                    handleImportJSON();
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl border border-[var(--border)] bg-[var(--s2)] text-xs font-bold min-h-[44px]"
                >
                  <Upload className="w-4 h-4" />
                  Import JSON
                </button>
              </div>

              {/* Theme Switcher inside Mobile Sheet */}
              <div className="p-3 rounded-xl bg-[var(--s2)] border border-[var(--border)] mt-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)] mb-2">
                  Appearance
                </div>
                <div className="grid grid-cols-2 gap-1 bg-[var(--surface)] border border-[var(--border)] rounded-lg p-1 mb-2.5">
                  {(['light', 'dark'] as ThemeMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        updateState((p) => ({ ...p, theme: { ...p.theme, mode: m } }))
                      }
                      className={`py-2 rounded-md text-xs font-bold capitalize min-h-[38px] ${
                        state.theme.mode === m
                          ? 'bg-[var(--accent)] text-white'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {state.theme.mode === 'dark' && (
                  <div className="grid grid-cols-4 gap-1 bg-[var(--surface)] border border-[var(--border)] rounded-lg p-1 mb-2.5">
                    {(['midnight', 'obsidian', 'nordic', 'espresso'] as DarkPreset[]).map((dp) => (
                      <button
                        key={dp}
                        type="button"
                        onClick={() =>
                          updateState((p) => ({ ...p, theme: { ...p.theme, darkPreset: dp } }))
                        }
                        className={`py-1.5 rounded text-[11px] font-semibold capitalize ${
                          state.theme.darkPreset === dp
                            ? 'bg-[var(--a-dim)] text-[var(--accent)]'
                            : 'text-[var(--muted)]'
                        }`}
                      >
                        {dp}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-1">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        updateState((p) => ({ ...p, theme: { ...p.theme, accent: a.id } }))
                      }
                      className={`w-8 h-8 rounded-full border-2 ${
                        state.theme.accent === a.id
                          ? 'border-[var(--text)] scale-110'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: a.hex }}
                      aria-label={a.label}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleLoadSampleData(true)}
                  className="py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold min-h-[44px]"
                >
                  Load Demo Data
                </button>
                <button
                  type="button"
                  onClick={handleClearAllYearData}
                  className="py-2.5 rounded-xl border border-[var(--neg-bd)] bg-[var(--neg-bg)] text-xs font-semibold text-[var(--neg)] min-h-[44px]"
                >
                  Clear {yr} to $0
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Breakdown Popover / Touch Bottom Sheet */}
      <BreakdownPopover
        target={hoverTarget}
        analytics={analytics}
        onClose={() => setHoverTarget(null)}
      />

      {/* Modals */}
      <StocktakeModal
        open={stocktakeOpen}
        year={state.selectedYear}
        analytics={analytics}
        onClose={() => setStocktakeOpen(false)}
        onSave={handleSaveStocktake}
      />

      <SplitEntriesModal
        ctx={splitCtx}
        state={state}
        onClose={() => setSplitCtx(null)}
        onApply={handleApplySplit}
      />

      <CategoriesModal
        open={categoriesModalGroup.open}
        filterGroup={categoriesModalGroup.group}
        schema={state.schema}
        onClose={() => setCategoriesModalGroup({ open: false, group: null })}
        onUpdateSchema={(next) =>
          updateState((prev) => ({ ...prev, schema: next, schemaVersion: 2 }))
        }
        onNotify={showToast}
      />

      <DataSourceModal
        open={sheetModalOpen}
        state={state}
        onClose={() => setSheetModalOpen(false)}
        onUpdateSyncPrefs={(url, tabName, writeMode) =>
          updateState((prev) => ({ ...prev, sheetSync: { url, tabName, writeMode } }))
        }
        onApplyPlan={handleApplySheetPlan}
        onNotify={showToast}
      />

      <ThemePopover
        open={themeOpen}
        state={state}
        onClose={() => setThemeOpen(false)}
        onSetTheme={(mode) => updateState((p) => ({ ...p, theme: { ...p.theme, mode } }))}
        onSetDarkPreset={(darkPreset) =>
          updateState((p) => ({ ...p, theme: { ...p.theme, darkPreset } }))
        }
        onSetAccent={(accent) => updateState((p) => ({ ...p, theme: { ...p.theme, accent } }))}
        onLoadSample={() => handleLoadSampleData(true)}
        onClearYear={handleClearAllYearData}
      />

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-5 right-4 z-[400] px-4 py-2.5 rounded-xl text-xs font-semibold shadow-2xl animate-modal-pop"
          style={{ background: 'var(--text)', color: 'var(--surface)' }}
          role="status"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
