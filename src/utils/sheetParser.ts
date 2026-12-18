import type {
  GroupKey,
  SchemaItem,
  SchemaSubcategory,
  SheetImportPlan,
  SheetItemAccumulator,
  SheetNewItemDesc,
  YearData,
} from '../types/finance';
import {
  getEoyEntry,
  getGroupDisplayName,
  getMonthEntry,
  getOpeningEntry,
  isAssetGroup,
  isAutoSavingItem,
  MONTHS_FULL,
  MONTHS_SHORT,
  parseMathAmount,
} from './financeEngine';

export function normSheetKey(s: unknown): string {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ');
}

export function resolveGroupKeyAlias(raw: unknown): GroupKey | '' {
  const k = normSheetKey(raw);
  if (!k) return '';
  if (k === 'income' || k === 'inflow' || k === 'inflows') return 'income';
  if (k === 'liquid asset' || k === 'liquid assets' || k === 'liquid') return 'liquid_assets';
  if (
    k === 'non liquid asset' ||
    k === 'non liquid assets' ||
    k === 'non-liquid asset' ||
    k === 'non-liquid'
  ) {
    return 'non_liquid_assets';
  }
  if (
    k === 'liabilities' ||
    k === 'liability' ||
    k === 'spending' ||
    k === 'expenses' ||
    k === 'outflow'
  ) {
    return 'liabilities';
  }
  return '';
}

export function parseMonthToken(raw: unknown, targetYr: number): number | null {
  const s = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!s) return null;
  const prevYrStr = String(targetYr - 1);

  if (
    /^from\s+\d{4}\b/.test(s) ||
    s === 'from yyyy' ||
    s === prevYrStr ||
    s === `${prevYrStr} balance` ||
    s === `${prevYrStr} carry over` ||
    s === `${prevYrStr} carryover` ||
    /^(?:opening|opening balance|start balance|starting balance|initial balance|carry over|carryover|carry forward|brought forward|b\/f|prev year|previous year)(?:\s*\(\$\))?$/.test(
      s
    )
  ) {
    return -1;
  }

  if (
    /^(?:eoy|eoy stocktake|eoy consolidation|eoy actual|eoy balance|eoy total|end of year|year end|year-end|consolidation|closing|closing balance|stocktake)(?:\s+\d{4})?(?:\s*\(\$\))?$/.test(
      s
    )
  ) {
    return 12;
  }

  for (let m = 0; m < 12; m++) {
    const sh = MONTHS_SHORT[m].toLowerCase();
    const fl = MONTHS_FULL[m].toLowerCase();
    if (
      s === sh ||
      s === fl ||
      s.startsWith(sh + ' ') ||
      s.startsWith(fl + ' ') ||
      s.endsWith(' ' + sh) ||
      s.endsWith(' ' + fl)
    ) {
      return m;
    }
  }

  const iso = s.match(/^20\d{2}[-/](\d{1,2})(?:[-/]\d{1,2})?$/);
  if (iso) {
    const mm = parseInt(iso[1], 10);
    if (mm >= 1 && mm <= 12) return mm - 1;
  }

  const dmy = s.match(/^\d{1,2}[-/](\d{1,2})[-/]20\d{2}$/);
  if (dmy) {
    const mm = parseInt(dmy[1], 10);
    if (mm >= 1 && mm <= 12) return mm - 1;
  }

  if (/^(0?[1-9]|1[0-2])$/.test(s)) {
    return parseInt(s, 10) - 1;
  }
  return null;
}

export function parseSheetCellNumber(raw: unknown): { hasValue: boolean; amount: number } {
  let s = String(raw ?? '').trim();
  if (!s || s === '-' || s === '—' || s === '–') return { hasValue: false, amount: 0 };
  if (/^\(\$?[\d,.\s]+\)$/.test(s)) {
    s = '-' + s.replace(/[()]/g, '');
  }
  const cleaned = s.replace(/[$,\s]/g, '');
  if (!cleaned || !/\d/.test(cleaned)) return { hasValue: false, amount: 0 };
  const amount = parseMathAmount(cleaned);
  return { hasValue: true, amount };
}

