const PATHS = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16.2 16.2 21 21',
  heart: 'M12 20.2 4.3 12.6a4.9 4.9 0 0 1 0-7 4.9 4.9 0 0 1 7 0l.7.8.7-.8a4.9 4.9 0 0 1 7 0 4.9 4.9 0 0 1 0 7L12 20.2Z',
  bag: 'M5 8h14l1 13H4L5 8ZM8.5 10V7a3.5 3.5 0 0 1 7 0v3',
  menu: 'M3 8h18M3 16h18',
  close: 'M5 5l14 14M19 5 5 19',
  right: 'M4 12h16M14 6l6 6-6 6',
  left: 'M20 12H4M10 6l-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  phone: 'M6 3h3l2 5-2.4 1.8a13 13 0 0 0 5.6 5.6L16 13l5 2v3a3 3 0 0 1-3.2 3A15.6 15.6 0 0 1 3 6.200A3 3 0 0 1 6 3Z',
  telegram: 'M21 4 3 11l6 2.200L18 7l-7 7.500V20l3.200-3.600L18 19l3-15Z',
  turn: 'M12 7c5 0 9 2 9 4.500S17 16 12 16s-9-2-9-4.500c0-1.700 1.900-3.200 4.700-3.900M9.500 13.200 12.300 16l-2.800 2.800',
  check: 'M4 12.500 9.500 18 20 6.500',
  loupe: 'M10 3.500a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM15 15l6 6M7.500 10h5M10 7.500v5',
  share: 'M12 15V3.500M7.500 7.500 12 3.500l4.500 4.500M5 12v8h14v-8',
  shuffle: 'M3 7h4l9 10h5M3 17h4l2.500-2.800M13 9.500 16 7h5M18 4l3 3-3 3M18 14l3 3-3 3',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15L6 16ZM10 20.500h4',
  tilt: 'M8.500 4.500h7v15h-7zM4 8c-1 2.600-1 5.400 0 8M20 8c1 2.600 1 5.400 0 8',
  save: 'M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14',
  up: 'M12 20V4M6 10l6-6 6 6',
  down: 'M12 4v16M6 14l6 6 6-6',
  back: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3',
  bin: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  pen: 'M4 20l1-4L16 5l3 3L8 19l-4 1ZM14 7l3 3',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600Z',
  eyeoff: 'M4 4l16 16M9.500 6A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.600M6.500 7.500A17 17 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-1M10 10a2.800 2.800 0 0 0 4 4',
  sliders: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 5.500v5M9 13.500v5',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, fill }: { name: IconName; size?: number; fill?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
