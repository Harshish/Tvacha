import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { usePalette } from '@/theme';

// Outline icons on a 24-unit grid, 1.75 stroke, round caps.
// Routines use a diya, recipes a mortar and pestle, shopping a cloth bag.
const paths = {
  today: (
    <>
      <Circle cx={12} cy={12} r={4} />
      <Path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
    </>
  ),
  routines: (
    <>
      <Path d="M12 3.5c1.9 2.3 2.7 3.9 2.7 5.3A2.7 2.7 0 0 1 12 11.5a2.7 2.7 0 0 1-2.7-2.7c0-1.4.8-3 2.7-5.3z" />
      <Path d="M3 13.5h18c0 3.1-4 5.5-9 5.5s-9-2.4-9-5.5z" />
      <Path d="M9 19l-.8 2h7.6L15 19" />
    </>
  ),
  recipes: (
    <>
      <Path d="M3.5 11h17c0 4.4-3.8 8-8.5 8s-8.5-3.6-8.5-8z" />
      <Path d="M9 19.2V21h6v-1.8" />
      <Path d="m12 11 5.8-7.4a1.5 1.5 0 0 1 2.3 1.9L15.7 11" />
    </>
  ),
  shopping: (
    <>
      <Path d="M5 9h14l-1.1 10.6a1.6 1.6 0 0 1-1.6 1.4H7.7a1.6 1.6 0 0 1-1.6-1.4z" />
      <Path d="M9 11V7a3 3 0 0 1 6 0v4" />
    </>
  ),
  history: (
    <>
      <Path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <Path d="M3.5 4v4h4" />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  plus: <Path d="M12 5v14M5 12h14" />,
  minus: <Path d="M5 12h14" />,
  grip: <Path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth={3.2} />,
  check: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  arrow: <Path d="M5 12h14M13 6l6 6-6 6" />,
  chevron: <Path d="M9 6l6 6-6 6" />,
  back: <Path d="M15 6l-6 6 6 6" />,
  clock: (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 7.5V12l3 2" />
    </>
  ),
  bell: (
    <>
      <Path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <Path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  drop: (
    <>
      <Path d="M12 3.5c3.6 4.3 5.6 7.6 5.6 10.3a5.6 5.6 0 0 1-11.2 0c0-2.7 2-6 5.6-10.3z" />
      <Path d="M9.4 14.6a2.8 2.8 0 0 0 2.4 2.5" />
    </>
  ),
  leaf: (
    <>
      <Path d="M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14z" />
      <Path d="M5 19l8-8" />
    </>
  ),
  sun: (
    <>
      <Circle cx={12} cy={12} r={3.5} />
      <Path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6L7 7m10 10l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
    </>
  ),
  moon: <Path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" />,
  system: (
    <>
      <Circle cx={12} cy={12} r={8} />
      <Path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </>
  ),
  edit: (
    <>
      <Path d="M4 20h4L19 9l-4-4L4 16z" />
      <Path d="M13 7l4 4" />
    </>
  ),
  trash: (
    <>
      <Path d="M4 7h16M9 7V4.5h6V7" />
      <Path d="M6 7l1 13h10l1-13" />
    </>
  ),
  up: <Path d="M12 19V5M6 11l6-6 6 6" />,
  down: <Path d="M12 5v14M6 13l6 6 6-6" />,
  calendar: (
    <>
      <Rect x={4} y={5.5} width={16} height={14.5} rx={2.5} />
      <Path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  skip: <Path d="M6 6.5l7 5.5-7 5.5zM16.5 6.5v11" />,
  play: <Path d="M8 5.5v13l10-6.5z" />,
  pause: <Path d="M8.5 5.5v13M15.5 5.5v13" />,
  alert: (
    <>
      <Circle cx={12} cy={12} r={8.5} />
      <Path d="M12 8v4.5M12 16h.01" />
    </>
  ),
  book: (
    <>
      <Path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <Path d="M4 20.5V5.5M20 18v3H6.5" />
    </>
  ),
  sparkle: (
    <Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z" />
  ),
  lotus: (
    <>
      <Path d="M12 19c-2.6-2-3.6-5-2.8-8.6C11.4 12 12 15 12 19zm0 0c2.6-2 3.6-5 2.8-8.6C12.6 12 12 15 12 19z" />
      <Path d="M12 19c-2.2-3.4-2.2-7.6 0-11.5 2.2 3.9 2.2 8.1 0 11.5z" />
      <Path d="M12 19c-3.8 0-6.8-1.6-8.8-4.2 3-.6 6 .8 8.8 4.2zm0 0c3.8 0 6.8-1.6 8.8-4.2-3-.6-6 .8-8.8 4.2z" />
    </>
  ),
  basket: (
    <>
      <Path d="M4 10h16l-1.6 9a1.5 1.5 0 0 1-1.5 1.2H7.1A1.5 1.5 0 0 1 5.6 19z" />
      <Path d="M8 10l3-6M16 10l-3-6M9 14v3M12 14v3M15 14v3" />
    </>
  ),
};

export type IconName = keyof typeof paths;

// Solid accent shapes laid under the outline when an icon is selected: the sun's disc, the diya's flame, the paste
// in the mortar. Gold on teal, like the crest on Mor.
const duoShapes: Partial<Record<IconName, ReactNode>> = {
  today: <Circle cx={12} cy={12} r={4} />,
  routines: (
    <Path d="M12 3.5c1.9 2.3 2.7 3.9 2.7 5.3A2.7 2.7 0 0 1 12 11.5a2.7 2.7 0 0 1-2.7-2.7c0-1.4.8-3 2.7-5.3z" />
  ),
  recipes: <Path d="M3.5 11h17c0 4.4-3.8 8-8.5 8s-8.5-3.6-8.5-8z" />,
};

export function Icon({
  name,
  size = 20,
  color,
  strokeWidth = 1.75,
  duo,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
  // Fill colour for the icon's accent shape, where it has one (the navigation icons).
  duo?: string;
}) {
  const t = usePalette();
  const ink = color ?? t.ink;
  return (
    <Svg
      aria-hidden
      accessible={false}
      pointerEvents="none"
      style={{ flexShrink: 0 }}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={ink}
      color={ink}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {duo && duoShapes[name] && (
        <G fill={duo} stroke="none">
          {duoShapes[name]}
        </G>
      )}
      {paths[name]}
    </Svg>
  );
}
