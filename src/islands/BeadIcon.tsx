// Tiny flat drawing of a bead in its real colour, for the bead strip and the 2D ring.
import { getBead, getColor, letterInks, type ShapeId } from '../data/beads';

interface Props {
  shape: ShapeId;
  color: string;
  char?: string;
  ink?: string;
  size?: number;
}

const heart = 'M12 21 C5 15 2 11.5 2 8 A4.8 4.8 0 0 1 12 5.5 A4.8 4.8 0 0 1 22 8 C22 11.5 19 15 12 21Z';
const star = 'M12 2.5l2.8 6 6.6.7-5 4.4 1.5 6.5L12 16.8 6.1 20.1l1.5-6.5-5-4.4 6.6-.7z';
const leaf = 'M2 12 C6 3 18 3 22 12 C18 21 6 21 2 12Z';
const bow = 'M12 11 C8 5 2 5 2.5 10 C3 15 8 14 12 12 M12 11 C16 5 22 5 21.5 10 C21 15 16 14 12 12 M11 12 L8 20 M13 12 L16 20';

export function BeadIcon({ shape, color, char, ink, size = 28 }: Props) {
  const c = getColor(shape, color);
  const def = getBead(shape);
  const glass = c.material === 'glass';
  const fill = glass ? `${c.base}${c.tint ? 'cc' : '66'}` : c.base;
  const stroke = '#2B1B22';
  const sw = 1.4;
  const flower = (r: number) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      return <circle cx={12 + Math.cos(a) * r} cy={12 + Math.sin(a) * r} r={r * 0.85} fill={fill} stroke={stroke} stroke-width={sw} />;
    });

  let body;
  switch (shape) {
    case 'barrel':
      body = <rect x="5" y="4" width="14" height="16" rx="4" fill={fill} stroke={stroke} stroke-width={sw} />;
      break;
    case 'barrel-long':
      body = <rect x="6.5" y="1.5" width="11" height="21" rx="4" fill={fill} stroke={stroke} stroke-width={sw} />;
      break;
    case 'round':
      body = <circle cx="12" cy="12" r="7.5" fill={fill} stroke={stroke} stroke-width={sw} />;
      break;
    case 'crystal':
      body = <path d="M8 4h8l4 8-4 8H8l-4-8z" fill={fill} stroke={stroke} stroke-width={sw} />;
      break;
    case 'crystal-round':
      body = <circle cx="12" cy="12" r="6.8" fill={fill} stroke={stroke} stroke-width={sw} />;
      break;
    case 'flower':
    case 'flower-small':
      body = (
        <g>
          {flower(shape === 'flower' ? 5.2 : 4.2)}
          <circle cx="12" cy="12" r="2.6" fill={c.accent ?? '#F6C744'} stroke={stroke} stroke-width={sw} />
        </g>
      );
      break;
    case 'heart':
    case 'heart-big':
      body = <path d={heart} fill={fill} stroke={stroke} stroke-width={sw} transform={shape === 'heart' ? 'translate(2.4 2.4) scale(.8)' : undefined} />;
      break;
    case 'star':
      body = <path d={star} fill={fill} stroke={stroke} stroke-width={sw} stroke-linejoin="round" />;
      break;
    case 'leaf':
      body = <path d={leaf} fill={fill} stroke={stroke} stroke-width={sw} />;
      break;
    case 'bow':
      body = <path d={bow} fill={fill} stroke={stroke} stroke-width={sw} stroke-linecap="round" />;
      break;
    case 'letter': {
      const inkColor = letterInks.find((i) => i.id === ink)?.base ?? c.accent ?? '#2B1B22';
      body = (
        <g>
          <rect x="4" y="4" width="16" height="16" rx="3" fill={fill} stroke={stroke} stroke-width={sw} />
          {char && (
            <text x="12" y="16.5" text-anchor="middle" font-size="11" font-weight="800" font-family="Arial, sans-serif" fill={inkColor}>
              {char}
            </text>
          )}
        </g>
      );
      break;
    }
    case 'spacer':
      body = <rect x="9" y="5" width="6" height="14" rx="2" fill={fill} stroke={stroke} stroke-width={sw} />;
      break;
  }
  // wider beads take more room in the strip, like on the cord
  const w = Math.max(0.55, Math.min(1.6, def.length / 6)) * size;
  return (
    <svg width={w} height={size} viewBox="0 0 24 24" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      {body}
    </svg>
  );
}
