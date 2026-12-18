import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { GroupKey, YearAnalytics } from '../types/finance';
import {
  fmtMoney,
  fmtPct,
  MAIN_GROUPS,
  MONTHS_FULL,
  MONTHS_SHORT,
} from '../utils/financeEngine';

export interface HoverTarget {
  chartMode: 'monthly' | 'ytd' | 'total';
  groupKey: GroupKey;
  filterSubId?: string;
  x: number;
  y: number;
  pinned?: boolean;
}

interface DonutSlice {
  id: GroupKey;
  name: string;
  color: string;
  value: number;
  pct?: number;
}

interface DonutChartProps {
  slices: DonutSlice[];
  chartMode: 'ytd' | 'total';
  isLarge?: boolean;
  hoveredKey: string | null;
  onHover: (target: HoverTarget) => void;
  onMove: (x: number, y: number) => void;
  onLeave: () => void;
  onTap: (target: HoverTarget) => void;
}

export const DonutChartSVG: React.FC<DonutChartProps> = ({
  slices,
  chartMode,
  isLarge = false,
  hoveredKey,
  onHover,
  onMove,
  onLeave,
  onTap,
}) => {
  const R = isLarge ? 118 : 86;
  const rInner = isLarge ? 68 : 50;
  const vbX = isLarge ? 238 : 240;
  const vbY = isLarge ? 138 : 124;
  const svgCls = isLarge ? 'pie-svg-lg' : 'pie-svg-sm';
  const pctFont = isLarge ? 12.4 : 15.6;
  const nameFont = isLarge ? 11.6 : 14.8;
  const valFont = isLarge ? 11.2 : 14.4;
  const lineStep = isLarge ? 13.8 : 17;
  const edgePad = isLarge ? 23 : 27;
  const radialGap = isLarge ? 12 : 10;
  const minGap = isLarge ? 46 : 54;

  const pieTotal = slices.reduce((sum, s) => sum + s.value, 0);
  const enriched = slices.map((s) => ({
    ...s,
    pct: pieTotal > 0 ? (s.value / pieTotal) * 100 : 0,
  }));

  const totalStr = fmtMoney(pieTotal);
  const maxCenterFont = isLarge ? 17 : 15;
  const centerFont = Math.min(maxCenterFont, (rInner * 1.46) / Math.max(4, totalStr.length * 0.63));
  const positiveSlices = enriched.filter((s) => s.value > 0);

  if (positiveSlices.length === 0) {
    const emptyRing = `M 0 ${-R} A ${R} ${R} 0 1 1 0 ${R} A ${R} ${R} 0 1 1 0 ${-R} Z M 0 ${-rInner} A ${rInner} ${rInner} 0 1 0 0 ${rInner} A ${rInner} ${rInner} 0 1 0 0 ${-rInner} Z`;
    return (
      <svg
        className={svgCls}
        viewBox={`${-vbX} ${-vbY} ${vbX * 2} ${vbY * 2}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`${chartMode} hollow pie chart`}
      >
        <path
          d={emptyRing}
          fillRule="evenodd"
          fill="var(--s3)"
          stroke="var(--border)"
          strokeWidth="1.6"
          strokeDasharray="5 4"
        />
        <circle
          cx="0"
          cy="0"
          r={(rInner - 4.5).toFixed(1)}
          fill="var(--surface)"
          fillOpacity="0.82"
          stroke="var(--border)"
          strokeWidth="1"
        />
        <text className="pie-center-total" fontSize={centerFont.toFixed(1)} x="0" y="0">
          $0
        </text>
      </svg>
    );
  }

  interface CalloutItem {
    sl: DonutSlice & { pct: number };
    midAngle: number;
    y1: number;
    isRight: boolean;
    ly?: number;
  }

  const callouts: CalloutItem[] = [];
  const slicePaths: React.ReactNode[] = [];

  if (positiveSlices.length === 1) {
    const only = positiveSlices[0];
    const sliceKey = `${chartMode}:${only.id}`;
    const fullDonut = `M 0 ${-R} A ${R} ${R} 0 1 1 0 ${R} A ${R} ${R} 0 1 1 0 ${-R} Z M 0 ${-rInner} A ${rInner} ${rInner} 0 1 0 0 ${rInner} A ${rInner} ${rInner} 0 1 0 0 ${-rInner} Z`;
    slicePaths.push(
      <path
        key={only.id}
        className={`pie-slice ${hoveredKey === sliceKey ? 'is-hovered' : ''}`}
        d={fullDonut}
        fillRule="evenodd"
        fill={`url(#pieGrad_${chartMode}_0)`}
        onMouseEnter={(e) =>
          onHover({ chartMode, groupKey: only.id, x: e.clientX, y: e.clientY })
        }
        onMouseMove={(e) => onMove(e.clientX, e.clientY)}
        onMouseLeave={onLeave}
        onClick={(e) => {
          e.stopPropagation();
          onTap({ chartMode, groupKey: only.id, x: e.clientX, y: e.clientY, pinned: true });
        }}
      />
    );
    const midAngle = -Math.PI / 5;
    callouts.push({
      sl: only,
      midAngle,
      y1: (R + radialGap) * Math.sin(midAngle),
      isRight: true,
    });
  } else {
    let curAngle = -Math.PI / 2;
    for (let sIdx = 0; sIdx < positiveSlices.length; sIdx++) {
      const sl = positiveSlices[sIdx];
      const sweep = (sl.value / pieTotal) * Math.PI * 2;
      const endAngle = curAngle + sweep;
      const ox1 = R * Math.cos(curAngle);
      const oy1 = R * Math.sin(curAngle);
      const ox2 = R * Math.cos(endAngle);
      const oy2 = R * Math.sin(endAngle);
      const ix2 = rInner * Math.cos(endAngle);
      const iy2 = rInner * Math.sin(endAngle);
      const ix1 = rInner * Math.cos(curAngle);
      const iy1 = rInner * Math.sin(curAngle);
      const largeArc = sweep > Math.PI ? 1 : 0;
      const sliceKey = `${chartMode}:${sl.id}`;

      const d = `M ${ox1.toFixed(2)} ${oy1.toFixed(2)} A ${R} ${R} 0 ${largeArc} 1 ${ox2.toFixed(
        2
      )} ${oy2.toFixed(2)} L ${ix2.toFixed(2)} ${iy2.toFixed(
        2
      )} A ${rInner} ${rInner} 0 ${largeArc} 0 ${ix1.toFixed(2)} ${iy1.toFixed(2)} Z`;

      slicePaths.push(
        <path
          key={sl.id}
          className={`pie-slice ${hoveredKey === sliceKey ? 'is-hovered' : ''}`}
          d={d}
          fill={`url(#pieGrad_${chartMode}_${sIdx})`}
          stroke="var(--surface)"
          strokeWidth="2.4"
          strokeLinejoin="round"
          onMouseEnter={(e) =>
            onHover({ chartMode, groupKey: sl.id, x: e.clientX, y: e.clientY })
          }
          onMouseMove={(e) => onMove(e.clientX, e.clientY)}
          onMouseLeave={onLeave}
          onClick={(e) => {
            e.stopPropagation();
            onTap({ chartMode, groupKey: sl.id, x: e.clientX, y: e.clientY, pinned: true });
          }}
        />
      );

      const midAngle = curAngle + sweep / 2;
      callouts.push({
        sl,
        midAngle,
        y1: (R + radialGap) * Math.sin(midAngle),
        isRight: Math.cos(midAngle) >= -0.001,
      });
      curAngle = endAngle;
    }
  }

  const resolveSide = (items: CalloutItem[]) => {
    items.sort((a, b) => a.y1 - b.y1);
    const yMin = -vbY + edgePad;
    const yMax = vbY - edgePad;
    for (let i = 0; i < items.length; i++) {
      items[i].ly = Math.max(yMin, Math.min(yMax, items[i].y1));
      if (i > 0 && items[i].ly! - items[i - 1].ly! < minGap) {
        items[i].ly = Math.min(yMax, items[i - 1].ly! + minGap);
      }
    }
    for (let i = items.length - 2; i >= 0; i--) {
      if (items[i + 1].ly! - items[i].ly! < minGap) {
        items[i].ly = Math.max(yMin, items[i + 1].ly! - minGap);
      }
    }
  };

  const rightItems = callouts.filter((c) => c.isRight);
  const leftItems = callouts.filter((c) => !c.isRight);
  resolveSide(rightItems);
  resolveSide(leftItems);

  const clearR = R * 1.03 + radialGap;
  const halfBoxH = lineStep + valFont * 0.65;

  return (
    <svg
      className={svgCls}
      viewBox={`${-vbX} ${-vbY} ${vbX * 2} ${vbY * 2}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`${chartMode} hollow pie chart`}
    >
      <defs>
        {positiveSlices.map((sl, sIdx) => (
          <linearGradient key={sl.id} id={`pieGrad_${chartMode}_${sIdx}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={sl.color} stopOpacity="0.88" />
            <stop offset="100%" stopColor={sl.color} stopOpacity="1" />
          </linearGradient>
        ))}
      </defs>
      {slicePaths}
      <circle
        cx="0"
        cy="0"
        r={(rInner - 4.5).toFixed(1)}
        fill="var(--surface)"
        fillOpacity="0.82"
        stroke="var(--border)"
        strokeWidth="1"
      />
      <text className="pie-center-total" fontSize={centerFont.toFixed(1)} x="0" y="0">
        {totalStr}
      </text>
      {[...rightItems, ...leftItems].map((c) => {
        const ly = c.ly ?? c.y1;
        const yTop = ly - halfBoxH;
        const yBot = ly + halfBoxH;
        const yClosest = yTop <= 0 && yBot >= 0 ? 0 : Math.min(Math.abs(yTop), Math.abs(yBot));
        const xClear =
          yClosest < clearR
            ? Math.sqrt(clearR * clearR - yClosest * yClosest)
            : Math.max(6, Math.abs((R + radialGap) * Math.cos(c.midAngle)));
        const tx = c.isRight ? xClear : -xClear;
        const anchor = c.isRight ? 'start' : 'end';

        return (
          <g key={c.sl.id} pointerEvents="none">
            <text
              className="pie-ext-val"
              fontSize={pctFont}
              fontWeight="800"
              style={{ fill: c.sl.color }}
              textAnchor={anchor}
              x={tx.toFixed(1)}
              y={(ly - lineStep).toFixed(1)}
            >
              {fmtPct(c.sl.pct)}
            </text>
            <text
              className="pie-ext-name"
              fontSize={nameFont}
              textAnchor={anchor}
              x={tx.toFixed(1)}
              y={ly.toFixed(1)}
            >
              {c.sl.name}
            </text>
            <text
              className="pie-ext-val"
              fontSize={valFont}
              textAnchor={anchor}
              x={tx.toFixed(1)}
              y={(ly + lineStep).toFixed(1)}
            >
              {fmtMoney(c.sl.value)}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

interface MonthlySankeyProps {
  analytics: YearAnalytics;
  isLarge?: boolean;
  hoveredKey: string | null;
  onHover: (target: HoverTarget) => void;
  onMove: (x: number, y: number) => void;
  onLeave: () => void;
  onTap: (target: HoverTarget) => void;
}

interface SankeyNode {
  key: string;
  groupKey: GroupKey | '';
  subId: string;
  name: string;
  color: string;
  value: number;
  pct: number;
  interactive: boolean;
  y?: number;
  h?: number;
  midY?: number;
  hubY0?: number;
  hubH?: number;
  hubY1?: number;
  ly?: number;
  nameLines?: string[];
}

function wrapLabelText(text: string, maxChars: number, maxLines = 2): string[] {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean) return [''];
  if (clean.length <= maxChars) return [clean];

  const rawWords = clean.split(' ');
  const tokens: string[] = [];
  for (const word of rawWords) {
    if (word.length <= maxChars) {
      tokens.push(word);
      continue;
    }
    const parts = word.split(/(?<=[-/])/);
    if (parts.length > 1) {
      for (const p of parts) {
        if (p.length <= maxChars) {
          tokens.push(p);
        } else {
          for (let i = 0; i < p.length; i += maxChars) {
            tokens.push(p.slice(i, i + maxChars));
          }
        }
      }
    } else {
      for (let i = 0; i < word.length; i += maxChars) {
        tokens.push(word.slice(i, i + maxChars));
      }
    }
  }

  const lines: string[] = [];
  let current = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    const needsSpace = current.length > 0 && !current.endsWith('-') && !current.endsWith('/');
    const candidate = current ? (needsSpace ? `${current} ${tok}` : `${current}${tok}`) : tok;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length >= maxLines - 1) {
        const rest = tokens
          .slice(i)
          .reduce(
            (acc, t) => (!acc ? t : acc.endsWith('-') || acc.endsWith('/') ? `${acc}${t}` : `${acc} ${t}`),
            ''
          );
        lines.push(
          rest.length > maxChars ? `${rest.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…` : rest
        );
        return lines;
      }
      current = tok;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

export const MonthlySankeySVG: React.FC<MonthlySankeyProps> = ({
  analytics,
  isLarge = false,
  hoveredKey,
  onHover,
  onMove,
  onLeave,
  onTap,
}) => {
  const { groups, summaryMonth } = analytics;
  const INC = groups.income;
  const LQ = groups.liquid_assets;
  const NLQ = groups.non_liquid_assets;
  const L = groups.liabilities;

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 767px)');
    const handleChange = () => setIsMobile(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const mobileLarge = isLarge && isMobile;
  const W = isLarge ? 880 : 570;
  const H = isLarge ? 460 : 290;
  const svgCls = isLarge ? 'pie-svg-lg' : 'pie-svg-sm';
  const incTotal = Math.max(0, INC.monthTotal);
  const outTotal = Math.max(0, LQ.monthTotal) + Math.max(0, NLQ.monthTotal) + Math.max(0, L.monthTotal);

  if (incTotal <= 0 && outTotal <= 0) {
    const bx = (W - 220) / 2;
    const by = (H - 120) / 2;
    return (
      <svg
        className={svgCls}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Monthly Sankey chart"
      >
        <rect
          x={bx}
          y={by}
          width="220"
          height="120"
          rx="12"
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1.8"
          strokeDasharray="6 4"
        />
        <text
          x={W / 2}
          y={H / 2}
          fill="var(--muted)"
          fontSize="14"
          fontWeight="700"
          textAnchor="middle"
          dominantBaseline="central"
        >
          $0 — No {MONTHS_SHORT[summaryMonth]} entries
        </text>
      </svg>
    );
  }

  const cashOutTotal = Math.max(0, LQ.monthTotal) + Math.max(0, L.monthTotal);
  const savingsDeficit =
    cashOutTotal > incTotal + 0.01 ? Math.round((cashOutTotal - incTotal) * 100) / 100 : 0;
  const leftTotal = incTotal + savingsDeficit;

  const leftNodes: SankeyNode[] = INC.subcats
    .filter((sub) => sub.monthVal > 0)
    .map((sub) => ({
      key: `monthly:income:${sub.id}`,
      groupKey: 'income',
      subId: sub.id,
      name: sub.name,
      color: sub.color,
      value: sub.monthVal,
      pct: leftTotal > 0 ? (sub.monthVal / leftTotal) * 100 : 0,
      interactive: true,
    }));

  if (savingsDeficit > 0) {
    leftNodes.push({
      key: 'monthly:reserve',
      groupKey: 'income',
      subId: '',
      name: 'Savings',
      color: '#94A3B8',
      value: savingsDeficit,
      pct: leftTotal > 0 ? (savingsDeficit / leftTotal) * 100 : 100,
      interactive: false,
    });
  } else if (leftNodes.length === 0 && outTotal > 0) {
    leftNodes.push({
      key: 'monthly:reserve',
      groupKey: 'income',
      subId: '',
      name: 'Savings',
      color: '#94A3B8',
      value: outTotal,
      pct: 100,
      interactive: false,
    });
  }

  const rawOutputs: { id: GroupKey; name: string; color: string; value: number }[] = [
    {
      id: 'liquid_assets',
      name: MAIN_GROUPS.liquid_assets.name,
      color: MAIN_GROUPS.liquid_assets.color,
      value: Math.max(0, LQ.monthTotal),
    },
    {
      id: 'non_liquid_assets',
      name: MAIN_GROUPS.non_liquid_assets.name,
      color: MAIN_GROUPS.non_liquid_assets.color,
      value: Math.max(0, NLQ.monthTotal),
    },
    {
      id: 'liabilities',
      name: MAIN_GROUPS.liabilities.name,
      color: MAIN_GROUPS.liabilities.color,
      value: Math.max(0, L.monthTotal),
    },
  ];

  const rightNodes: SankeyNode[] = rawOutputs
    .filter((o) => o.value > 0)
    .map((o) => ({
      key: `monthly:${o.id}`,
      groupKey: o.id,
      subId: '',
      name: o.name,
      color: o.color,
      value: o.value,
      pct: outTotal > 0 ? (o.value / outTotal) * 100 : 0,
      interactive: true,
    }));

  if (incTotal > outTotal + 0.01) {
    const unalloc = Math.round((incTotal - outTotal) * 100) / 100;
    rightNodes.push({
      key: 'monthly:unallocated',
      groupKey: '',
      subId: '',
      name: 'Unallocated',
      color: '#94A3B8',
      value: unalloc,
      pct: (unalloc / incTotal) * 100,
      interactive: false,
    });
  }

  const yTop = isLarge ? 30 : 20;
  const yBot = H - yTop;
  const availSpan = yBot - yTop;
  const nodeGap = isLarge ? 18 : 12;
  const sidePad = mobileLarge ? 182 : isLarge ? 168 : 142;
  const nodeW = isLarge ? 13 : 10;
  const leftX = sidePad;
  const rightX = W - sidePad - nodeW;
  const hubW = isLarge ? 10 : 8;
  const hubX = (W - hubW) / 2;

  const layoutColumn = (nodes: SankeyNode[]) => {
    const n = nodes.length;
    const totalGaps = Math.max(0, n - 1) * nodeGap;
    const drawH = Math.max(60, availSpan - totalGaps);
    const sumVal = nodes.reduce((s, nd) => s + nd.value, 0) || 1;
    const rawHeights = nodes.map((nd) => Math.max(6, (nd.value / sumVal) * drawH));
    const rawSum = rawHeights.reduce((a, b) => a + b, 0);
    const scale = drawH / rawSum;
    const finalHeights = rawHeights.map((h) => h * scale);
    const totalUsed = finalHeights.reduce((a, b) => a + b, 0) + totalGaps;
    let curY = yTop + (availSpan - totalUsed) / 2;
    nodes.forEach((nd, i) => {
      nd.y = curY;
      nd.h = finalHeights[i];
      nd.midY = curY + nd.h / 2;
      curY += nd.h + nodeGap;
    });
  };

  layoutColumn(leftNodes);
  layoutColumn(rightNodes);

  const hubH = Math.max(64, Math.round(availSpan * 0.54));
  const hubY = yTop + (availSpan - hubH) / 2;

  const leftSum = leftNodes.reduce((s, nd) => s + nd.value, 0) || 1;
  let curHubL = hubY;
  leftNodes.forEach((nd) => {
    nd.hubY0 = curHubL;
    nd.hubH = (nd.value / leftSum) * hubH;
    nd.hubY1 = curHubL + nd.hubH;
    curHubL = nd.hubY1;
  });

  const rightSum = rightNodes.reduce((s, nd) => s + nd.value, 0) || 1;
  let curHubR = hubY;
  rightNodes.forEach((nd) => {
    nd.hubY0 = curHubR;
    nd.hubH = (nd.value / rightSum) * hubH;
    nd.hubY1 = curHubR + nd.hubH;
    curHubR = nd.hubY1;
  });

  const pctFont = mobileLarge ? 27.5 : isLarge ? 16.0 : 13.8;
  const nameFont = mobileLarge ? 25.5 : isLarge ? 14.8 : 12.8;
  const valFont = mobileLarge ? 24.5 : isLarge ? 14.4 : 12.6;
  const lineStep = mobileLarge ? 26.5 : isLarge ? 17.5 : 14.8;
  const nameLineStep = mobileLarge ? 24.5 : isLarge ? 16.0 : 13.6;
  const maxLabelChars = mobileLarge ? 12 : isLarge ? 14 : 13;

  const prepareLabels = (nodes: SankeyNode[]) => {
    for (const nd of nodes) {
      nd.nameLines = wrapLabelText(nd.name, maxLabelChars, 2);
    }
  };
  prepareLabels(leftNodes);
  prepareLabels(rightNodes);

  const getBlockHalfH = (nd: SankeyNode) => {
    const lineCount = nd.nameLines?.length || 1;
    const base = lineCount > 1 ? lineStep * 1.48 : lineStep;
    return base + Math.max(pctFont, valFont) * 0.55;
  };

  const resolveLabels = (nodes: SankeyNode[]) => {
    if (nodes.length === 0) return;
    const sorted = [...nodes].sort((a, b) => (a.midY ?? 0) - (b.midY ?? 0));
    const blockGapPad = mobileLarge ? 8 : isLarge ? 8 : 6;
    const edgeMargin = 4;
    const firstMin = getBlockHalfH(sorted[0]) + edgeMargin;
    const lastMax = H - getBlockHalfH(sorted[sorted.length - 1]) - edgeMargin;

    for (let i = 0; i < sorted.length; i++) {
      const halfCur = getBlockHalfH(sorted[i]);
      const curMin = halfCur + edgeMargin;
      const curMax = H - halfCur - edgeMargin;
      sorted[i].ly = Math.max(curMin, Math.min(curMax, sorted[i].midY ?? 0));
      if (i > 0) {
        const needed = getBlockHalfH(sorted[i - 1]) + halfCur + blockGapPad;
        if (sorted[i].ly! - sorted[i - 1].ly! < needed) {
          sorted[i].ly = Math.min(curMax, sorted[i - 1].ly! + needed);
        }
      }
    }
    for (let i = sorted.length - 2; i >= 0; i--) {
      const halfCur = getBlockHalfH(sorted[i]);
      const curMin = halfCur + edgeMargin;
      const needed = halfCur + getBlockHalfH(sorted[i + 1]) + blockGapPad;
      if (sorted[i + 1].ly! - sorted[i].ly! < needed) {
        sorted[i].ly = Math.max(curMin, sorted[i + 1].ly! - needed);
      }
    }
    if (sorted[0].ly! < firstMin) sorted[0].ly = firstMin;
    if (sorted[sorted.length - 1].ly! > lastMax) sorted[sorted.length - 1].ly = lastMax;
  };
  resolveLabels(leftNodes);
  resolveLabels(rightNodes);

  const hubColor = MAIN_GROUPS.income.color;
  const ribbonPath = (xA: number, yA0: number, yA1: number, xB: number, yB0: number, yB1: number) => {
    const mx = ((xA + xB) / 2).toFixed(1);
    return `M ${xA.toFixed(1)} ${yA0.toFixed(1)} C ${mx} ${yA0.toFixed(1)}, ${mx} ${yB0.toFixed(
      1
    )}, ${xB.toFixed(1)} ${yB0.toFixed(1)} L ${xB.toFixed(1)} ${yB1.toFixed(1)} C ${mx} ${yB1.toFixed(
      1
    )}, ${mx} ${yA1.toFixed(1)}, ${xA.toFixed(1)} ${yA1.toFixed(1)} Z`;
  };

  return (
    <svg
      className={svgCls}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Monthly Sankey flow chart"
    >
      <defs>
        {leftNodes.map((nd, idx) => (
          <linearGradient key={`lgL-${idx}`} id={`skGradL_${summaryMonth}_${idx}_${isLarge ? 'lg' : 'sm'}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={nd.color} stopOpacity="0.88" />
            <stop offset="50%" stopColor={nd.color} stopOpacity="0.58" />
            <stop offset="100%" stopColor={hubColor} stopOpacity="0.82" />
          </linearGradient>
        ))}
        {rightNodes.map((nd, idx) => (
          <linearGradient key={`lgR-${idx}`} id={`skGradR_${summaryMonth}_${idx}_${isLarge ? 'lg' : 'sm'}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={hubColor} stopOpacity="0.82" />
            <stop offset="50%" stopColor={nd.color} stopOpacity="0.58" />
            <stop offset="100%" stopColor={nd.color} stopOpacity="0.88" />
          </linearGradient>
        ))}
      </defs>

      {leftNodes.map((nd, idx) => {
        const gid = `skGradL_${summaryMonth}_${idx}_${isLarge ? 'lg' : 'sm'}`;
        const d = ribbonPath(leftX + nodeW, nd.y!, nd.y! + nd.h!, hubX, nd.hubY0!, nd.hubY1!);
        const active = hoveredKey === nd.key;
        const handlers = nd.interactive && nd.groupKey
          ? {
              onMouseEnter: (e: React.MouseEvent) =>
                onHover({
                  chartMode: 'monthly',
                  groupKey: nd.groupKey as GroupKey,
                  filterSubId: nd.subId,
                  x: e.clientX,
                  y: e.clientY,
                }),
              onMouseMove: (e: React.MouseEvent) => onMove(e.clientX, e.clientY),
              onMouseLeave: onLeave,
              onClick: (e: React.MouseEvent) => {
                e.stopPropagation();
                onTap({
                  chartMode: 'monthly',
                  groupKey: nd.groupKey as GroupKey,
                  filterSubId: nd.subId,
                  x: e.clientX,
                  y: e.clientY,
                  pinned: true,
                });
              },
            }
          : {};
        return (
          <g key={`L-${nd.key}`}>
            <path
              className={`sankey-link ${active ? 'is-hovered' : ''}`}
              d={d}
              fill={`url(#${gid})`}
              stroke={`url(#${gid})`}
              strokeWidth="0.6"
              {...handlers}
            />
            <rect
              className={`sankey-node ${active ? 'is-hovered' : ''}`}
              x={leftX}
              y={nd.y!.toFixed(1)}
              width={nodeW}
              height={nd.h!.toFixed(1)}
              rx="4.5"
              fill={nd.color}
              {...handlers}
            />
            <g pointerEvents="none">
              {(() => {
                const lines = nd.nameLines && nd.nameLines.length > 0 ? nd.nameLines : [nd.name];
                const isMulti = lines.length > 1;
                const pctY = isMulti ? nd.ly! - lineStep * 1.48 : nd.ly! - lineStep;
                const valY = isMulti ? nd.ly! + lineStep * 1.48 : nd.ly! + lineStep;
                const nameY0 = isMulti ? nd.ly! - nameLineStep * 0.48 : nd.ly!;
                return (
                  <>
                    <text
                      className="pie-ext-val"
                      fontSize={pctFont}
                      fontWeight="800"
                      style={{ fill: nd.color }}
                      textAnchor="end"
                      x={leftX - 8}
                      y={pctY.toFixed(1)}
                    >
                      {fmtPct(nd.pct)}
                    </text>
                    <text
                      className="pie-ext-name"
                      fontSize={nameFont}
                      textAnchor="end"
                      x={leftX - 8}
                      y={nameY0.toFixed(1)}
                    >
                      {lines.map((ln, lIdx) => (
                        <tspan
                          key={lIdx}
                          x={leftX - 8}
                          dy={lIdx === 0 ? 0 : nameLineStep}
                        >
                          {ln}
                        </tspan>
                      ))}
                    </text>
                    <text
                      className="pie-ext-val"
                      fontSize={valFont}
                      textAnchor="end"
                      x={leftX - 8}
                      y={valY.toFixed(1)}
                    >
                      {fmtMoney(nd.value)}
                    </text>
                  </>
                );
              })()}
            </g>
          </g>
        );
      })}

      {rightNodes.map((nd, idx) => {
        const gid = `skGradR_${summaryMonth}_${idx}_${isLarge ? 'lg' : 'sm'}`;
        const d = ribbonPath(hubX + hubW, nd.hubY0!, nd.hubY1!, rightX, nd.y!, nd.y! + nd.h!);
        const active = hoveredKey === nd.key;
        const handlers = nd.interactive && nd.groupKey
          ? {
              onMouseEnter: (e: React.MouseEvent) =>
                onHover({
                  chartMode: 'monthly',
                  groupKey: nd.groupKey as GroupKey,
                  x: e.clientX,
                  y: e.clientY,
                }),
              onMouseMove: (e: React.MouseEvent) => onMove(e.clientX, e.clientY),
              onMouseLeave: onLeave,
              onClick: (e: React.MouseEvent) => {
                e.stopPropagation();
                onTap({
                  chartMode: 'monthly',
                  groupKey: nd.groupKey as GroupKey,
                  x: e.clientX,
                  y: e.clientY,
                  pinned: true,
                });
              },
            }
          : {};
        return (
          <g key={`R-${nd.key}`}>
            <path
              className={`sankey-link ${active ? 'is-hovered' : ''}`}
              d={d}
              fill={`url(#${gid})`}
              stroke={`url(#${gid})`}
              strokeWidth="0.6"
              {...handlers}
            />
            <rect
              className={`sankey-node ${active ? 'is-hovered' : ''}`}
              x={rightX}
              y={nd.y!.toFixed(1)}
              width={nodeW}
              height={nd.h!.toFixed(1)}
              rx="4.5"
              fill={nd.color}
              {...handlers}
            />
            <g pointerEvents="none">
              {(() => {
                const lines = nd.nameLines && nd.nameLines.length > 0 ? nd.nameLines : [nd.name];
                const isMulti = lines.length > 1;
                const pctY = isMulti ? nd.ly! - lineStep * 1.48 : nd.ly! - lineStep;
                const valY = isMulti ? nd.ly! + lineStep * 1.48 : nd.ly! + lineStep;
                const nameY0 = isMulti ? nd.ly! - nameLineStep * 0.48 : nd.ly!;
                const rx = rightX + nodeW + 8;
                return (
                  <>
                    <text
                      className="pie-ext-val"
                      fontSize={pctFont}
                      fontWeight="800"
                      style={{ fill: nd.color }}
                      textAnchor="start"
                      x={rx}
                      y={pctY.toFixed(1)}
                    >
                      {fmtPct(nd.pct)}
                    </text>
                    <text
                      className="pie-ext-name"
                      fontSize={nameFont}
                      textAnchor="start"
                      x={rx}
                      y={nameY0.toFixed(1)}
                    >
                      {lines.map((ln, lIdx) => (
                        <tspan
                          key={lIdx}
                          x={rx}
                          dy={lIdx === 0 ? 0 : nameLineStep}
                        >
                          {ln}
                        </tspan>
                      ))}
                    </text>
                    <text
                      className="pie-ext-val"
                      fontSize={valFont}
                      textAnchor="start"
                      x={rx}
                      y={valY.toFixed(1)}
                    >
                      {fmtMoney(nd.value)}
                    </text>
                  </>
                );
              })()}
            </g>
          </g>
        );
      })}

      <rect
        className={`sankey-node ${hoveredKey === 'monthly:income' ? 'is-hovered' : ''}`}
        x={hubX}
        y={hubY.toFixed(1)}
        width={hubW}
        height={hubH.toFixed(1)}
        rx="4.5"
        fill={hubColor}
        onMouseEnter={
          incTotal > 0
            ? (e) => onHover({ chartMode: 'monthly', groupKey: 'income', x: e.clientX, y: e.clientY })
            : undefined
        }
        onMouseMove={incTotal > 0 ? (e) => onMove(e.clientX, e.clientY) : undefined}
        onMouseLeave={incTotal > 0 ? onLeave : undefined}
        onClick={
          incTotal > 0
            ? (e) => {
                e.stopPropagation();
                onTap({ chartMode: 'monthly', groupKey: 'income', x: e.clientX, y: e.clientY, pinned: true });
              }
            : undefined
        }
      />
    </svg>
  );
};

interface BreakdownPopoverProps {
  target: HoverTarget | null;
  analytics: YearAnalytics;
  onClose: () => void;
}

export const BreakdownPopover: React.FC<BreakdownPopoverProps> = ({ target, analytics, onClose }) => {
  if (!target) return null;

  const { groups, summaryMonth } = analytics;
  const grp = groups[target.groupKey];
  const meta = MAIN_GROUPS[target.groupKey];
  if (!grp || !meta) return null;

  const getGroupVal = (g: typeof grp) => {
    if (target.chartMode === 'total') return Math.max(0, g.accumulated);
    if (target.chartMode === 'monthly') return Math.max(0, g.monthTotal);
    return Math.max(0, g.ytd);
  };
  const getSubVal = (sub: (typeof grp.subcats)[number]) => {
    if (target.chartMode === 'total') return sub.accumulated;
    if (target.chartMode === 'monthly') return sub.monthVal;
    return sub.ytd;
  };
  const getItemVal = (it: (typeof grp.subcats)[number]['items'][number]) => {
    if (target.chartMode === 'total') return it.accumulated;
    if (target.chartMode === 'monthly') return it.monthVal;
    return it.ytd;
  };

  const periodLbl =
    target.chartMode === 'total'
      ? 'Total'
      : target.chartMode === 'monthly'
      ? MONTHS_FULL[summaryMonth]
      : 'YTD';

  const grpVal = getGroupVal(grp);
  const chartTotal =
    target.groupKey === 'income'
      ? grpVal
      : target.chartMode === 'total'
      ? getGroupVal(groups.liquid_assets) + getGroupVal(groups.non_liquid_assets)
      : getGroupVal(groups.liquid_assets) +
        getGroupVal(groups.non_liquid_assets) +
        getGroupVal(groups.liabilities);

  const shownSubcats = target.filterSubId
    ? grp.subcats.filter((s) => s.id === target.filterSubId)
    : grp.subcats;
  const focusedSub = target.filterSubId ? shownSubcats[0] : null;
  const headerVal = focusedSub ? Math.max(0, getSubVal(focusedSub)) : grpVal;
  const pctOfChart = chartTotal > 0 ? (headerVal / chartTotal) * 100 : 0;
  const headerName = focusedSub ? `${meta.name} — ${focusedSub.name}` : meta.name;
  const headerColor = focusedSub ? focusedSub.color : meta.color;

  const content = (
    <>
      <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <span
            className="w-3.5 h-3.5 rounded-[4px] shrink-0"
            style={{ backgroundColor: headerColor }}
          />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              {periodLbl} Breakdown
            </div>
            <div className="text-sm font-bold text-[var(--text)]">{headerName}</div>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <div className="text-right">
            <div className="text-base font-extrabold tabular-nums text-[var(--text)]">
              {fmtMoney(headerVal)}
            </div>
            <div className="text-[11px] text-[var(--muted)]">
              {fmtPct(pctOfChart)} of {target.groupKey === 'income' ? `${periodLbl} Income` : periodLbl}
            </div>
          </div>
          {target.pinned && (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 -mr-1 -mt-1 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--s2)]"
              aria-label="Close breakdown"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col mt-1 max-h-[55vh] overflow-y-auto pr-0.5">
        {shownSubcats.map((sub) => {
          const sVal = getSubVal(sub);
          const subPct = grpVal > 0 ? (Math.max(0, sVal) / grpVal) * 100 : 0;
          return (
            <div key={sub.id} className="py-2 border-b border-dashed border-[var(--border)] last:border-b-0">
              <div className="flex justify-between items-baseline text-xs gap-2 mb-1">
                <span className="font-semibold text-[var(--text)] inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                    style={{ backgroundColor: sub.color }}
                  />
                  {sub.name}
                </span>
                <div className="flex items-baseline gap-1.5 shrink-0 tabular-nums">
                  <span
                    className="font-bold"
                    style={sVal < 0 ? { color: 'var(--neg)' } : undefined}
                  >
                    {fmtMoney(sVal)}
                  </span>
                  <span className="text-[10.5px] text-[var(--muted)]">({fmtPct(subPct)})</span>
                </div>
              </div>
              <div className="h-[5px] bg-[var(--s3)] rounded-full overflow-hidden mb-1.5">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${Math.min(100, subPct).toFixed(1)}%`, backgroundColor: sub.color }}
                />
              </div>
              <div className="flex flex-col gap-0.5">
                {sub.items.map((it) => {
                  const iVal = getItemVal(it);
                  return (
                    <div
                      key={it.id}
                      className="flex justify-between text-[11.5px] pl-4 tabular-nums"
                      style={{ color: iVal !== 0 ? 'var(--text)' : 'var(--muted)' }}
                    >
                      <span>↳ {it.name}</span>
                      <span
                        style={{
                          fontWeight: iVal !== 0 ? 600 : 400,
                          color: iVal < 0 ? 'var(--neg)' : undefined,
                        }}
                      >
                        {fmtMoney(iVal)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );

  // If pinned (via touch tap on iOS/mobile or click), show as bottom sheet on mobile / centered popover on desktop
  if (target.pinned) {
    return (
      <div
        className="fixed inset-0 z-[250] flex items-end md:items-center justify-center bg-[var(--overlay-bg)] backdrop-blur-xs p-0 md:p-4"
        onClick={onClose}
      >
        <div
          className="w-full md:max-w-[380px] bg-[var(--pop-bg)] border-t md:border border-[var(--bh)] rounded-t-3xl md:rounded-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] md:pb-4 shadow-2xl animate-sheet-up"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-10 h-1 bg-[var(--border)] rounded-full mx-auto mb-3 md:hidden" />
          {content}
        </div>
      </div>
    );
  }

  // Desktop cursor-following floating tooltip
  const popWidth = 364;
  const pad = 16;
  const winW = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const winH = typeof window !== 'undefined' ? window.innerHeight : 800;
  let left = target.x + 16;
  let top = target.y + 16;
  if (left + popWidth + pad > winW) left = Math.max(pad, target.x - popWidth - 16);
  if (top + 320 + pad > winH) top = Math.max(pad, winH - 340 - pad);

  return (
    <div
      className="fixed z-[250] w-[364px] max-w-[calc(100vw-24px)] bg-[var(--pop-bg)] backdrop-blur-xl border border-[var(--bh)] rounded-2xl p-4 shadow-2xl pointer-events-none"
      style={{ left: `${left}px`, top: `${top}px` }}
    >
      {content}
    </div>
  );
};
