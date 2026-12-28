'use client';

import Link from 'next/link';
import { createContext, useContext } from 'react';
import { href } from '@/lib/config';
import { useShop } from '../Shop';

/** Sends the camera to a wall or an item. */
export const VisitContext = createContext<(path: string, replace?: boolean) => void>(() => {});

type Props = Omit<React.ComponentProps<typeof Link>, 'href' | 'scroll' | 'onNavigate'> & { to: string };

/** Link to a wall or an item: an ordinary link for the browser, a move of the camera for a click. */
export function StageLink({ to, replace, ...props }: Props) {
  const { lang } = useShop();
  const visit = useContext(VisitContext);
  return <Link {...props} href={href(lang, to)} scroll={false} onNavigate={(e) => { e.preventDefault(); visit(to, replace); }} />;
}
