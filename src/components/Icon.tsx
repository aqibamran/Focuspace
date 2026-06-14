// src/components/Icon.tsx — the Cadence line-icon set (1.8px stroke).
import React from 'react';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';

export type IconName =
  | 'play' | 'pause' | 'skip' | 'x' | 'plus' | 'minus' | 'chevL' | 'chevR'
  | 'up' | 'down' | 'trash' | 'flame' | 'bolt' | 'chart' | 'home' | 'check'
  | 'clock' | 'sun' | 'moon' | 'lock' | 'grid' | 'target' | 'shuffle'
  | 'bell' | 'calendar' | 'copy';

interface IconProps {
  name: IconName;
  size?: number;
  color: string;
}

export function Icon({ name, size = 20, color }: IconProps) {
  const p = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' as const };
  const body = (() => {
    switch (name) {
      case 'play': return <Path {...p} fill={color} d="M8 5.5v13l11-6.5L8 5.5z" />;
      case 'pause': return <G {...p}><Path d="M9 5.5v13" /><Path d="M15 5.5v13" /></G>;
      case 'skip': return <G {...p}><Path d="M6 6l8 6-8 6V6z" fill={color} /><Path d="M18 6v12" /></G>;
      case 'x': return <G {...p}><Path d="M6 6l12 12" /><Path d="M18 6L6 18" /></G>;
      case 'plus': return <G {...p}><Path d="M12 5v14" /><Path d="M5 12h14" /></G>;
      case 'minus': return <Path {...p} d="M5 12h14" />;
      case 'chevL': return <Path {...p} d="M14.5 5L7.5 12l7 7" />;
      case 'chevR': return <Path {...p} d="M9.5 5l7 7-7 7" />;
      case 'up': return <Path {...p} d="M6 14l6-6 6 6" />;
      case 'down': return <Path {...p} d="M6 10l6 6 6-6" />;
      case 'trash': return <G {...p}><Path d="M5 7h14" /><Path d="M9 7V5h6v2" /><Path d="M7 7l1 13h8l1-13" /></G>;
      case 'flame': return <Path {...p} d="M12 3c1 3-4 5-4 10a4 4 0 008 0c0-2-1-3-1-3s2.5 1 2.5 3.5A6.5 6.5 0 015.5 13C5.5 8 10 6.5 12 3z" />;
      case 'bolt': return <Path {...p} d="M13 3L5 14h5l-1 7 8-11h-5l1-7z" />;
      case 'chart': return <G {...p}><Path d="M5 20V10" /><Path d="M12 20V4" /><Path d="M19 20v-7" /></G>;
      case 'home': return <G {...p}><Path d="M4 11l8-7 8 7" /><Path d="M6 9.5V20h12V9.5" /></G>;
      case 'check': return <Path {...p} d="M5 12.5l5 5L19 7" />;
      case 'clock': return <G {...p}><Circle cx={12} cy={12} r={8.5} /><Path d="M12 7.5V12l3 2.5" /></G>;
      case 'sun': return <G {...p}><Circle cx={12} cy={12} r={4.5} /><Path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4" /></G>;
      case 'moon': return <Path {...p} d="M20 14A8.5 8.5 0 1110 4a7 7 0 0010 10z" />;
      case 'lock': return <G {...p}><Rect x={6} y={11} width={12} height={9} rx={2} /><Path d="M9 11V8a3 3 0 016 0v3" /></G>;
      case 'grid': return <G {...p}><Rect x={5} y={5} width={6} height={6} rx={1.5} /><Rect x={13} y={5} width={6} height={6} rx={1.5} /><Rect x={5} y={13} width={6} height={6} rx={1.5} /><Rect x={13} y={13} width={6} height={6} rx={1.5} /></G>;
      case 'target': return <G {...p}><Circle cx={12} cy={12} r={8.5} /><Circle cx={12} cy={12} r={3} fill={color} stroke="none" /></G>;
      case 'shuffle': return <G {...p}><Path d="M3.5 6.5H7l9 11h4" /><Path d="M3.5 17.5H7l2.8-3.4" /><Path d="M13.4 9.9L16 6.5h4" /><Path d="M17.6 4l2.7 2.5-2.7 2.5" /><Path d="M17.6 15l2.7 2.5-2.7 2.5" /></G>;
      case 'bell': return <G {...p}><Path d="M6.5 16v-5.5a5.5 5.5 0 0111 0V16l1.6 2.5H4.9L6.5 16z" /><Path d="M10.3 21h3.4" /></G>;
      case 'calendar': return <G {...p}><Rect x={4} y={5.5} width={16} height={15} rx={2.5} /><Path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" /></G>;
      case 'copy': return <G {...p}><Rect x={8.5} y={8.5} width={11} height={11} rx={2} /><Path d="M5 14.5V5h9.5" /></G>;
      default: return null;
    }
  })();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {body}
    </Svg>
  );
}
