import React, { useState } from 'react';
import { ChevronDown, Database, RotateCcw, Search, Settings2, Split } from 'lucide-react';
import type { DashboardState, GroupKey, YearAnalytics } from '../types/finance';
import {
  fmtMoney,
  getGroupDisplayName,
  getMonthEntry,
  getPeriodShortLabel,
  isAssetGroup,
  isAutoSavingItem,
  MAIN_GROUPS,
  MONTHS_FULL,
  MONTHS_SHORT,
} from '../utils/financeEngine';
import { DonutChartSVG, HoverTarget, MonthlySankeySVG } from './Charts';

interface EntryModeViewProps {
  state: DashboardState;
  analytics: YearAnalytics;
  hoveredKey: string | null;
  onSelectMonth: (periodIdx: number) => void;
  onSummaryMonthChange: (mIdx: number) => void;
  onSearchChange: (q: string) => void;
  onUpdateAmount: (itemId: string, rawVal: string) => void;
  onUpdateRemark: (itemId: string, remarkStr: string) => void;
  onCopyItemFromPrev: (itemId: string) => void;
  onToggleSubcatCollapse: (subId: string) => void;
  onClearSingleMonth: (mIdx: number) => void;
  onOpenCategories: (groupKey?: GroupKey) => void;
  onOpenSheetSync: () => void;
  onOpenSplitModal: (subId: string, itemId: string) => void;
  onHoverChart: (t: HoverTarget) => void;
  onMoveChart: (x: number, y: number) => void;
  onLeaveChart: () => void;
  onTapChart: (t: HoverTarget) => void;
}

interface AmountInputProps {
  value: string;
  placeholder: string;
  title?: string;
  mobile?: boolean;
  onCommit: (val: string) => void;
}

const DeferredAmountInput: React.FC<AmountInputProps> = ({
  value,
  placeholder,
  title,
  mobile = false,
  onCommit,
}) => {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  React.useEffect(() => {
    if (!focused) setDraft(value);
  }, [value, focused]);

  return (
    <div
      className={`inline-flex items-center bg-[var(--input-bg)] border border-[var(--border)] rounded-lg px-2 focus-within:border-[var(--accent)] focus-within:ring-2 focus-within:ring-[var(--a-dim)] ${
        mobile ? 'w-full h-11 px-3' : 'w-[100px] h-8'
      }`}
      title={title}
    >
      <span className="text-xs text-[var(--muted)] font-semibold mr-1 select-none">$</span>
      <input
        type="text"
        inputMode="decimal"
        value={focused ? draft : value}
        placeholder={placeholder}
        onFocus={() => {
          setFocused(true);
          setDraft(value);
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          setFocused(false);
          if (draft !== value) onCommit(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
        }}
        className={`w-full bg-transparent border-none outline-none text-right font-bold tabular-nums text-[var(--text)] ${
          mobile ? 'text-base' : 'text-xs'
        }`}
      />
    </div>
  );
};

interface RemarkInputProps {
  value: string;
  placeholder: string;
  mobile?: boolean;
  onCommit: (val: string) => void;
}

const DeferredRemarkInput: React.FC<RemarkInputProps> = ({
  value,
  placeholder,
  mobile = false,
  onCommit,
}) => {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  React.useEffect(() => {
    if (!focused) setDraft(value);
  }, [value, focused]);

  return (
    <input
      type="text"
      value={focused ? draft : value}
      placeholder={placeholder}
      onFocus={() => {
        setFocused(true);
        setDraft(value);
      }}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        setFocused(false);
        if (draft !== value) onCommit(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
      }}
      className={`w-full bg-[var(--input-bg)] border border-[var(--border)] rounded-lg text-[var(--text)] placeholder:text-[var(--light)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--a-dim)] ${
        mobile ? 'h-11 px-3 text-base' : 'px-2 py-1 text-[11.5px] min-w-[80px]'
      }`}
    />
  );
};