export function parseDelimitedGrid(rawText: string): string[][] {
  const text = String(rawText || '').replace(/^\uFEFF/, '');
  const firstLine = text.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
  const countOutsideQuotes = (line: string, ch: string) => {
    let inQ = false;
    let cnt = 0;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '"') inQ = !inQ;
      else if (!inQ && line[i] === ch) cnt++;
    }
    return cnt;
  };
  const tabs = countOutsideQuotes(firstLine, '\t');
  const commas = countOutsideQuotes(firstLine, ',');
  const semis = countOutsideQuotes(firstLine, ';');
  const delim = tabs > 0 && tabs >= commas ? '\t' : semis > commas ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(cur.trim());
        cur = '';
      } else if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cur.trim());
        if (row.some((c) => c !== '')) rows.push(row);
        row = [];
        cur = '';
      } else {
        cur += ch;
      }
    }
  }
  row.push(cur.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export function buildSheetTemplateRows(
  schema: SchemaSubcategory[],
  yrObj: YearData,
  targetYr: number
): string[][] {
  const prevLbl = `From ${targetYr - 1}`;
  const header = ['Category', 'Subcategory', 'Breakdown', prevLbl, ...MONTHS_SHORT, 'EOY Consolidation'];
  const rows: string[][] = [header];
  for (const sub of schema) {
    const catName = getGroupDisplayName(sub.group);
    const isAsset = isAssetGroup(sub.group);
    for (const it of sub.items) {
      const isAuto = isAutoSavingItem(it.id);
      const openVal = isAsset ? getOpeningEntry(yrObj, it.id).amount : 0;
      const openStr = isAsset && openVal !== 0 ? String(openVal) : '';

      let fullYr = 0;
      const monthVals: string[] = [];
      for (let m = 0; m < 12; m++) {
        const amt = getMonthEntry(schema, yrObj, m, it.id).amount;
        fullYr += amt;
        monthVals.push(!isAuto && amt !== 0 ? String(amt) : '');
      }

      const recordedVal = Math.round((openVal + fullYr) * 100) / 100;
      const eoyEntry = isAsset ? getEoyEntry(yrObj, it.id, recordedVal) : { hasActual: false, amount: 0 };
      const eoyStr = isAsset && eoyEntry.hasActual ? String(eoyEntry.amount) : '';

      rows.push([catName, sub.name, it.name, openStr, ...monthVals, eoyStr]);
    }
  }
  return rows;
}

export type ParsedGoogleSheetUrl =
  | { kind: 'pub'; pubId: string; gid: string }
  | { kind: 'sheet'; sheetId: string; gid: string }
  | { kind: 'direct'; url: string; gid: string };

export function parseGoogleSheetUrl(rawUrl: string): ParsedGoogleSheetUrl | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  const pubMatch = trimmed.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9-_]+)/);
  const gidMatch = trimmed.match(/[?&#]gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : '';
  if (pubMatch) return { kind: 'pub', pubId: pubMatch[1], gid };
  const idMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (idMatch) return { kind: 'sheet', sheetId: idMatch[1], gid };
  if (/^https?:\/\//i.test(trimmed)) return { kind: 'direct', url: trimmed, gid };
  return null;
}

function fetchSheetViaGvizJsonp(sheetId: string, gid: string, tabName: string): Promise<string[][]> {
  return new Promise((resolve, reject) => {
    const cbName = `__pfGvizCb_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
    const script = document.createElement('script');
    const querySuffix = tabName
      ? `&sheet=${encodeURIComponent(tabName)}`
      : gid
      ? `&gid=${encodeURIComponent(gid)}`
      : '';

    let settled = false;
    const cleanup = () => {
      delete (window as unknown as Record<string, unknown>)[cbName];
      if (script.parentNode) script.parentNode.removeChild(script);
    };
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('Request timed out'));
    }, 12000);

    (window as unknown as Record<string, unknown>)[cbName] = (payload: {
      status?: string;
      errors?: { detailed_message?: string; message?: string }[];
      table?: {
        cols?: { label?: string }[];
        rows?: { c?: ({ v?: unknown; f?: unknown } | null)[] }[];
      };
    }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      if (!payload || payload.status === 'error' || !payload.table) {
        const msg =
          payload?.errors?.[0]?.detailed_message ||
          payload?.errors?.[0]?.message ||
          'Sheet access denied';
        reject(new Error(msg));
        return;
      }
      const cols = payload.table.cols || [];
      const rows = payload.table.rows || [];
      const out: string[][] = [];
      if (cols.some((c) => c && String(c.label || '').trim() !== '')) {
        out.push(cols.map((c) => String(c?.label ?? '').trim()));
      }
      for (const r of rows) {
        const cells = (r.c || []).map((cell) => {
          if (!cell || (cell.v === null && cell.v === undefined && !cell.f)) return '';
          if (typeof cell.v === 'number') return String(cell.v);
          if (cell.f !== undefined && cell.f !== null && String(cell.f).trim() !== '') {
            return String(cell.f);
          }
          return cell.v !== null && cell.v !== undefined ? String(cell.v) : '';
        });
        out.push(cells);
      }
      resolve(out);
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      cleanup();
      reject(new Error('Sheet is restricted or unreachable'));
    };

    script.src = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
      sheetId
    )}/gviz/tq?headers=1&tqx=responseHandler:${cbName}${querySuffix}`;
    document.head.appendChild(script);
  });
}

export async function fetchGoogleSheetGrid(rawUrl: string, tabName: string): Promise<string[][]> {
  const info = parseGoogleSheetUrl(rawUrl);
  if (!info) {
    throw new Error('Please enter a valid Google Sheets URL.');
  }

  let grid: string[][] | null = null;
  if (info.kind === 'pub') {
    const pubUrl = `https://docs.google.com/spreadsheets/d/e/${info.pubId}/pub?output=csv${
      info.gid ? `&gid=${info.gid}` : ''
    }`;
    const resp = await fetch(pubUrl);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const text = await resp.text();
    if (/^\s*<!doctype html/i.test(text) || /^\s*<html/i.test(text)) {
      throw new Error('Received HTML instead of CSV — check Publish to web settings.');
    }
    grid = parseDelimitedGrid(text);
  } else if (info.kind === 'direct') {
    const resp = await fetch(info.url);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const text = await resp.text();
    grid = parseDelimitedGrid(text);
  } else {
    const querySuffix = tabName
      ? `&sheet=${encodeURIComponent(tabName)}`
      : info.gid
      ? `&gid=${encodeURIComponent(info.gid)}`
      : '';
    const csvUrl = `https://docs.google.com/spreadsheets/d/${info.sheetId}/gviz/tq?tqx=out:csv${querySuffix}`;
    try {
      const resp = await fetch(csvUrl);
      if (resp.ok) {
        const text = await resp.text();
        if (text && !/^\s*<!doctype html/i.test(text) && !/^\s*<html/i.test(text)) {
          grid = parseDelimitedGrid(text);
        }
      }
    } catch {
      // Fallback to JSONP
    }
    if (!grid || grid.length === 0) {
      grid = await fetchSheetViaGvizJsonp(info.sheetId, info.gid, tabName);
    }
  }

  if (!grid || grid.length === 0) {
    throw new Error('Sheet returned no rows.');
  }
  return grid;
}

function matchSchemaBreakdownItem(
  schema: SchemaSubcategory[],
  catRaw: unknown,
  subRaw: unknown,
  itemRaw: unknown,
  idRaw: unknown
): { sub: SchemaSubcategory; it: SchemaItem; isNew?: boolean } | null {
  const itemKey = normSheetKey(itemRaw);
  const subKey = normSheetKey(subRaw);
  const grpKey = resolveGroupKeyAlias(catRaw);
  const idTrim = String(idRaw ?? '').trim();

  const allEntries: {
    sub: SchemaSubcategory;
    it: SchemaItem;
    itKey: string;
    subNameKey: string;
    subLblKey: string;
  }[] = [];
  for (const sub of schema) {
    for (const it of sub.items) {
      allEntries.push({
        sub,
        it,
        itKey: normSheetKey(it.name),
        subNameKey: normSheetKey(sub.name),
        subLblKey: normSheetKey(sub.entryLabel),
      });
    }
  }

  if (idTrim) {
    const byId = allEntries.find((e) => e.it.id === idTrim);
    if (byId) return byId;
  }
  if (!itemKey) return null;

  if (grpKey && subKey) {
    const exact = allEntries.find(
      (e) =>
        e.sub.group === grpKey &&
        (e.subNameKey === subKey || e.subLblKey === subKey) &&
        e.itKey === itemKey
    );
    if (exact) return exact;
  }
  if (subKey) {
    const bySub = allEntries.filter(
      (e) => (e.subNameKey === subKey || e.subLblKey === subKey) && e.itKey === itemKey
    );
    if (bySub.length === 1) return bySub[0];
    if (bySub.length > 1 && grpKey) {
      const narrowed = bySub.find((e) => e.sub.group === grpKey);
      if (narrowed) return narrowed;
    }
  }
  if (grpKey) {
    const byGrp = allEntries.filter((e) => e.sub.group === grpKey && e.itKey === itemKey);
    if (byGrp.length === 1) return byGrp[0];
  }
  const byItem = allEntries.filter((e) => e.itKey === itemKey);
  if (byItem.length === 1) return byItem[0];

  return null;
}

function isLikelyTotalOrHeaderRow(catRaw: unknown, subRaw: unknown, itemRaw: unknown): boolean {
  const joined = `${normSheetKey(catRaw)} ${normSheetKey(subRaw)} ${normSheetKey(itemRaw)}`.trim();
  if (!joined) return true;
  const ik = normSheetKey(itemRaw);
  if (!ik) return true;
  return (
    ik === 'total' ||
    ik.endsWith(' total') ||
    ik === 'subtotal' ||
    ik.endsWith(' subtotal') ||
    ik === 'grand total' ||
    ik === 'overall total' ||
    ik === 'ytd' ||
    ik === 'breakdown' ||
    ik === 'item' ||
    ik === 'category / breakdown' ||
    ik === 'category & breakdown'
  );
}

function resolveTargetSubcatForNewItem(
  schema: SchemaSubcategory[],
  catRaw: unknown,
  subRaw: unknown,
  preferAssetGroup = false
): SchemaSubcategory | null {
  const grpKey = resolveGroupKeyAlias(catRaw);
  const subKey = normSheetKey(subRaw);

  if (grpKey && subKey) {
    const exact = schema.find(
      (s) =>
        s.group === grpKey &&
        (normSheetKey(s.name) === subKey || normSheetKey(s.entryLabel) === subKey)
    );
    if (exact) return exact;
  }
  if (subKey) {
    const bySub = schema.filter(
      (s) => normSheetKey(s.name) === subKey || normSheetKey(s.entryLabel) === subKey
    );
    if (bySub.length === 1) return bySub[0];
    if (bySub.length > 1 && grpKey) {
      const narrowed = bySub.find((s) => s.group === grpKey);
      if (narrowed) return narrowed;
    }
    if (bySub.length > 1 && preferAssetGroup) {
      const assetNarrowed = bySub.find((s) => isAssetGroup(s.group));
      if (assetNarrowed) return assetNarrowed;
    }
    if (bySub.length > 0) return bySub[0];
  }
  if (grpKey) {
    const inGrp = schema.filter((s) => s.group === grpKey);
    if (inGrp.length > 0) {
      const othersSub = inGrp.find((s) => normSheetKey(s.name) === 'others');
      return othersSub || inGrp[inGrp.length - 1];
    }
  }
  if (preferAssetGroup) {
    return (
      schema.find((s) => s.id === 'liquid_others') ||
      schema.find((s) => isAssetGroup(s.group)) ||
      schema[0] ||
      null
    );
  }
  return schema.find((s) => s.id === 'general_spending') || schema[0] || null;
}

export function analyzeSheetGrid(
  schema: SchemaSubcategory[],
  grid: string[][],
  scopeFilter: string,
  fallbackSingleMonth: number,
  targetYr: number
): SheetImportPlan {
  if (!Array.isArray(grid) || grid.length < 2) {
    return { error: 'Not enough rows found in sheet.' };
  }

  let hdrIdx = 0;
  let bestScore = -1;
  for (let r = 0; r < Math.min(10, grid.length); r++) {
    const row = grid[r];
    let score = 0;
    for (const cell of row) {
      const k = normSheetKey(cell);
      if (
        [
          'category',
          'main category',
          'group',
          'subcategory',
          'sub category',
          'breakdown',
          'item',
          'sub item',
          'category / breakdown',
          'category & breakdown',
          'amount',
          'value',
          'month',
          'period',
          'date',
        ].includes(k)
      ) {
        score += 3;
      }
      const pm = parseMonthToken(cell, targetYr);
      if (pm !== null && (!/^\d+$/.test(String(cell).trim()) || String(cell).trim() === String(targetYr - 1))) {
        score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      hdrIdx = r;
    }
  }

  const headers = grid[hdrIdx].map((h) => String(h ?? '').trim());
  const findCol = (names: string[]) => headers.findIndex((h) => names.includes(normSheetKey(h)));

  const idCol = findCol(['id', 'item id', 'itemid']);
  const catCol = findCol(['category', 'main category', 'group', 'type']);
  const subCol = findCol(['subcategory', 'sub category', 'sub-category', 'section']);
  let itemCol = findCol([
    'breakdown',
    'item',
    'breakdown item',
    'sub item',
    'sub-item',
    'name',
    'category & breakdown',
    'category / breakdown',
    'description',
  ]);
  const remCol = findCol(['remark', 'remarks', 'note', 'notes', 'memo']);
  const monCol = findCol(['month', 'period', 'date']);
  const amtCol = findCol(['amount', 'value', 'entry', 'monthly amount', 'balance', 'actual', 'total ($)', '$']);

  const monthCols: { colIdx: number; periodIdx: number; label: string }[] = [];
  headers.forEach((h, cIdx) => {
    if ([idCol, catCol, subCol, itemCol, remCol, monCol].includes(cIdx)) return;
    const tok = parseMonthToken(h, targetYr);
    if (tok !== null && (!/^\d+$/.test(h) || h === String(targetYr - 1))) {
      monthCols.push({ colIdx: cIdx, periodIdx: tok, label: h });
    }
  });

  if (itemCol < 0) {
    const firstDataCol =
      monthCols.length > 0 ? monthCols[0].colIdx : amtCol >= 0 ? amtCol : headers.length;
    for (let c = firstDataCol - 1; c >= 0; c--) {
      if (c !== idCol && c !== catCol && c !== subCol && c !== monCol) {
        itemCol = c;
        break;
      }
    }
    if (itemCol < 0) itemCol = 0;
  }

  let layoutKind: 'matrix' | 'log' | 'single' = 'matrix';
  if (monthCols.length >= 1) {
    layoutKind = 'matrix';
  } else if (monCol >= 0 && amtCol >= 0) {
    layoutKind = 'log';
  } else if (amtCol >= 0) {
    layoutKind = 'single';
  } else if (headers.length >= 2) {
    layoutKind = 'single';
  } else {
    return {
      error:
        'Could not detect period columns (From YYYY / Jan..Dec / EOY) or an Amount column in the sheet header.',
    };
  }

  const defaultTargetP = scopeFilter !== 'all' ? parseInt(scopeFilter, 10) : fallbackSingleMonth;
  const sheetIsAssetOnly =
    (layoutKind === 'matrix' && monthCols.every((mc) => mc.periodIdx === -1 || mc.periodIdx === 12)) ||
    (layoutKind === 'single' && (defaultTargetP === -1 || defaultTargetP === 12)) ||
    scopeFilter === '-1' ||
    scopeFilter === '12';

  const itemMap = new Map<string, SheetItemAccumulator>();
  const pendingNewByKey = new Map<string, { sub: SchemaSubcategory; it: SchemaItem; isNew: boolean }>();
  const newItems: SheetNewItemDesc[] = [];
  const lastSeenItemInSub = new Map<string, string>();
  const unmatched: string[] = [];
  let lastCat = '';
  let lastSub = '';
  let newSeq = 0;

  const ensureEntryInMap = (matched: { sub: SchemaSubcategory; it: SchemaItem; isNew?: boolean }) => {
    if (!itemMap.has(matched.it.id)) {
      itemMap.set(matched.it.id, {
        sub: matched.sub,
        it: matched.it,
        isNew: Boolean(matched.isNew),
        cells: new Map(),
      });
    }
    return itemMap.get(matched.it.id)!;
  };

  const recordVal = (
    matched: { sub: SchemaSubcategory; it: SchemaItem; isNew?: boolean },
    periodIdx: number | null,
    amt: number,
    remark: string,
    additive = false
  ) => {
    if (periodIdx === null || periodIdx < -1 || periodIdx > 12) return;
    if ((periodIdx === -1 || periodIdx === 12) && !isAssetGroup(matched.sub.group)) return;
    if (isAutoSavingItem(matched.it.id) && periodIdx >= 0 && periodIdx <= 11) return;
    if (scopeFilter !== 'all') {
      const wantMonth = parseInt(scopeFilter, 10);
      if (periodIdx !== wantMonth) return;
    }

    const entry = ensureEntryInMap(matched);
    if (additive && entry.cells.has(periodIdx)) {
      const prev = entry.cells.get(periodIdx)!;
      const nextAmt = Math.round((prev.amount + amt) * 100) / 100;
      const nextRem = [prev.remark, remark].filter(Boolean).join('; ');
      entry.cells.set(periodIdx, { amount: nextAmt, remark: nextRem });
    } else {
      entry.cells.set(periodIdx, { amount: Math.round(amt * 100) / 100, remark: remark || '' });
    }
  };

  for (let r = hdrIdx + 1; r < grid.length; r++) {
    const row = grid[r];
    if (!row || row.every((c) => !String(c ?? '').trim())) continue;

    const rawCat = catCol >= 0 ? row[catCol] : '';
    const rawSub = subCol >= 0 ? row[subCol] : '';
    const rawItem = String(row[itemCol] ?? '').trim();
    const rawId = idCol >= 0 ? row[idCol] : '';
    const rawRem = remCol >= 0 ? String(row[remCol] ?? '').trim() : '';

    if (String(rawCat || '').trim()) lastCat = rawCat;
    if (String(rawSub || '').trim()) lastSub = rawSub;

    const effCat = String(rawCat || '').trim() || lastCat;
    const effSub = String(rawSub || '').trim() || lastSub;

    if (isLikelyTotalOrHeaderRow(effCat, effSub, rawItem)) continue;

    let rowTouchesAssetPeriod = sheetIsAssetOnly;
    if (!rowTouchesAssetPeriod && layoutKind === 'matrix') {
      const populatedPeriods = monthCols
        .filter((mc) => parseSheetCellNumber(row[mc.colIdx]).hasValue)
        .map((mc) => mc.periodIdx);
      if (populatedPeriods.length > 0 && populatedPeriods.every((p) => p === -1 || p === 12)) {
        rowTouchesAssetPeriod = true;
      }
    } else if (!rowTouchesAssetPeriod && layoutKind === 'log') {
      const rowP = parseMonthToken(row[monCol], targetYr);
      if (rowP === -1 || rowP === 12) rowTouchesAssetPeriod = true;
    }

    let matched = matchSchemaBreakdownItem(schema, effCat, effSub, rawItem, rawId);
    if (!matched) {
      const targetSub = resolveTargetSubcatForNewItem(schema, effCat, effSub, rowTouchesAssetPeriod);
      if (!targetSub) {
        unmatched.push([effCat, effSub, rawItem].filter(Boolean).join(' › '));
        continue;
      }
      if ((scopeFilter === '-1' || scopeFilter === '12') && !isAssetGroup(targetSub.group)) {
        continue;
      }
      const newKey = `${targetSub.id}::${normSheetKey(rawItem)}`;
      if (pendingNewByKey.has(newKey)) {
        matched = pendingNewByKey.get(newKey)!;
      } else {
        const tempId = `__new_item_${++newSeq}`;
        const afterId = lastSeenItemInSub.get(targetSub.id) || null;
        newItems.push({
          tempId,
          subId: targetSub.id,
          name: rawItem,
          insertAfterId: afterId,
        });
        const newMatched = {
          sub: targetSub,
          it: { id: tempId, name: rawItem },
          isNew: true,
        };
        pendingNewByKey.set(newKey, newMatched);
        matched = newMatched;
        ensureEntryInMap(matched);
      }
    }

    lastSeenItemInSub.set(matched.sub.id, matched.it.id);

    if (layoutKind === 'matrix') {
      for (const mc of monthCols) {
        const parsed = parseSheetCellNumber(row[mc.colIdx]);
        if (parsed.hasValue) {
          recordVal(matched, mc.periodIdx, parsed.amount, monthCols.length === 1 ? rawRem : '', false);
        }
      }
    } else if (layoutKind === 'log') {
      const pIdx = parseMonthToken(row[monCol], targetYr);
      const parsed = parseSheetCellNumber(row[amtCol]);
      if (pIdx !== null && parsed.hasValue) {
        recordVal(matched, pIdx, parsed.amount, rawRem, true);
      }
    } else {
      const valCol = amtCol >= 0 ? amtCol : itemCol + 1;
      const parsed = parseSheetCellNumber(row[valCol]);
      if (parsed.hasValue) {
        recordVal(matched, defaultTargetP, parsed.amount, rawRem, true);
      }
    }
  }

  const touchedPeriods = new Set<number>();
  let totalCells = 0;
  for (const obj of itemMap.values()) {
    for (const pIdx of obj.cells.keys()) {
      touchedPeriods.add(pIdx);
      totalCells++;
    }
  }

  return {
    layoutKind,
    itemMap,
    newItems,
    unmatched: Array.from(new Set(unmatched)),
    touchedPeriods: Array.from(touchedPeriods).sort((a, b) => a - b),
    totalCells,
  };
}
