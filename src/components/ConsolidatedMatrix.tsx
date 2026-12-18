import React from 'react';
import { ChevronDown, Search } from 'lucide-react';
import type { DashboardState, GroupKey, YearAnalytics } from '../types/finance';
import {
  fmtMoney,
  fmtPct,
  getGroupDisplayName,
  isAssetGroup,
  MAIN_GROUPS,
  MONTHS_FULL,
  MONTHS_SHORT,
} from '../utils/financeEngine';

interface ConsolidatedMatrixProps {
  state: DashboardState;
  analytics: YearAnalytics;
  onSearchChange: (q: string) => void;
  onToggleCollapse: (subId: string) => void;
  onJumpToPeriod: (periodIdx: number) => void;
}

export const ConsolidatedMatrix: React.FC<ConsolidatedMatrixProps> = ({
  state,
  analytics,
  onSearchChange,
  onToggleCollapse,
  onJumpToPeriod,
}) => {
  const { groups } = analytics;
  const LQ = groups.liquid_assets;
  const NLQ = groups.non_liquid_assets;
  const yr = state.selectedYear;
  const prevFyLbl = `From ${yr - 1}`;
  const cutoff = state.cutoffMonth;
  const cutoffLbl = cutoff === 11 ? 'Jan–Dec' : `Jan–${MONTHS_SHORT[cutoff]}`;
  const q = state.entrySearch.trim().toLowerCase();

  const liqTotal = Math.max(0, LQ.accumulated);
  const nonLiqTotal = Math.max(0, NLQ.accumulated);
  const overallChartTotal = liqTotal + nonLiqTotal;
  const totalOpeningAssets = LQ.opening + NLQ.opening;
  const totalYtdAssets = LQ.ytd + NLQ.ytd;
  const totalEoyDiffAssets = LQ.adj + NLQ.adj;

  const fmtMatMoney = (amt: number, opts: { plus?: boolean } = {}) =>
    fmtMoney(amt, { ...opts, decimals: 0 });

  const renderSigned = (val: number) => {
    const r = Math.round(Number(val) || 0);
    return (
      <span style={r < 0 ? { color: 'var(--neg)' } : undefined}>{fmtMatMoney(r)}</span>
    );
  };

  const renderCell = (amt: number) => {
    const r = Math.round(Number(amt) || 0);
    if (r === 0) return <span className="text-[var(--light)]">—</span>;
    if (r < 0)
      return (
        <span className="font-bold" style={{ color: 'var(--neg)' }}>
          {fmtMatMoney(r)}
        </span>
      );
    return <>{fmtMatMoney(r)}</>;
  };

  const renderEoyCell = (diff: number) => {
    const r = Math.round(Number(diff) || 0);
    if (r === 0) return <span className="text-[var(--light)]">—</span>;
    return (
      <span
        className="font-bold"
        style={{ color: r > 0 ? 'var(--pos)' : 'var(--neg)' }}
      >
        {fmtMatMoney(r, { plus: true })}
      </span>
    );
  };

  const renderGroupBlock = (groupKey: GroupKey, bannerTitle: string) => {
    const isAsset = isAssetGroup(groupKey);
    const grp = groups[groupKey];
    const accentColor = MAIN_GROUPS[groupKey]?.color || 'var(--accent)';

    const visibleSubcats = grp.subcats
      .map((sub) => {
        const isCollapsed = !q && Boolean(state.collapsedMatrixSubcats?.[sub.id]);
        const filteredItems = sub.items.filter((it) => {
          if (!q) return true;
          const allRem = [it.openingRemark, it.eoyRemark, ...it.monthly.map((x) => x.remark)].join(' ');
          const hay = `${sub.name} ${sub.entryLabel} ${it.name} ${allRem}`.toLowerCase();
          return hay.includes(q);
        });
        return { sub, isCollapsed, filteredItems };
      })
      .filter(({ filteredItems }) => !q || filteredItems.length > 0);

    if (visibleSubcats.length === 0) return null;

    const grpShare = !isAsset
      ? grp.ytd > 0
        ? 100
        : 0
      : overallChartTotal > 0
      ? (Math.max(0, grp.accumulated) / overallChartTotal) * 100
      : 0;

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
          <span className="text-[11px] font-bold tabular-nums text-[var(--muted)] md:hidden">
            {isAsset ? fmtMatMoney(grp.accumulated) : fmtMatMoney(grp.ytd)}
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-[11.5px] tabular-nums min-w-[780px]">
            <thead>
              <tr className="bg-[var(--s2)] text-[var(--muted)] text-[10.5px] font-bold uppercase tracking-wider border-b border-[var(--border)]">
                <th className="sticky left-0 z-10 bg-[var(--s2)] text-left py-2 pl-3 pr-2 border-r border-[var(--border)] min-w-[140px] max-w-[195px]">
                  Category &amp; Breakdown
                </th>
                <th
                  className="text-right py-2 px-2 border-r border-dashed border-[var(--border)] md:cursor-pointer md:hover:text-[var(--accent)]"
                  onClick={() => onJumpToPeriod(-1)}
                  title={`Click to edit ${prevFyLbl} balances`}
                >
                  From
                  <br />
                  {yr - 1}
                </th>
                {MONTHS_SHORT.map((mShort, idx) => (
                  <th
                    key={mShort}
                    className={`text-right py-2 px-1.5 md:cursor-pointer md:hover:text-[var(--accent)] ${
                      idx > cutoff ? 'opacity-50' : ''
                    }`}
                    onClick={() => onJumpToPeriod(idx)}
                    title={`Click to edit ${MONTHS_FULL[idx]} ${yr}`}
                  >
                    {mShort}
                  </th>
                ))}
                <th
                  className="text-right py-2 px-2 border-l border-dashed border-[var(--border)] font-bold"
                  title={`YTD Sum (${cutoffLbl})`}
                >
                  YTD
                </th>
                <th
                  className={`text-right py-2 px-2 md:cursor-pointer md:hover:text-[var(--accent)] ${
                    cutoff < 11 ? 'opacity-50' : ''
                  }`}
                  onClick={() => onJumpToPeriod(12)}
                  title="Click to edit EOY Stocktake"
                >
                  EOY
                  <br />
                  Diff
                </th>
                <th className="text-right py-2 pl-2 pr-3 border-l border-[var(--border)] font-bold">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleSubcats.map(({ sub, isCollapsed, filteredItems }) => {
                const subPct = !isAsset
                  ? grp.ytd > 0
                    ? (Math.max(0, sub.ytd) / grp.ytd) * 100
                    : 0
                  : overallChartTotal > 0
                  ? (Math.max(0, sub.accumulated) / overallChartTotal) * 100
                  : 0;

                return (
                  <React.Fragment key={sub.id}>
                    <tr
                      className="bg-[var(--s2)] hover:bg-[var(--s3)] font-bold cursor-pointer select-none border-b border-[var(--border)]"
                      onClick={() => onToggleCollapse(sub.id)}
                      title={`Click to ${isCollapsed ? 'expand' : 'collapse'} ${sub.name}`}
                    >
                      <td className="sticky left-0 z-10 bg-inherit py-2 pl-2.5 pr-2 border-r border-[var(--border)]">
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
                      <td className="text-right py-2 px-2 border-r border-dashed border-[var(--border)]">
                        {!isAsset ? <span className="text-[var(--light)]">—</span> : fmtMatMoney(sub.opening)}
                      </td>
                      {sub.monthlySeries.map((val, idx) => (
                        <td
                          key={idx}
                          className={`text-right py-2 px-1.5 ${idx > cutoff ? 'opacity-50' : ''}`}
                        >
                          {renderCell(val)}
                        </td>
                      ))}
                      <td className="text-right py-2 px-2 border-l border-dashed border-[var(--border)] font-bold">
                        {renderCell(sub.ytd)}
                      </td>
                      <td className={`text-right py-2 px-2 ${cutoff < 11 ? 'opacity-50' : ''}`}>
                        {!isAsset ? <span className="text-[var(--light)]">—</span> : renderEoyCell(sub.eoyDiff)}
                      </td>
                      <td className="text-right py-2 pl-2 pr-3 border-l border-[var(--border)] font-bold leading-tight">
                        {renderSigned(!isAsset ? sub.ytd : sub.accumulated)}
                        <span className="block text-[9.5px] text-[var(--muted)] font-semibold">
                          {fmtPct(subPct)}
                        </span>
                      </td>
                    </tr>

                    {!isCollapsed &&
                      filteredItems.map((it) => (
                        <tr
                          key={it.id}
                          className="border-b border-[var(--border)] hover:bg-[var(--a-dim)]/30"
                        >
                          <td className="sticky left-0 z-10 bg-[var(--surface)] py-1.5 pl-7 pr-2 border-r border-[var(--border)] font-medium text-[var(--text)]">
                            {it.name}
                          </td>
                          <td
                            className="text-right py-1.5 px-2 border-r border-dashed border-[var(--border)] cursor-pointer hover:bg-[var(--a-dim)] hover:text-[var(--accent)]"
                            onClick={() => onJumpToPeriod(-1)}
                          >
                            {!isAsset ? <span className="text-[var(--light)]">—</span> : renderCell(it.opening)}
                          </td>
                          {MONTHS_SHORT.map((mShort, idx) => (
                            <td
                              key={mShort}
                              className={`text-right py-1.5 px-1.5 cursor-pointer hover:bg-[var(--a-dim)] hover:text-[var(--accent)] ${
                                idx > cutoff ? 'opacity-50' : ''
                              }`}
                              onClick={() => onJumpToPeriod(idx)}
                            >
                              {renderCell(it.monthly[idx]?.amount || 0)}
                            </td>
                          ))}
                          <td className="text-right py-1.5 px-2 border-l border-dashed border-[var(--border)] font-semibold">
                            {renderCell(it.ytd)}
                          </td>
                          <td
                            className={`text-right py-1.5 px-2 cursor-pointer hover:bg-[var(--a-dim)] ${
                              cutoff < 11 ? 'opacity-50' : ''
                            }`}
                            onClick={() => onJumpToPeriod(12)}
                          >
                            {!isAsset ? <span className="text-[var(--light)]">—</span> : renderEoyCell(it.eoyDiff)}
                          </td>
                          <td className="text-right py-1.5 pl-2 pr-3 border-l border-[var(--border)] font-bold">
                            {renderSigned(!isAsset ? it.ytd : it.accumulated)}
                          </td>
                        </tr>
                      ))}
                  </React.Fragment>
                );
              })}

              <tr className="bg-[var(--s2)] font-extrabold border-t-2 border-[var(--border)] text-xs">
                <td className="sticky left-0 z-10 bg-[var(--s2)] py-2.5 pl-3 pr-2 border-r border-[var(--border)]">
                  {getGroupDisplayName(groupKey)} Total
                </td>
                <td className="text-right py-2.5 px-2 border-r border-dashed border-[var(--border)]">
                  {!isAsset ? <span className="text-[var(--light)]">—</span> : renderSigned(grp.opening)}
                </td>
                {grp.monthlySeries.map((val, idx) => (
                  <td key={idx} className={`text-right py-2.5 px-1.5 ${idx > cutoff ? 'opacity-50' : ''}`}>
                    {renderCell(val)}
                  </td>
                ))}
                <td className="text-right py-2.5 px-2 border-l border-dashed border-[var(--border)]">
                  {renderSigned(grp.ytd)}
                </td>
                <td className={`text-right py-2.5 px-2 ${cutoff < 11 ? 'opacity-50' : ''}`}>
                  {!isAsset ? <span className="text-[var(--light)]">—</span> : renderEoyCell(grp.fullEoyDiff)}
                </td>
                <td className="text-right py-2.5 pl-2 pr-3 border-l border-[var(--border)] leading-tight">
                  {renderSigned(!isAsset ? grp.ytd : grp.accumulated)}
                  <span className="block text-[9.5px] text-[var(--muted)] font-semibold">
                    {fmtPct(grpShare)}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <section className="bg-[var(--surface)] border border-[var(--border)] rounded-[14px] shadow-[var(--sh)] overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2.5">
        <h2 className="font-display text-[15px] font-extrabold tracking-tight text-[var(--text)]">
          12-Month Consolidated Matrix
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative flex items-center min-w-[160px] sm:min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-[var(--light)] absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              placeholder="Filter matrix items…"
              value={state.entrySearch}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full bg-[var(--s2)] border border-[var(--border)] rounded-lg pl-8 pr-3 py-1.5 text-base md:text-xs text-[var(--text)] outline-none focus:border-[var(--accent)] focus:bg-[var(--surface)]"
            />
          </div>
          <button
            type="button"
            onClick={() => onJumpToPeriod(12)}
            className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--s2)] text-xs font-semibold text-[var(--text)] whitespace-nowrap min-h-[36px]"
          >
            EOY Stocktake
          </button>
        </div>
      </div>

      {/* Formula Bar */}
      <div className="px-4 py-3.5 border-b border-[var(--border)] bg-[var(--s2)] flex flex-wrap items-center gap-2.5">
        <span className="font-display text-xs sm:text-sm font-extrabold text-[var(--text)] mr-1">
          Overall Total:
        </span>
        <div className="inline-flex flex-col items-center px-3.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] min-w-[96px]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
            {prevFyLbl}
          </span>
          <span className="font-display text-sm sm:text-[15px] font-extrabold tabular-nums">
            {fmtMatMoney(totalOpeningAssets)}
          </span>
        </div>
        <span className="w-6 h-6 rounded-full bg-[var(--s3)] border border-[var(--border)] inline-flex items-center justify-center text-xs font-extrabold text-[var(--muted)]">
          +
        </span>
        <div className="inline-flex flex-col items-center px-3.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] min-w-[96px]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">YTD</span>
          <span className="font-display text-sm sm:text-[15px] font-extrabold tabular-nums">
            {fmtMatMoney(totalYtdAssets)}
          </span>
        </div>
        {cutoff === 11 && (
          <>
            <span className="w-6 h-6 rounded-full bg-[var(--s3)] border border-[var(--border)] inline-flex items-center justify-center text-xs font-extrabold text-[var(--muted)]">
              +
            </span>
            <div className="inline-flex flex-col items-center px-3.5 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] min-w-[96px]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                EOY Diff
              </span>
              <span className="font-display text-sm sm:text-[15px] font-extrabold tabular-nums">
                {fmtMatMoney(totalEoyDiffAssets, { plus: true })}
              </span>
            </div>
          </>
        )}
        <span className="w-6 h-6 rounded-full bg-[var(--s3)] border border-[var(--border)] inline-flex items-center justify-center text-xs font-extrabold text-[var(--muted)]">
          =
        </span>
        <div
          className="inline-flex flex-col items-center px-4 py-1.5 rounded-xl border min-w-[108px]"
          style={{
            background: 'var(--a-dim)',
            borderColor: 'var(--a-ring)',
          }}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
            Total
          </span>
          <span className="font-display text-base font-extrabold tabular-nums text-[var(--accent)]">
            {fmtMatMoney(overallChartTotal)}
          </span>
        </div>
      </div>

      <div className="p-3 sm:p-4 flex flex-col gap-4 bg-[var(--s2)]">
        {renderGroupBlock('liquid_assets', 'Liquid Asset')}
        {renderGroupBlock('non_liquid_assets', 'Non-Liquid Asset')}
        {renderGroupBlock('liabilities', 'Liabilities')}
        {renderGroupBlock('income', 'Income')}
      </div>
    </section>
  );
};
