import { failed, foreign, isRight, signIn, signOut, tooMany } from '@/lib/session';

const answer = (body: object, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  const wrong = foreign(request);
  if (wrong) return wrong;
  const { who, stop } = tooMany(request);
  if (stop) return stop;
  const { password } = (await request.json().catch(() => ({}))) as { password?: unknown };
  if (typeof password !== 'string' || password.length > 200 || !isRight(password)) {
    failed(who);
    await new Promise((done) => setTimeout(done, 700));
    return answer({ error: 'Parol noto‘g‘ri.' }, 401);
  }
  await signIn();
  return answer({ ok: true });
}

export async function DELETE(request: Request) {
  const wrong = foreign(request);
  if (wrong) return wrong;
  await signOut();
  return answer({ ok: true });
}
