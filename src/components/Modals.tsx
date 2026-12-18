import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clipboard,
  Copy,
  Database,
  Download,
  GripVertical,
  Info,
  Link2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AccentId,
  DarkPreset,
  DashboardState,
  GroupKey,
  SchemaSubcategory,
  SheetImportPlan,
  SplitRow,
  ThemeMode,
  YearAnalytics,
} from '../types/finance';
import {
  ACCENTS,
  fmtMoney,
  getGroupDisplayName,
  getItemRecordedTotal,
  getMonthEntry,
  getOpeningEntry,
  getPeriodFullLabel,
  isAssetGroup,
  isAutoSavingItem,
  MONTHS_FULL,
  MONTHS_SHORT,
  parseMathAmount,
  pickNextCategoryColor,
} from '../utils/financeEngine';
import {
  analyzeSheetGrid,
  buildSheetTemplateRows,
  fetchGoogleSheetGrid,
  normSheetKey,
  parseDelimitedGrid,
  parseMonthToken,
} from '../utils/sheetParser';

/* ── 1. OPENING STOCKTAKE MODAL ── */
interface StocktakeModalProps {
  open: boolean;
  year: number;
  analytics: YearAnalytics;
  onClose: () => void;
  onSave: (entries: Record<string, { amount: number; remark: string }>) => void;
}

