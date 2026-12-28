import type { GroupKey, L10n } from './types';

/** Shelf order on the first wall: one item of every section stands here and opens its own wall. */
export const ALL_SECTIONS: readonly GroupKey[] = ['poyabzal', 'futbolka', 'polo', 'koylak', 'kurtka', 'svitshot', 'jinsi', 'shim', 'sumka', 'aksessuar'];
/** The ones that are switched on, in the order of the panel (lib/site.ts). */
export const SECTIONS: GroupKey[] = [...ALL_SECTIONS];

export const GROUPS: Record<GroupKey, L10n> = {
  poyabzal: { uz: 'Poyabzal', ru: 'Обувь' },
  futbolka: { uz: 'Futbolkalar', ru: 'Футболки' },
  polo: { uz: 'Polo', ru: 'Поло' },
  koylak: { uz: 'Ko‘ylaklar', ru: 'Рубашки' },
  kurtka: { uz: 'Kurtkalar', ru: 'Куртки' },
  svitshot: { uz: 'Xudi va svitshot', ru: 'Худи и свитшоты' },
  jinsi: { uz: 'Jinsilar', ru: 'Джинсы' },
  shim: { uz: 'Shimlar', ru: 'Брюки' },
  sumka: { uz: 'Sumkalar', ru: 'Сумки' },
  aksessuar: { uz: 'Aksessuarlar', ru: 'Аксессуары' },
};

export const isSection = (key: string): key is GroupKey => (SECTIONS as string[]).includes(key);
