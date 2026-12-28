'use client';

import { Shelf } from '@/components/Shelf';
import { useShop } from '@/components/Shop';
import { StageLink } from '@/components/stage/StageLink';

export default function NotFound() {
  const { t } = useShop();
  return (
    <div className="page lost show">
      <div className="blank blank--left">
        <h1 className="h2">{t.errors.title} {t.errors.accent}</h1>
        <p>{t.errors.text}</p>
        <StageLink className="btn" to="/katalog">{t.cart.go}</StageLink>
      </div>
      <div className="lost__shelf" aria-hidden="true"><Shelf /></div>
    </div>
  );
}