export const StocktakeModal: React.FC<StocktakeModalProps> = ({
  open,
  year,
  analytics,
  onClose,
  onSave,
}) => {
  const [drafts, setDrafts] = useState<Record<string, { amount: string; remark: string }>>({});

  useEffect(() => {
    if (!open) return;
    const init: Record<string, { amount: string; remark: string }> = {};
    const subs = [
      ...analytics.groups.liquid_assets.subcats,
      ...analytics.groups.non_liquid_assets.subcats,
    ];
    for (const sub of subs) {
      for (const it of sub.items) {
        const cell = getOpeningEntry(analytics.yrObj, it.id);
        init[it.id] = {
          amount: cell.amount !== 0 ? String(cell.amount) : '',
          remark: cell.remark || '',
        };
      }
    }
    setDrafts(init);
  }, [open, analytics]);

  if (!open) return null;
  const prevYrLabel = String(year - 1);
  const subs = [
    ...analytics.groups.liquid_assets.subcats,
    ...analytics.groups.non_liquid_assets.subcats,
  ];

  const handleSave = () => {
    const out: Record<string, { amount: number; remark: string }> = {};
    for (const [id, d] of Object.entries(drafts)) {
      out[id] = { amount: parseMathAmount(d.amount), remark: d.remark.trim() };
    }
    onSave(out);
  };

  return (
    <div
      className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-[var(--overlay-bg)] backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[720px] max-h-[90dvh] bg-[var(--surface)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl flex flex-col shadow-2xl overflow-hidden animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-extrabold text-[var(--text)]">
              Edit {prevYrLabel} Balances
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Set {prevYrLabel} carry-over Asset balances and notes for {year}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex-1">
          <div className="flex flex-col gap-3">
            {subs.map((sub) => (
              <div
                key={sub.id}
                className="border border-[var(--border)] rounded-xl overflow-hidden bg-[var(--surface)]"
              >
                <div className="px-3.5 py-2 bg-[var(--s2)] border-b border-[var(--border)] flex items-center gap-2 font-bold text-xs">
                  <span
                    className="w-2.5 h-2.5 rounded-[3px]"
                    style={{ backgroundColor: sub.color }}
                  />
                  <span>{sub.name}</span>
                  <span className="text-[var(--muted)] font-medium">
                    ({getGroupDisplayName(sub.group)})
                  </span>
                </div>
                <div className="divide-y divide-[var(--border)]">
                  {sub.items.map((it) => {
                    const d = drafts[it.id] || { amount: '', remark: '' };
                    return (
                      <div
                        key={it.id}
                        className="p-3 grid grid-cols-1 sm:grid-cols-[1.2fr_150px_1.3fr] gap-2 items-center"
                      >
                        <span className="text-sm sm:text-xs font-semibold text-[var(--text)]">
                          {it.name}
                        </span>
                        <div className="flex items-center bg-[var(--input-bg)] border border-[var(--border)] rounded-lg px-2.5 h-10 sm:h-8 focus-within:border-[var(--accent)]">
                          <span className="text-xs text-[var(--muted)] font-semibold mr-1">$</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={d.amount}
                            placeholder="0"
                            onChange={(e) =>
                              setDrafts((prev) => ({
                                ...prev,
                                [it.id]: { ...d, amount: e.target.value },
                              }))
                            }
                            className="w-full bg-transparent outline-none text-right font-bold tabular-nums text-base sm:text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          value={d.remark}
                          placeholder="Notes…"
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [it.id]: { ...d, remark: e.target.value },
                            }))
                          }
                          className="w-full bg-[var(--input-bg)] border border-[var(--border)] rounded-lg px-2.5 h-10 sm:h-8 text-base sm:text-xs outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--s2)] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11.5px] text-[var(--muted)] hidden sm:inline">
            Changes auto-consolidate into Overall Mode.
          </span>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-bold min-h-[40px]"
            >
              Save &amp; Consolidate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── 2. ITEMIZED SPLIT MODAL ── */
interface SplitModalProps {
  ctx: { subId: string; itemId: string } | null;
  state: DashboardState;
  onClose: () => void;
  onApply: (itemId: string, rows: SplitRow[], clearToSingle?: boolean) => void;
}

export const SplitEntriesModal: React.FC<SplitModalProps> = ({
  ctx,
  state,
  onClose,
  onApply,
}) => {
  const [rows, setRows] = useState<{ label: string; amount: string }[]>([]);

  const sub = ctx ? state.schema.find((s) => s.id === ctx.subId) : undefined;
  const item = sub?.items.find((i) => i.id === ctx?.itemId);

  useEffect(() => {
    if (!ctx || !sub || !item) return;
    const yrObj = state.years[state.selectedYear];
    if (!yrObj) return;
    const recTot =
      state.selectedMonth === 12 ? getItemRecordedTotal(state.schema, yrObj, ctx.itemId) : 0;
    const cell = getMonthEntry(state.schema, yrObj, state.selectedMonth, ctx.itemId, recTot);
    const hasVal =
      state.selectedMonth === 12
        ? Boolean(cell.hasActual)
        : cell.amount !== 0 || Boolean(cell.remark);

    if (cell.splits && cell.splits.length > 0) {
      setRows(cell.splits.map((s) => ({ label: s.label, amount: String(s.amount) })));
    } else if (hasVal) {
      setRows([{ label: cell.remark || item.name, amount: String(cell.amount) }]);
    } else {
      setRows([{ label: '', amount: '' }]);
    }
  }, [ctx, state, sub, item]);

  if (!ctx || !sub || !item) return null;

  const total = rows.reduce((s, r) => s + parseMathAmount(r.amount), 0);
  const periodTitle = getPeriodFullLabel(state.selectedMonth, state.selectedYear);

  const handleSave = (clearToSingle = false) => {
    const cleaned = rows
      .map((r) => ({
        label: r.label.trim(),
        amount: parseMathAmount(r.amount),
        rawSet: r.amount.trim() !== '',
      }))
      .filter((r) => r.label || r.amount !== 0 || r.rawSet)
      .map(({ label, amount }) => ({ label, amount }));
    onApply(ctx.itemId, cleaned, clearToSingle);
  };

  return (
    <div
      className="fixed inset-0 z-[310] flex items-end sm:items-center justify-center bg-[var(--overlay-bg)] backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[620px] max-h-[88dvh] bg-[var(--surface)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl flex flex-col shadow-2xl overflow-hidden animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-extrabold text-[var(--text)]">
              {periodTitle} — {sub.entryLabel}: {item.name}
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Break down multiple accounts or receipts; they auto-sum into the period total.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          <div className="flex flex-col gap-2.5">
            {rows.map((r, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-[1fr_140px_36px] gap-2 items-center"
              >
                <input
                  type="text"
                  placeholder="Item description / remark…"
                  value={r.label}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x))
                    )
                  }
                  className="bg-[var(--input-bg)] border border-[var(--border)] rounded-lg px-3 h-10 sm:h-9 text-base sm:text-xs outline-none focus:border-[var(--accent)]"
                />
                <div className="flex items-center bg-[var(--input-bg)] border border-[var(--border)] rounded-lg px-2.5 h-10 sm:h-9 focus-within:border-[var(--accent)]">
                  <span className="text-xs text-[var(--muted)] font-semibold mr-1">$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    placeholder="0"
                    value={r.amount}
                    onChange={(e) =>
                      setRows((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, amount: e.target.value } : x))
                      )
                    }
                    className="w-full bg-transparent outline-none text-right font-bold tabular-nums text-base sm:text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = rows.filter((_, i) => i !== idx);
                    setRows(next.length > 0 ? next : [{ label: '', amount: '' }]);
                  }}
                  className="w-9 h-9 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--muted)] hover:text-[var(--neg)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between">
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
            >
              Revert to Single Value
            </button>
            <div className="text-sm tabular-nums">
              Consolidated Sum: <strong>{fmtMoney(total)}</strong>
            </div>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--s2)] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setRows((prev) => [...prev, { label: '', amount: '' }])}
            className="px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold min-h-[40px]"
          >
            + Add Line Item
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold min-h-[40px]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-bold min-h-[40px]"
            >
              Apply Sum
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ── 3. CATEGORIES & BREAKDOWN MANAGER MODAL ── */
interface CategoriesModalProps {
  open: boolean;
  filterGroup: GroupKey | null;
  schema: SchemaSubcategory[];
  onClose: () => void;
  onUpdateSchema: (next: SchemaSubcategory[]) => void;
  onNotify: (msg: string) => void;
}

