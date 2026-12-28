/** Rules shared by the site and by `npm run catalog:review`. */
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-zа-я0-9]+/g, ' ').trim();

/** @returns {string | null} the third-party brand found in any of the product's names */
export function brandIn(names, brands) {
  const hay = ` ${names.map(norm).join(' | ')} `;
  return brands.find((b) => hay.includes(` ${norm(b)} `) || hay.replace(/ /g, '').includes(norm(b).replace(/ /g, '')) && norm(b).length > 5) ?? null;
}

export const uploadName = (path) => path.split('/').pop();

/** Every catalogue page of the running store, as JSON. */
export async function fetchStoreCatalog(origin, init = {}) {
  const page = async (n) => {
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await fetch(`${origin}/api/obraz?page=${n}`, { ...init, signal: AbortSignal.timeout(12_000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
      } catch (error) {
        if (attempt >= 1) throw new Error(`Store catalogue page ${n} failed: ${error instanceof Error ? error.message : error}`);
      }
    }
  };
  const first = await page(1);
  const size = first.products.length || 1;
  const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(first.total / size) - 1) }, (_, i) => page(i + 2)));
  return [first, ...rest].flatMap((p) => p.products).filter((p) => !p.isDemo);
}
