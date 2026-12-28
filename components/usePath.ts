'use client';

import { usePathname } from 'next/navigation';

/** Path without the language prefix; the same on the server (/uz/…) and in the browser. */
export const bare = (path: string) => path.replace(/^\/(uz|ru)(?=\/|$)/, '') || '/';
export const usePath = () => bare(usePathname());