export const CategoriesModal: React.FC<CategoriesModalProps> = ({
  open,
  filterGroup,
  schema,
  onClose,
  onUpdateSchema,
  onNotify,
}) => {
  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState<GroupKey>('liabilities');
  const [dragCtx, setDragCtx] = useState<{ fromSubId: string; itemId: string } | null>(null);

  if (!open) return null;

  const visibleSubs = filterGroup ? schema.filter((s) => s.group === filterGroup) : schema;
  const isLockedCategory = (sub: SchemaSubcategory) =>
    sub.id === 'bank_savings' || sub.items.some((x) => isAutoSavingItem(x.id));

  const handleAddCategory = () => {
    const name = newCatName.trim();
    if (!name) return;
    const grp = filterGroup || newCatGroup;
    if (schema.some((s) => s.group === grp && normSheetKey(s.name) === normSheetKey(name))) {
      onNotify(`"${name}" already exists in ${getGroupDisplayName(grp)}`);
      return;
    }
    const subId = `cat_${Date.now().toString(36)}`;
    const newSub: SchemaSubcategory = {
      id: subId,
      group: grp,
      name,
      entryLabel: name,
      color: pickNextCategoryColor(schema, grp),
      carryOpening: isAssetGroup(grp),
      items: [{ id: `${subId}_main`, name }],
    };
    const next = [...schema];
    let lastIdx = -1;
    next.forEach((s, i) => {
      if (s.group === grp) lastIdx = i;
    });
    if (lastIdx >= 0) next.splice(lastIdx + 1, 0, newSub);
    else next.push(newSub);
    onUpdateSchema(next);
    setNewCatName('');
    onNotify(`Added category "${name}"`);
  };

  const handleRenameCategory = (subId: string, val: string) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    onUpdateSchema(
      schema.map((s) =>
        s.id === subId && !isLockedCategory(s)
          ? { ...s, name: trimmed, entryLabel: trimmed }
          : s
      )
    );
  };

  const handleNudgeCategory = (subId: string, dir: -1 | 1) => {
    const idx = schema.findIndex((s) => s.id === subId);
    if (idx < 0) return;
    const grp = schema[idx].group;
    let targetIdx = -1;
    if (dir < 0) {
      for (let i = idx - 1; i >= 0; i--) {
        if (schema[i].group === grp) {
          targetIdx = i;
          break;
        }
      }
    } else {
      for (let i = idx + 1; i < schema.length; i++) {
        if (schema[i].group === grp) {
          targetIdx = i;
          break;
        }
      }
    }
    if (targetIdx < 0) return;
    const next = [...schema];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    onUpdateSchema(next);
  };

  const handleDeleteCategory = (subId: string) => {
    const sub = schema.find((s) => s.id === subId);
    if (!sub || isLockedCategory(sub)) return;
    if (!window.confirm(`Delete category "${sub.name}" and its ${sub.items.length} item(s)?`)) return;
    onUpdateSchema(schema.filter((s) => s.id !== subId));
    onNotify(`Deleted category "${sub.name}"`);
  };

  const handleAddItem = (subId: string) => {
    const name = window.prompt('New breakdown sub-item name:');
    if (!name || !name.trim()) return;
    onUpdateSchema(
      schema.map((s) =>
        s.id === subId
          ? {
              ...s,
              items: [...s.items, { id: `${subId}_${Date.now().toString(36)}`, name: name.trim() }],
            }
          : s
      )
    );
  };

  const handleRenameItem = (subId: string, itemId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || isAutoSavingItem(itemId)) return;
    onUpdateSchema(
      schema.map((s) =>
        s.id === subId
          ? {
              ...s,
              items: s.items.map((it) => (it.id === itemId ? { ...it, name: trimmed } : it)),
            }
          : s
      )
    );
  };

  const handleNudgeItem = (subId: string, idx: number, dir: -1 | 1) => {
    onUpdateSchema(
      schema.map((s) => {
        if (s.id !== subId) return s;
        const target = idx + dir;
        if (target < 0 || target >= s.items.length) return s;
        const items = [...s.items];
        const [moved] = items.splice(idx, 1);
        items.splice(target, 0, moved);
        return { ...s, items };
      })
    );
  };

  const handleDeleteItem = (subId: string, itemId: string) => {
    if (isAutoSavingItem(itemId)) return;
    const sub = schema.find((s) => s.id === subId);
    if (!sub || sub.items.length <= 1) return;
    const it = sub.items.find((i) => i.id === itemId);
    if (!window.confirm(`Remove "${it?.name}" from ${sub.name}?`)) return;
    onUpdateSchema(
      schema.map((s) =>
        s.id === subId ? { ...s, items: s.items.filter((i) => i.id !== itemId) } : s
      )
    );
  };

  const handleDropOnItem = (targetSubId: string, targetItemId: string) => {
    if (!dragCtx || isAutoSavingItem(dragCtx.itemId)) return;
    if (dragCtx.fromSubId === targetSubId && dragCtx.itemId === targetItemId) return;
    const fromSub = schema.find((s) => s.id === dragCtx.fromSubId);
    if (!fromSub) return;
    if (dragCtx.fromSubId !== targetSubId && fromSub.items.length <= 1) {
      onNotify('Each subcategory must keep at least 1 breakdown item');
      return;
    }
    const next = schema.map((s) => ({ ...s, items: [...s.items] }));
    const src = next.find((s) => s.id === dragCtx.fromSubId)!;
    const dst = next.find((s) => s.id === targetSubId)!;
    const fromIdx = src.items.findIndex((i) => i.id === dragCtx.itemId);
    if (fromIdx < 0) return;
    const [moved] = src.items.splice(fromIdx, 1);
    const dstIdx = dst.items.findIndex((i) => i.id === targetItemId);
    dst.items.splice(dstIdx < 0 ? dst.items.length : dstIdx, 0, moved);
    setDragCtx(null);
    onUpdateSchema(next);
  };

  return (
    <div
      className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-[var(--overlay-bg)] backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[720px] max-h-[90dvh] bg-[var(--surface)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl flex flex-col shadow-2xl overflow-hidden animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-extrabold text-[var(--text)]">
              {filterGroup
                ? `${getGroupDisplayName(filterGroup)} — Category & Breakdown`
                : 'Manage Category & Breakdown'}
            </h3>
            <p className="text-xs text-[var(--muted)]">
              Add, rename, reorder, or delete categories and breakdown items.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex-1">
          {/* Add Category Bar */}
          <div className="flex flex-wrap items-center gap-2 p-3 bg-[var(--s2)] border border-[var(--border)] rounded-xl mb-4">
            {!filterGroup && (
              <select
                value={newCatGroup}
                onChange={(e) => setNewCatGroup(e.target.value as GroupKey)}
                className="fin-select px-3 py-2 text-xs font-semibold min-h-[40px]"
              >
                <option value="income">Income</option>
                <option value="liquid_assets">Liquid Asset</option>
                <option value="non_liquid_assets">Non-Liquid Asset</option>
                <option value="liabilities">Liabilities</option>
              </select>
            )}
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddCategory();
              }}
              placeholder="New category name…"
              className="flex-1 min-w-[160px] bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-base sm:text-xs outline-none focus:border-[var(--accent)] min-h-[40px]"
            />
            <button
              type="button"
              onClick={handleAddCategory}
              className="px-3.5 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-bold min-h-[40px] whitespace-nowrap"
            >
              + Add Category
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {visibleSubs.map((sub) => {
              const lockedCat = isLockedCategory(sub);
              const sameGroup = schema.filter((s) => s.group === sub.group);
              const posInGroup = sameGroup.findIndex((s) => s.id === sub.id);

              return (
                <div
                  key={sub.id}
                  className="border border-[var(--border)] rounded-xl p-3 bg-[var(--s2)]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                      <span
                        className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                        style={{ backgroundColor: sub.color }}
                      />
                      {lockedCat ? (
                        <span className="font-bold text-sm px-1">{sub.name}</span>
                      ) : (
                        <input
                          type="text"
                          defaultValue={sub.name}
                          onBlur={(e) => handleRenameCategory(sub.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
                          }}
                          className="font-bold text-sm bg-transparent border border-transparent hover:border-[var(--border)] focus:border-[var(--accent)] focus:bg-[var(--surface)] rounded-md px-1.5 py-0.5 outline-none max-w-[200px]"
                        />
                      )}
                      {!filterGroup && (
                        <span className="text-[11px] text-[var(--muted)]">
                          ({getGroupDisplayName(sub.group)})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={posInGroup <= 0}
                        onClick={() => handleNudgeCategory(sub.id, -1)}
                        className="w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center disabled:opacity-35"
                        title="Move category up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={posInGroup >= sameGroup.length - 1}
                        onClick={() => handleNudgeCategory(sub.id, 1)}
                        className="w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center disabled:opacity-35"
                        title="Move category down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddItem(sub.id)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold hover:bg-[var(--s3)]"
                      >
                        + Breakdown
                      </button>
                      {!lockedCat && (
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(sub.id)}
                          className="w-7 h-7 rounded-lg border border-[var(--border)] bg-[var(--surface)] flex items-center justify-center text-[var(--neg)]"
                          title={`Delete ${sub.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {sub.items.map((it, idx) => {
                      const lockedItem = isAutoSavingItem(it.id);
                      return (
                        <div
                          key={it.id}
                          draggable={!lockedItem}
                          onDragStart={() => setDragCtx({ fromSubId: sub.id, itemId: it.id })}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleDropOnItem(sub.id, it.id);
                          }}
                          className="flex items-center justify-between gap-2 bg-[var(--surface)] border border-[var(--border)] rounded-lg px-2.5 py-1.5"
                        >
                          <GripVertical
                            className={`w-4 h-4 shrink-0 ${
                              lockedItem ? 'text-[var(--light)] opacity-40' : 'text-[var(--light)] cursor-grab'
                            }`}
                          />
                          {lockedItem ? (
                            <span className="flex-1 text-xs font-bold px-1">{it.name}</span>
                          ) : (
                            <input
                              type="text"
                              defaultValue={it.name}
                              onBlur={(e) => handleRenameItem(sub.id, it.id, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur();
                              }}
                              className="flex-1 min-w-0 bg-transparent border border-transparent hover:border-[var(--border)] focus:border-[var(--accent)] focus:bg-[var(--input-bg)] rounded px-1.5 py-0.5 text-base sm:text-xs font-medium outline-none"
                            />
                          )}
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleNudgeItem(sub.id, idx, -1)}
                              className="w-7 h-7 rounded-md border border-[var(--border)] flex items-center justify-center disabled:opacity-35"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === sub.items.length - 1}
                              onClick={() => handleNudgeItem(sub.id, idx, 1)}
                              className="w-7 h-7 rounded-md border border-[var(--border)] flex items-center justify-center disabled:opacity-35"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            {!lockedItem && sub.items.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteItem(sub.id, it.id)}
                                className="w-7 h-7 rounded-md border border-[var(--border)] flex items-center justify-center text-[var(--neg)]"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--s2)] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-3 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-bold min-h-[40px]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

/* ── 4. DATA SOURCE SYNC MODAL (GOOGLE SHEETS / CSV / PASTE) ── */
interface DataSourceModalProps {
  open: boolean;
  state: DashboardState;
  onClose: () => void;
  onUpdateSyncPrefs: (url: string, tabName: string, writeMode: 'merge' | 'replace') => void;
  onApplyPlan: (
    plan: SheetImportPlan,
    targetYr: number,
    writeMode: 'merge' | 'replace'
  ) => void;
  onNotify: (msg: string) => void;
}

export const DataSourceModal: React.FC<DataSourceModalProps> = ({
  open,
  state,
  onClose,
  onUpdateSyncPrefs,
  onApplyPlan,
  onNotify,
}) => {
  const [tab, setTab] = useState<'link' | 'file' | 'paste'>('link');
  const [sheetUrl, setSheetUrl] = useState(state.sheetSync?.url || '');
  const [tabName, setTabName] = useState(state.sheetSync?.tabName || '');
  const [pasteText, setPasteText] = useState('');
  const [targetYear, setTargetYear] = useState(state.selectedYear);
  const [scopeMonth, setScopeMonth] = useState<string>('all');
  const [writeMode, setWriteMode] = useState<'merge' | 'replace'>(
    state.sheetSync?.writeMode || 'merge'
  );
  const [rawGrid, setRawGrid] = useState<string[][] | null>(null);
  const [sourceLabel, setSourceLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setSheetUrl(state.sheetSync?.url || '');
    setTabName(state.sheetSync?.tabName || '');
    setWriteMode(state.sheetSync?.writeMode || 'merge');
    setTargetYear(state.selectedYear);
  }, [open, state]);

  if (!open) return null;

  const fallbackMonth =
    state.mode === 'entry' && state.selectedMonth >= -1 && state.selectedMonth <= 12
      ? state.selectedMonth
      : state.summaryMonth;

  const plan: SheetImportPlan | null = rawGrid
    ? analyzeSheetGrid(state.schema, rawGrid, scopeMonth, fallbackMonth, targetYear)
    : null;

  const knownYears = Array.from(
    new Set([
      2024,
      2025,
      2026,
      2027,
      2028,
      2029,
      2030,
      state.selectedYear - 1,
      state.selectedYear,
      state.selectedYear + 1,
      ...Object.keys(state.years).map(Number),
    ])
  ).sort((a, b) => a - b);

  const fmtPeriodShort = (pIdx: number) => {
    if (pIdx === -1) return `From ${targetYear - 1}`;
    if (pIdx === 12) return 'EOY';
    return MONTHS_SHORT[pIdx] || 'Jan';
  };

  const handleCopyTemplate = () => {
    const yrObj = state.years[targetYear] || {
      startStocktake: { lockedAt: null, entries: {} },
      months: {},
      endStocktake: { lockedAt: null, entries: {} },
    };
    const rows = buildSheetTemplateRows(state.schema, yrObj, targetYear);
    const tsv = rows
      .map((r) => r.map((c) => String(c ?? '').replace(/[\t\r\n]+/g, ' ')).join('\t'))
      .join('\n');
    navigator.clipboard?.writeText(tsv).then(() => {
      onNotify('Copied template! Paste (Ctrl+V) into cell A1 of Google Sheets.');
    });
  };

  const handleDownloadTemplateCSV = () => {
    const yrObj = state.years[targetYear] || {
      startStocktake: { lockedAt: null, entries: {} },
      months: {},
      endStocktake: { lockedAt: null, entries: {} },
    };
    const rows = buildSheetTemplateRows(state.schema, yrObj, targetYear);
    const csv = rows
      .map((r) =>
        r
          .map((c) => {
            const s = String(c ?? '');
            return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(',')
      )
      .join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `personal-finance-sheet-template-${targetYear}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Downloaded .CSV template');
  };

  const handleFetchSheet = async () => {
    setErrorMsg('');
    setLoading(true);
    onUpdateSyncPrefs(sheetUrl.trim(), tabName.trim(), writeMode);
    try {
      const grid = await fetchGoogleSheetGrid(sheetUrl, tabName);
      setRawGrid(grid);
      setSourceLabel(tabName ? `Google Sheet (${tabName})` : 'Google Sheet');
      const hint = parseMonthToken(tabName, targetYear);
      if (hint !== null && hint >= -1 && hint <= 12) {
        setScopeMonth(String(hint));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const grid = parseDelimitedGrid(text);
      setErrorMsg('');
      setRawGrid(grid);
      setSourceLabel(`File: ${file.name}`);
      const baseName = file.name.replace(/\.[^.]+$/, '');
      const hint = parseMonthToken(baseName, targetYear);
      if (hint !== null && hint >= -1 && hint <= 12) {
        setScopeMonth(String(hint));
      }
    };
    reader.readAsText(file);
  };

  const canApply =
    plan && !plan.error && ((plan.totalCells ?? 0) > 0 || (plan.newItems?.length ?? 0) > 0);

  return (
    <div
      className="fixed inset-0 z-[300] flex items-end sm:items-center justify-center bg-[var(--overlay-bg)] backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-[720px] max-h-[90dvh] bg-[var(--surface)] border border-[var(--border)] rounded-t-3xl sm:rounded-2xl flex flex-col shadow-2xl overflow-hidden animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--a-dim)] text-[var(--accent)] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <h3 className="font-display text-base font-extrabold text-[var(--text)]">Data source</h3>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyTemplate}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold inline-flex items-center gap-1"
            >
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Copy Template</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTemplateCSV}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              .CSV
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-[var(--border)] flex items-center justify-center text-[var(--muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto flex-1">
          {/* Segmented Source Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-[var(--s2)] border border-[var(--border)] rounded-xl p-1 mb-3.5">
            {[
              { id: 'link', label: 'Google Sheet', icon: Link2 },
              { id: 'file', label: 'Upload File', icon: Upload },
              { id: 'paste', label: 'Paste Table', icon: Clipboard },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id as 'link' | 'file' | 'paste')}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--accent)] shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          {tab === 'link' && (
            <div className="bg-[var(--s2)] border border-[var(--border)] rounded-xl p-3.5 mb-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_145px_auto] gap-2">
                <input
                  type="url"
                  value={sheetUrl}
                  onChange={(e) => setSheetUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleFetchSheet();
                  }}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-base sm:text-xs outline-none focus:border-[var(--accent)]"
                />
                <input
                  type="text"
                  value={tabName}
                  onChange={(e) => setTabName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleFetchSheet();
                  }}
                  placeholder="Tab name (optional)"
                  className="bg-[var(--surface)] border border-[var(--border)] rounded-lg px-3 py-2 text-base sm:text-xs outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleFetchSheet}
                  className="px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-bold min-h-[38px] disabled:opacity-50"
                >
                  {loading ? 'Fetching…' : 'Fetch Sheet'}
                </button>
              </div>
              <div className="text-[11px] text-[var(--muted)] mt-2 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Share sheet as <b>Anyone with the link (Viewer)</b> or <b>Publish to web</b>
                </span>
              </div>
            </div>
          )}

          {tab === 'file' && (
            <label className="block bg-[var(--s2)] border border-dashed border-[var(--bh)] rounded-xl p-6 text-center cursor-pointer hover:border-[var(--accent)] hover:bg-[var(--a-dim)]/30 mb-3.5">
              <input
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
              <Upload className="w-6 h-6 mx-auto mb-2 text-[var(--accent)]" />
              <div className="text-xs font-bold text-[var(--text)]">
                Tap to select a .csv or .tsv file
              </div>
            </label>
          )}

          {tab === 'paste' && (
            <div className="bg-[var(--s2)] border border-[var(--border)] rounded-xl p-3 mb-3.5">
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => {
                  setPasteText(e.target.value);
                  if (e.target.value.trim()) {
                    setErrorMsg('');
                    setRawGrid(parseDelimitedGrid(e.target.value));
                    setSourceLabel('Pasted Table');
                  }
                }}
                placeholder="Paste cells from Google Sheets or Excel including header row…"
                className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-lg p-2.5 text-base sm:text-xs outline-none focus:border-[var(--accent)]"
              />
            </div>
          )}

          {/* 3-Column Import Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3.5">
            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)] mb-1">
                Target Year
              </label>
              <select
                value={targetYear}
                onChange={(e) => setTargetYear(parseInt(e.target.value, 10))}
                className="fin-select w-full px-2.5 py-2 text-xs font-semibold"
              >
                {knownYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)] mb-1">
                Period Filter
              </label>
              <select
                value={scopeMonth}
                onChange={(e) => setScopeMonth(e.target.value)}
                className="fin-select w-full px-2.5 py-2 text-xs font-semibold"
              >
                <option value="all">All Periods Found</option>
                <option value="-1">From {targetYear - 1} Only</option>
                {MONTHS_FULL.map((mName, idx) => (
                  <option key={mName} value={String(idx)}>
                    {mName} Only
                  </option>
                ))}
                <option value="12">EOY Consolidation Only</option>
              </select>
            </div>
            <div>
              <label className="block text-[10.5px] font-bold uppercase tracking-wider text-[var(--muted)] mb-1">
                Write Mode
              </label>
              <select
                value={writeMode}
                onChange={(e) => {
                  const val = e.target.value as 'merge' | 'replace';
                  setWriteMode(val);
                  onUpdateSyncPrefs(sheetUrl, tabName, val);
                }}
                className="fin-select w-full px-2.5 py-2 text-xs font-semibold"
              >
                <option value="merge">Merge / Update non-empty</option>
                <option value="replace">Replace target period(s)</option>
              </select>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-[var(--neg-bg)] border border-[var(--neg-bd)] text-xs font-semibold text-[var(--neg)] mb-3">
              {errorMsg}
            </div>
          )}

          {plan?.error && (
            <div className="p-3 rounded-xl bg-[var(--neg-bg)] border border-[var(--neg-bd)] text-xs font-semibold text-[var(--neg)] mb-3">
              {plan.error}
            </div>
          )}

          {plan && !plan.error && (
            <>
              <div className="p-2.5 rounded-xl bg-[var(--s2)] border border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs mb-3">
                <span className="font-bold" style={{ color: 'var(--pos)' }}>
                  &#10003; {sourceLabel}
                </span>
                <span className="text-[var(--muted)]">
                  {(plan.itemMap?.size ?? 0) - (plan.newItems?.length ?? 0)} matched
                  {(plan.newItems?.length ?? 0) > 0 ? ` · +${plan.newItems!.length} new` : ''} ·{' '}
                  <b>{plan.totalCells ?? 0}</b> values (
                  {(plan.touchedPeriods || []).map(fmtPeriodShort).join(', ') || 'None'})
                </span>
              </div>

              {canApply && plan.itemMap && (
                <div className="max-h-[220px] overflow-auto border border-[var(--border)] rounded-xl">
                  <table className="w-full border-collapse text-xs tabular-nums">
                    <thead className="sticky top-0 bg-[var(--s2)] border-b border-[var(--border)] text-[10.5px] uppercase text-[var(--muted)]">
                      <tr>
                        <th className="text-left py-2 px-3">Category &rsaquo; Subcategory</th>
                        <th className="text-left py-2 px-3">Breakdown</th>
                        <th className="text-left py-2 px-3">Values</th>
                        <th className="text-right py-2 px-3">Sum</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {Array.from(plan.itemMap.values())
                        .filter((e) => e.isNew || e.cells.size > 0)
                        .map(({ sub, it, isNew, cells }) => {
                          const rowSum = Array.from(cells.values()).reduce(
                            (s, c) => s + c.amount,
                            0
                          );
                          return (
                            <tr key={it.id}>
                              <td className="py-2 px-3 text-[var(--muted)]">
                                {getGroupDisplayName(sub.group)} &rsaquo; {sub.name}
                              </td>
                              <td className="py-2 px-3 font-bold">
                                {it.name}{' '}
                                {isNew && (
                                  <span className="text-[10px] text-[var(--accent)] font-extrabold">
                                    +NEW
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3">
                                {Array.from(cells.entries())
                                  .sort((a, b) => a[0] - b[0])
                                  .map(([p, c]) => `${fmtPeriodShort(p)}: ${fmtMoney(c.amount)}`)
                                  .join(' · ') || 'New row'}
                              </td>
                              <td className="py-2 px-3 text-right font-bold">
                                {cells.size > 0 ? fmtMoney(rowSum) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--s2)] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold min-h-[40px]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canApply}
            onClick={() => plan && onApplyPlan(plan, targetYear, writeMode)}
            className="px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-bold min-h-[40px] disabled:opacity-45"
          >
            Import Data to {targetYear}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ── 5. THEME & DATA MENU POPOVER ── */
interface ThemePopoverProps {
  open: boolean;
  state: DashboardState;
  onClose: () => void;
  onSetTheme: (mode: ThemeMode) => void;
  onSetDarkPreset: (preset: DarkPreset) => void;
  onSetAccent: (accent: AccentId) => void;
  onLoadSample: () => void;
  onClearYear: () => void;
}

export const ThemePopover: React.FC<ThemePopoverProps> = ({
  open,
  state,
  onClose,
  onSetTheme,
  onSetDarkPreset,
  onSetAccent,
  onLoadSample,
  onClearYear,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[290]" onClick={onClose}>
      <div
        className="fixed top-[62px] right-4 w-[264px] bg-[var(--pop-bg)] backdrop-blur-xl border border-[var(--bh)] rounded-2xl p-4 shadow-2xl animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)] mb-1.5">
          Theme Mode
        </div>
        <div className="grid grid-cols-2 gap-1 bg-[var(--s2)] border border-[var(--border)] rounded-lg p-1 mb-3">
          {(['light', 'dark'] as ThemeMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onSetTheme(m)}
              className={`py-1.5 rounded-md text-xs font-semibold capitalize ${
                state.theme.mode === m
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--muted)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {state.theme.mode === 'dark' && (
          <div className="mb-3">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)] mb-1.5">
              Dark Surface
            </div>
            <div className="grid grid-cols-2 gap-1 bg-[var(--s2)] border border-[var(--border)] rounded-lg p-1">
              {(['midnight', 'obsidian', 'nordic', 'espresso'] as DarkPreset[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSetDarkPreset(p)}
                  className={`py-1 rounded-md text-[11px] font-semibold capitalize ${
                    state.theme.darkPreset === p
                      ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                      : 'text-[var(--muted)]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)] mb-2">
          Accent Colour
        </div>
        <div className="flex items-center gap-2 flex-wrap mb-3.5">
          {ACCENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => onSetAccent(a.id)}
              title={a.label}
              className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                state.theme.accent === a.id
                  ? 'border-[var(--text)] scale-110'
                  : 'border-transparent'
              }`}
              style={{ backgroundColor: a.hex }}
            />
          ))}
        </div>

        <div className="pt-3 border-t border-[var(--border)] flex flex-col gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="w-full py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold hover:bg-[var(--s2)]"
          >
            Load Demo Sample Data
          </button>
          <button
            type="button"
            onClick={onClearYear}
            className="w-full py-2 rounded-lg border border-[var(--neg-bd)] bg-[var(--neg-bg)] text-xs font-semibold text-[var(--neg)]"
          >
            Clear Current Year to $0
          </button>
        </div>
      </div>
    </div>
  );
};
