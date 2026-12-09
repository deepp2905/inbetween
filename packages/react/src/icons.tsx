import type { CSSProperties } from 'react';

/*
 * The few icons the viewer needs, inlined from Tabler Icons (MIT, https://tabler.io/icons)
 * so the package has no runtime dependencies beyond its peers.
 */
interface IconProps { size?: number; fill?: string; className?: string; style?: CSSProperties; 'aria-hidden'?: boolean | 'true' | 'false' }

function icon(paths: string[]) {
  return function Icon({ size = 24, fill = 'none', className, style, 'aria-hidden': hidden = true }: IconProps) {
    return <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} style={style} aria-hidden={hidden}>
      {paths.map(d => <path key={d} d={d} />)}
    </svg>;
  };
}

export const IconPlayerPause = icon(['M6 6a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -12', 'M14 6a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v12a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -12']);
export const IconPlayerPlay = icon(['M7 4v16l13 -8l-13 -8']);
export const IconCheck = icon(['M5 12l5 5l10 -10']);
export const IconChevronDown = icon(['M6 9l6 6l6 -6']);
export const IconCopy = icon(['M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666', 'M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1']);
export const IconRotate2 = icon(['M15 4.55a8 8 0 0 0 -6 14.9m0 -4.45v5h-5', 'M18.37 7.16l0 .01', 'M13 19.94l0 .01', 'M16.84 18.37l0 .01', 'M19.37 15.1l0 .01', 'M19.94 11l0 .01']);
export const IconTrash = icon(['M4 7l16 0', 'M10 11l0 6', 'M14 11l0 6', 'M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12', 'M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3']);
export const IconX = icon(['M18 6l-12 12', 'M6 6l12 12']);
export const IconAdjustmentsHorizontal = icon(['M12 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M4 6l8 0', 'M16 6l4 0', 'M6 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M4 12l2 0', 'M10 12l10 0', 'M15 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M4 18l11 0', 'M19 18l1 0']);
