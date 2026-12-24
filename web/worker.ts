import { GET, POST, OPTIONS } from './app/api/[...path]/route';
import { POST as notifications } from './app/api/jobs/notifications/route';
import { withWorkerDatabase } from './src/context';

const jobs = '/api/jobs/notifications';

const worker = {
  async fetch(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/health' && request.method === 'GET')
      return Response.json({ status: 'ok', service: 'civictrace-api' });
    if (!pathname.startsWith('/api/'))
      return new Response(null, { status: 404 });
    if (request.method === 'OPTIONS') return OPTIONS();
    if (
      !['GET', 'POST'].includes(request.method) ||
      (pathname === jobs && request.method !== 'POST')
    )
      return new Response(null, { status: 405 });
    let path: string[];
    try {
      path = pathname.slice(5).split('/').map(decodeURIComponent);
    } catch {
      return Response.json({ message: 'Invalid path' }, { status: 400 });
    }
    try {
      return await withWorkerDatabase(() => {
        if (pathname === jobs) return notifications(request);
        const handle = request.method === 'GET' ? GET : POST;
        return handle(request, { params: Promise.resolve({ path }) });
      });
    } catch {
      return Response.json(
        { message: 'Backend unavailable.' },
        { status: 503 },
      );
    }
  },

  async scheduled() {
    const secret = process.env.CRON_SECRET;
    if (!secret) throw new Error('Missing CRON_SECRET');
    const result = await withWorkerDatabase(() =>
      notifications(
        new Request('https://internal' + jobs, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + secret },
        }),
      ),
    );
    if (!result.ok) throw new Error('Notification job failed');
  },
};

export default worker;
