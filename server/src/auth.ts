import crypto from 'crypto';

const BOT_TOKEN = process.env.BOT_TOKEN!;

export function verifyInitData(initData: string): { id: number; username?: string } | null {
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calcHash = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');

  if (calcHash !== hash) return null;

  const user = JSON.parse(params.get('user') || '{}');
  return { id: user.id, username: user.username };
}