export const EntryModeView: React.FC<EntryModeViewProps> = ({
  state,
  analytics,
  hoveredKey,
  onSelectMonth,
  onSummaryMonthChange,
  onSearchChange,
  onUpdateAmount,
  onUpdateRemark,
  onCopyItemFromPrev,
  onToggleSubcatCollapse,
  onClearSingleMonth,
  onOpenCategories,
  onOpenSheetSync,
  onOpenSplitModal,
  onHoverChart,
  onMoveChart,
  onLeaveChart,
  onTapChart,
}) => {
  const { yrObj, groups, summaryMonth } = analytics;
  const m = state.selectedMonth;
  const isPrevFy = m === -1;
  const isEoy = m === 12;
  const prevFyLbl = `From ${state.selectedYear - 1}`;
  const periodColLbl = isPrevFy
    ? `${prevFyLbl} ($)`
    : isEoy
    ? 'EOY Stocktake ($)'
    : `${MONTHS_SHORT[m]} Entry ($)`;
  const clearBtnLbl = getPeriodShortLabel(m, state.selectedYear);
  const q = state.entrySearch.trim().toLowerCase();
  const cutoffLbl =
    state.cutoffMonth === 11 ? 'Jan–Dec' : `Jan–${MONTHS_SHORT[state.cutoffMonth]}`;

  const prevCtx = (() => {
    if (m === -1 || m === 12) return null;
    if (m > 0) return { yrObj, monthIdx: m - 1, label: MONTHS_SHORT[m - 1] };
    const prevYr = state.selectedYear - 1;
    return {
      yrObj: state.years[prevYr] || { startStocktake: { lockedAt: null, entries: {} }, months: {}, endStocktake: { lockedAt: null, entries: {} } },
      monthIdx: 11,
      label: `Dec ${prevYr}`,
    };
  })();

  const ytdSlices = [
    {
      id: 'liquid_assets' as GroupKey,
      name: MAIN_GROUPS.liquid_assets.name,
      color: MAIN_GROUPS.liquid_assets.color,
      value: Math.max(0, groups.liquid_assets.ytd),
    },
    {
      id: 'non_liquid_assets' as GroupKey,
      name: MAIN_GROUPS.non_liquid_assets.name,
      color: MAIN_GROUPS.non_liquid_assets.color,
      value: Math.max(0, groups.non_liquid_assets.ytd),
    },
    {
      id: 'liabilities' as GroupKey,
      name: MAIN_GROUPS.liabilities.name,
      color: MAIN_GROUPS.liabilities.color,
      value: Math.max(0, groups.liabilities.ytd),
    },
  ];

  const renderDiff = (diff: number, showDashIfUnset = false, isSet = true) => {
    if (!isSet && showDashIfUnset) return <span className="text-[var(--light)]">—</span>;
    if (diff === 0) return <span className="text-[var(--muted)]">$0</span>;
    return (
      <span
        className="font-bold"
        style={{ color: diff > 0 ? 'var(--pos)' : 'var(--neg)' }}
      >
        {fmtMoney(diff, { plus: true })}
      </span>
    );
  };

  const renderSigned = (val: number) => (
    <span style={val < 0 ? { color: 'var(--neg)' } : undefined}>{fmtMoney(val)}</span>
  );

  const renderGroupSection = (groupKey: GroupKey, bannerTitle: string) => {
    const isAsset = isAssetGroup(groupKey);
    if ((isPrevFy || isEoy) && !isAsset) return null;

    const grp = groups[groupKey];
    const accentColor = MAIN_GROUPS[groupKey]?.color || 'var(--accent)';
    let groupPeriodSum = 0;

    const visibleSubs = grp.subcats
      .map((sub) => {
        let subPeriodSum = 0;
        const isCollapsed = !q && Boolean(state.collapsedSubcats?.[sub.id]);
        const itemsData = sub.items.map((it) => {
          const e = isEoy
            ? {
                amount: it.eoyActual,
                remark: it.eoyRemark,
                splits: it.eoySplits || [],
                hasActual: it.eoyHasActual,
              }
            : getMonthEntry(state.schema, yrObj, m, it.id);
          if (isEoy) {
            subPeriodSum += it.closing;
            groupPeriodSum += it.closing;
          } else {
            subPeriodSum += e.amount;
            groupPeriodSum += e.amount;
          }
          return { it, e };
        });

        const filteredItems = itemsData.filter(({ it, e }) => {
          if (!q) return true;
          const hay = `${sub.name} ${sub.entryLabel} ${it.name} ${e.remark}`.toLowerCase();
          return hay.includes(q);
        });

        return { sub, subPeriodSum, isCollapsed, filteredItems };
      })
      .filter(({ filteredItems }) => !q || filteredItems.length > 0);

    if (q && visibleSubs.length === 0) return null;

    const grpRecorded =
      Math.round((grp.opening + grp.subcats.reduce((s, x) => s + x.fullYear, 0)) * 100) / 100;

    return (
      <div
        key={groupKey}
        className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden shadow-xs"
        style={{ borderTop: `3px solid ${accentColor}` }}
      >
        <div
          className="px-3.5 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-2 font-display text-xs font-extrabold uppercase tracking-wider text-[var(--text)]"
          style={{
            background: `linear-gradient(90deg, color-mix(in srgb, ${accentColor} 9%, var(--s3)) 0%, var(--s2) 70%)`,
          }}
        >
          <span className="inline-flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-[3px] shrink-0"
              style={{ backgroundColor: accentColor }}
            />
            {bannerTitle}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold tabular-nums normal-case text-[var(--text)] md:hidden">
              {fmtMoney(groupPeriodSum)}
            </span>
            <button
              type="button"
              onClick={() => onOpenCategories(groupKey)}
              className="w-8 h-8 rounded-lg border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--accent)]"
              title={`Manage ${bannerTitle} Category & Breakdown`}
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile Touch Cards (< md) */}
        <div className="md:hidden divide-y divide-[var(--border)]">
          {visibleSubs.map(({ sub, subPeriodSum, isCollapsed, filteredItems }) => (
            <div key={sub.id}>
              <button
                type="button"
                onClick={() => onToggleSubcatCollapse(sub.id)}
                className="w-full px-3.5 py-3 bg-[var(--s2)] flex items-center justify-between gap-2 text-left min-h-[44px]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform ${
                      isCollapsed ? '-rotate-90' : ''
                    }`}
                  />
                  <span
                    className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                    style={{ backgroundColor: sub.color }}
                  />
                  <span className="font-bold text-sm text-[var(--text)] truncate">
                    {sub.name}
                    {isCollapsed ? ` (${sub.items.length})` : ''}
                  </span>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <span className="text-sm font-extrabold text-[var(--text)]">
                    {renderSigned(subPeriodSum)}
                  </span>
                </div>
              </button>

              {!isCollapsed && (
                <div className="divide-y divide-[var(--border)]">
                  {filteredItems.map(({ it, e }) => {
                    const isAuto = isAutoSavingItem(it.id) && !isPrevFy && !isEoy;
                    const inpVal = isEoy
                      ? it.eoyHasActual
                        ? String(it.eoyActual)
                        : ''
                      : e.amount !== 0
                      ? String(e.amount)
                      : '';
                    const inpPlaceholder = isEoy
                      ? it.recorded !== 0
                        ? String(it.recorded)
                        : '0'
                      : '0';

                    return (
                      <div key={it.id} className="p-3.5 bg-[var(--surface)] flex flex-col gap-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm text-[var(--text)]">{it.name}</span>
                          <div className="text-xs text-[var(--muted)] tabular-nums">
                            {isEoy ? (
                              <>
                                Rec: <b>{fmtMoney(it.recorded)}</b> · Diff:{' '}
                                {renderDiff(it.eoyDiff, true, it.eoyHasActual)}
                              </>
                            ) : (
                              <>
                                YTD: <b>{fmtMoney(it.ytd)}</b> · Tot:{' '}
                                <b>{fmtMoney(it.accumulated)}</b>
                              </>
                            )}
                          </div>
                        </div>

                        {isAuto ? (
                          <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[var(--s2)] border border-[var(--border)]">
                            <span className="text-xs text-[var(--muted)]">Auto-calculated (Income - Outflow)</span>
                            <span className="font-bold text-base tabular-nums">{renderSigned(e.amount)}</span>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <div className="flex-1">
                                <DeferredAmountInput
                                  mobile
                                  value={inpVal}
                                  placeholder={inpPlaceholder}
                                  onCommit={(v) => onUpdateAmount(it.id, v)}
                                />
                              </div>
                              {prevCtx && (
                                <button
                                  type="button"
                                  onClick={() => onCopyItemFromPrev(it.id)}
                                  className="h-11 px-3 rounded-lg border border-[var(--border)] bg-[var(--s2)] text-xs font-semibold text-[var(--muted)] hover:text-[var(--accent)] inline-flex items-center gap-1 shrink-0"
                                  title={`Copy from ${prevCtx.label}`}
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  {prevCtx.label}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenSplitModal(sub.id, it.id)}
                                className={`h-11 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 shrink-0 ${
                                  (e.splits?.length ?? 0) > 0
                                    ? 'bg-[var(--a-dim)] border-[var(--a-ring)] text-[var(--accent)]'
                                    : 'bg-[var(--s2)] border-[var(--border)] text-[var(--muted)]'
                                }`}
                                title="Split into multiple receipts/accounts"
                              >
                                <Split className="w-3.5 h-3.5" />
                                {(e.splits?.length ?? 0) > 0 ? `${e.splits!.length}` : ''}
                              </button>
                            </div>
                            <DeferredRemarkInput
                              mobile
                              value={e.remark}
                              placeholder={
                                isEoy ? 'Stocktake note (e.g. market gain)…' : 'Add remark…'
                              }
                              onCommit={(v) => onUpdateRemark(it.id, v)}
                            />
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Desktop High-Density Table (>= md) */}
        <div className="hidden md:block w-full overflow-x-hidden">
          <table className="w-full border-collapse text-xs tabular-nums">
            <thead>
              <tr className="bg-[var(--s2)] text-[var(--muted)] text-[10.5px] font-bold uppercase tracking-wider border-b border-[var(--border)]">
                <th className="text-left py-2 px-2.5 w-[24%]">Category &amp; Breakdown</th>
                <th className="text-right py-2 px-3 w-[205px]">{periodColLbl}</th>
                <th className="text-right py-2 px-2 w-[88px]">
                  {isEoy ? 'Recorded' : `YTD (${cutoffLbl})`}
                </th>
                <th className="text-right py-2 px-2 w-[88px]">
                  {isEoy ? 'Discrepancy' : 'Total'}
                </th>
                <th className="text-left py-2 px-2.5">Remark</th>
              </tr>
            </thead>
            <tbody>
              {visibleSubs.map(({ sub, subPeriodSum, isCollapsed, filteredItems }) => (
                <React.Fragment key={sub.id}>
                  <tr
                    className="bg-[var(--s2)] hover:bg-[var(--s3)] font-bold cursor-pointer select-none border-b border-[var(--border)]"
                    onClick={() => onToggleSubcatCollapse(sub.id)}
                  >
                    <td className="py-2 px-2.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-[var(--muted)] shrink-0 transition-transform ${
                            isCollapsed ? '-rotate-90' : ''
                          }`}
                        />
                        <span
                          className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                          style={{ backgroundColor: sub.color }}
                        />
                        <span className="truncate">
                          {sub.name}
                          {isCollapsed ? ` (${sub.items.length})` : ''}
                        </span>
                      </div>
                    </td>
                    <td className="text-right py-2 pr-4 font-bold">{renderSigned(subPeriodSum)}</td>
                    <td className="text-right py-2 px-2">
                      {isEoy ? (
                        <span
                          style={{
                            color: sub.recorded < 0 ? 'var(--neg)' : 'var(--muted)',
                          }}
                        >
                          {fmtMoney(sub.recorded)}
                        </span>
                      ) : (
                        renderSigned(sub.ytd)
                      )}
                    </td>
                    <td className="text-right py-2 px-2">
                      {isEoy ? renderDiff(sub.eoyDiff, false, true) : renderSigned(sub.accumulated)}
                    </td>
                    <td />
                  </tr>

                  {!isCollapsed &&
                    filteredItems.map(({ it, e }) => {
                      const isAuto = isAutoSavingItem(it.id) && !isPrevFy && !isEoy;
                      const inpVal = isEoy
                        ? it.eoyHasActual
                          ? String(it.eoyActual)
                          : ''
                        : e.amount !== 0
                        ? String(e.amount)
                        : '';
                      const inpPlaceholder = isEoy
                        ? it.recorded !== 0
                          ? String(it.recorded)
                          : '0'
                        : '0';

                      if (isAuto) {
                        return (
                          <tr
                            key={it.id}
                            className="bg-[var(--s2)]/60 border-b border-[var(--border)]"
                          >
                            <td className="py-2 pl-7 pr-2 font-medium">{it.name}</td>
                            <td className="text-right py-2 pr-4 font-bold">
                              {renderSigned(e.amount)}
                            </td>
                            <td className="text-right py-2 px-2 font-semibold">
                              {renderSigned(it.ytd)}
                            </td>
                            <td className="text-right py-2 px-2 font-bold">
                              {renderSigned(it.accumulated)}
                            </td>
                            <td className="py-2 px-2.5 text-[11px] text-[var(--muted)]">
                              Auto-calculated
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr
                          key={it.id}
                          className="border-b border-[var(--border)] hover:bg-[var(--a-dim)]/25"
                        >
                          <td className="py-1.5 pl-7 pr-2 font-medium">{it.name}</td>
                          <td className="text-right py-1.5 px-2">
                            <div className="inline-flex items-center gap-1 justify-end">
                              {prevCtx && (
                                <button
                                  type="button"
                                  onClick={() => onCopyItemFromPrev(it.id)}
                                  className="px-1.5 py-1 rounded-md border border-[var(--border)] bg-[var(--s2)] text-[10.5px] font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                                  title={`Copy ${it.name} from ${prevCtx.label}`}
                                >
                                  &#8635; {prevCtx.label}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenSplitModal(sub.id, it.id)}
                                className={`px-1.5 py-1 rounded-md border text-[10.5px] font-semibold whitespace-nowrap ${
                                  (e.splits?.length ?? 0) > 0
                                    ? 'bg-[var(--a-dim)] border-[var(--a-ring)] text-[var(--accent)]'
                                    : 'bg-[var(--s2)] border-[var(--border)] text-[var(--muted)] hover:text-[var(--accent)]'
                                }`}
                                title="Itemize multiple entries"
                              >
                                {(e.splits?.length ?? 0) > 0 ? `${e.splits!.length}x` : 'Split'}
                              </button>
                              <DeferredAmountInput
                                value={inpVal}
                                placeholder={inpPlaceholder}
                                title={
                                  isEoy
                                    ? 'Key in actual EOY total; discrepancy auto-calculates'
                                    : 'Type a number or math like 120+45'
                                }
                                onCommit={(v) => onUpdateAmount(it.id, v)}
                              />
                            </div>
                          </td>
                          <td className="text-right py-1.5 px-2 font-semibold">
                            {isEoy ? (
                              <span
                                style={{
                                  color: it.recorded < 0 ? 'var(--neg)' : 'var(--muted)',
                                }}
                              >
                                {fmtMoney(it.recorded)}
                              </span>
                            ) : (
                              renderSigned(it.ytd)
                            )}
                          </td>
                          <td className="text-right py-1.5 px-2 font-bold">
                            {isEoy
                              ? renderDiff(it.eoyDiff, true, it.eoyHasActual)
                              : renderSigned(it.accumulated)}
                          </td>
                          <td className="py-1.5 px-2">
                            <DeferredRemarkInput
                              value={e.remark}
                              placeholder={isEoy ? 'Stocktake note…' : 'Add remark…'}
                              onCommit={(v) => onUpdateRemark(it.id, v)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                </React.Fragment>
              ))}

              <tr className="bg-[var(--s2)] font-extrabold border-t-2 border-[var(--border)]">
                <td className="py-2 px-2.5">{getGroupDisplayName(groupKey)} Total</td>
                <td className="text-right py-2 pr-4">{renderSigned(groupPeriodSum)}</td>
                <td className="text-right py-2 px-2">
                  {isEoy ? renderSigned(grpRecorded) : renderSigned(grp.ytd)}
                </td>
                <td className="text-right py-2 px-2">
                  {isEoy ? renderDiff(grp.fullEoyDiff, false, true) : renderSigned(grp.accumulated)}
                </td>
                <td className="py-2 px-2.5 text-[11px] text-[var(--muted)] font-medium">
                  {isEoy
                    ? 'Discrepancy = EOY Stocktake - Recorded'
                    : isAsset
                    ? `Total = ${prevFyLbl} + YTD`
                    : ''}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(290px,1fr)] gap-3 items-start">
      {/* Left 2/3 Pane: Category Breakdown Entry */}
      <section className="bg-[var(--surface)] border border-[var(--border)] rounded-[14px] shadow-[var(--sh)] overflow-hidden min-w-0">
        <div className="px-3.5 py-2.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-[15px] font-extrabold tracking-tight text-[var(--text)]">
              Category Breakdown
            </h2>
            <select
              value={m}
              onChange={(e) => onSelectMonth(parseInt(e.target.value, 10))}
              className="fin-select text-xs font-bold py-1.5 pl-3 pr-7 min-h-[36px]"
              aria-label="Select period to edit"
            >
              <option value={-1}>{prevFyLbl}</option>
              {MONTHS_FULL.map((mName, idx) => (
                <option key={mName} value={idx}>
                  {mName} {state.selectedYear}
                </option>
              ))}
              <option value={12}>EOY Stocktake</option>
            </select>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex items-center min-w-[140px]">
              <Search className="w-3.5 h-3.5 text-[var(--light)] absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                placeholder="Filter…"
                value={state.entrySearch}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full bg-[var(--s2)] border border-[var(--border)] rounded-lg pl-8 pr-3 py-1.5 text-base md:text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <button
              type="button"
              onClick={onOpenSheetSync}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] text-xs font-semibold text-[var(--text)] whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" />
              Data source
            </button>
            <button
              type="button"
              onClick={() => onClearSingleMonth(m)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--muted)] hover:text-[var(--neg)] hover:bg-[var(--neg-bg)] whitespace-nowrap"
            >
              Clear {clearBtnLbl}
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-4 flex flex-col gap-4 bg-[var(--s2)]">
          {renderGroupSection('income', 'Income')}
          {renderGroupSection('liquid_assets', 'Liquid Asset')}
          {renderGroupSection('non_liquid_assets', 'Non-Liquid Asset')}
          {renderGroupSection('liabilities', 'Liabilities')}
        </div>
      </section>

      {/* Right 1/3 Sticky Rail: Live YTD & Monthly Sankey Charts */}
      <aside
        className="lg:sticky lg:top-[68px] lg:h-[calc(100vh-80px)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 gap-3"
        aria-label="Live YTD and Monthly Summary Charts"
      >
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[14px] p-3 flex flex-col min-h-[240px] lg:min-h-0 shadow-[var(--sh)]">
          <div className="flex items-center justify-between gap-2 mb-1 shrink-0">
            <span className="font-display text-sm font-extrabold text-[var(--text)]">
              YTD{' '}
              <span className="text-xs font-medium text-[var(--muted)]">({cutoffLbl})</span>
            </span>
          </div>
          <div className="flex-1 min-h-0 relative">
            <DonutChartSVG
              slices={ytdSlices}
              chartMode="ytd"
              hoveredKey={hoveredKey}
              onHover={onHoverChart}
              onMove={onMoveChart}
              onLeave={onLeaveChart}
              onTap={onTapChart}
            />
          </div>
        </div>

        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[14px] p-3 flex flex-col min-h-[240px] lg:min-h-0 shadow-[var(--sh)]">
          <div className="flex items-center justify-between gap-2 mb-1 shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-extrabold text-[var(--text)]">
                Monthly
              </span>
              <select
                value={summaryMonth}
                onChange={(e) => onSummaryMonthChange(parseInt(e.target.value, 10))}
                className="fin-select text-xs font-bold py-1 pl-2.5 pr-7"
                aria-label="Select month for chart"
              >
                {MONTHS_FULL.map((mName, idx) => (
                  <option key={mName} value={idx}>
                    {mName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex-1 min-h-0 relative">
            <MonthlySankeySVG
              analytics={analytics}
              hoveredKey={hoveredKey}
              onHover={onHoverChart}
              onMove={onMoveChart}
              onLeave={onLeaveChart}
              onTap={onTapChart}
            />
          </div>
        </div>
      </aside>
    </div>
  );
};
