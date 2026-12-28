/**
 * Lists live store products that are not on the site yet and have no known brand in their name.
 * Look at the photos: approve an item in content/catalog-policy.json only if the garment,
 * its labels and everything around it are free of third-party logos.
 */
import fs from 'node:fs';
import { brandIn, fetchStoreCatalog } from '../lib/policy.mjs';

const origin = process.env.STORE_ORIGIN ?? 'https://zandn.uz';
const policy = JSON.parse(fs.readFileSync(new URL('../content/catalog-policy.json', import.meta.url), 'utf8'));
const products = await fetchStoreCatalog(origin);

const rows = { approved: [], rejected: [], brand: [], review: [] };
for (const p of products) {
  const brand = brandIn([p.name, p.nameRu ?? '', p.nameEn ?? ''], policy.brands);
  if (brand) rows.brand.push(p);
  else if (policy.approved[p.id]) rows.approved.push(p);
  else if (policy.rejected[p.id]) rows.rejected.push(p);
  else rows.review.push(p);
}

console.log(`Jami ${products.length}: saytda ${rows.approved.length}, brend nomi bor ${rows.brand.length}, rad etilgan ${rows.rejected.length}, tekshirish kerak ${rows.review.length}`);
for (const p of rows.approved) {
  const live = new Set(p.images.map((i) => i.split('/').pop()));
  const lost = policy.approved[p.id].images.filter((i) => !live.has(i.upload));
  if (lost.length) console.log(`! ${p.id} ${p.name}: ${lost.length} ta tekshirilgan surat do'kondan olib tashlangan`);
}
for (const p of rows.review) {
  console.log(`\n${p.id}  ${p.name}`);
  for (const i of p.images) console.log(`  ${origin}${i}`);
}
