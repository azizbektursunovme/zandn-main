import { Login } from '@/components/admin/Login';
import { Panel } from '@/components/admin/Panel';
import { docsOf } from '@/content/docs';
import { forPanel } from '@/lib/catalog';
import { hasPassword, isSignedIn } from '@/lib/session';
import { applySite, NO_SETTINGS } from '@/lib/site';
import { canWrite, readFile } from '@/lib/storage';
import { EMPTY, parse } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  if (!(await isSignedIn())) return <Login ready={hasPassword} />;
  // Straight from the storage, not from the cache of the shop: the panel builds on what is there now.
  const [found, base] = await Promise.all([readFile(), forPanel()]);
  const store = found ? parse(found.text) : EMPTY;
  // The pages as they were written, with the terms of the code in them.
  applySite(NO_SETTINGS);
  const docs = { uz: docsOf('uz'), ru: docsOf('ru') };
  applySite(store.site);
  return <Panel store={store} base={{ ...base, docs }} canSave={canWrite} />;
}
