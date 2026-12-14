// Deterministic geometric SVG renderer for TIU Figural questions (Serial, Analogy, Matrix 3x3)

const INK = '#14284B';
const TINT = '#CBD5E1';

function resolvePos(pos) {
  switch (pos) {
    case 'tl': return [20, 20];
    case 'tr': return [80, 20];
    case 'br': return [80, 80];
    case 'bl': return [20, 80];
    case 'top': return [50, 20];
    case 'right': return [80, 50];
    case 'bottom': return [50, 80];
    case 'left': return [20, 50];
    default: return [50, 50];
  }
}

function getFill(fill) {
  if (fill === 'solid') return INK;
  if (fill === 'tinted') return TINT;
  return 'none';
}

function polygonPoints(sides, cx, cy, r) {
  const pts = [];
  const startAngle = -Math.PI / 2;
  for (let i = 0; i < sides; i++) {
    const a = startAngle + (i * 2 * Math.PI) / sides;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function renderItem(item) {
  const [cx, cy] = resolvePos(item.pos);
  const rot = item.rotate || 0;
  const fill = getFill(item.fill);
  const isSm = item.size === 'sm';
  const r = isSm ? 14 : 30;
  const sw = 2.6;

  switch (item.shape) {
    case 'circle':
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" />`;
    case 'square': {
      const s = isSm ? 24 : 56;
      const x = cx - s / 2;
      const y = cy - s / 2;
      return `<rect x="${x}" y="${y}" width="${s}" height="${s}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" transform="rotate(${rot} ${cx} ${cy})" />`;
    }
    case 'diamond': {
      const d = isSm ? 15 : 32;
      return `<polygon points="${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" transform="rotate(${rot} ${cx} ${cy})" />`;
    }
    case 'triangle':
      return `<polygon points="${polygonPoints(3, cx, cy, r + 3)}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" transform="rotate(${rot} ${cx} ${cy})" />`;
    case 'pentagon':
      return `<polygon points="${polygonPoints(5, cx, cy, r)}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" transform="rotate(${rot} ${cx} ${cy})" />`;
    case 'hexagon':
      return `<polygon points="${polygonPoints(6, cx, cy, r)}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" transform="rotate(${rot} ${cx} ${cy})" />`;
    case 'heptagon':
      return `<polygon points="${polygonPoints(7, cx, cy, r)}" fill="${fill}" stroke="${INK}" stroke-width="${sw}" transform="rotate(${rot} ${cx} ${cy})" />`;
    case 'dot':
      return `<circle cx="${cx}" cy="${cy}" r="6.5" fill="${INK}" />`;
    case 'arrow':
      return `<g transform="rotate(${rot} ${cx} ${cy})">
        <line x1="${cx}" y1="${cy + 24}" x2="${cx}" y2="${cy - 18}" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" />
        <polygon points="${cx},${cy - 26} ${cx - 10},${cy - 11} ${cx + 10},${cy - 11}" fill="${INK}" />
      </g>`;
    case 'line': {
      if (item.dir === 'h') return `<line x1="16" y1="50" x2="84" y2="50" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" />`;
      if (item.dir === 'v') return `<line x1="50" y1="16" x2="50" y2="84" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" />`;
      if (item.dir === 'd1') return `<line x1="20" y1="20" x2="80" y2="80" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" />`;
      return `<line x1="80" y1="20" x2="20" y2="80" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" />`;
    }
    case 'bars': {
      const count = item.count || 1;
      const lines = [];
      const startX = 50 - ((count - 1) * 8) / 2;
      for (let i = 0; i < count; i++) {
        const x = startX + i * 8;
        lines.push(`<line x1="${x}" y1="74" x2="${x}" y2="90" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" />`);
      }
      return lines.join('');
    }
    default:
      return '';
  }
}

export function renderFiguralTile(tileSpec, size = 76) {
  if (!tileSpec) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" class="figural-tile figural-question-mark" aria-label="Kotak kosong">
      <rect x="3" y="3" width="94" height="94" rx="8" fill="#F8FAFC" stroke="#94A3B8" stroke-width="2" stroke-dasharray="6 4" />
      <text x="50" y="61" text-anchor="middle" font-family="sans-serif" font-size="34" font-weight="700" fill="#14284B">?</text>
    </svg>`;
  }
  const inner = (tileSpec.items || []).map(renderItem).join('');
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" class="figural-tile" aria-hidden="true">
    <rect x="3" y="3" width="94" height="94" rx="8" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2" />
    ${inner}
  </svg>`;
}

export function renderFiguralPrompt(figureSpec) {
  if (!figureSpec) return '';
  if (figureSpec.kind === 'serial') {
    const frames = figureSpec.frames.map((f) => renderFiguralTile(f, 82)).join('<span class="figural-sep">&#8594;</span>');
    return `<div class="figural-strip">${frames}<span class="figural-sep">&#8594;</span>${renderFiguralTile(null, 82)}</div>`;
  }
  if (figureSpec.kind === 'analogy') {
    return `<div class="figural-strip">
      ${renderFiguralTile(figureSpec.a, 82)}
      <span class="figural-sep">&#8594;</span>
      ${renderFiguralTile(figureSpec.b, 82)}
      <span class="figural-sep figural-colon">::</span>
      ${renderFiguralTile(figureSpec.c, 82)}
      <span class="figural-sep">&#8594;</span>
      ${renderFiguralTile(null, 82)}
    </div>`;
  }
  if (figureSpec.kind === 'matrix3x3') {
    const cells = figureSpec.cells.map((c) => renderFiguralTile(c, 80)).join('');
    return `<div class="figural-matrix">${cells}</div>`;
  }
  return '';
}
