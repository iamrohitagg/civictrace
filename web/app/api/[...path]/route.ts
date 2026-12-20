import { ZodError } from 'zod';
import { HttpError } from '../../../src/context';
import { route } from '../../../src/routes';
export const runtime = 'nodejs';
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Cache-Control': 'no-store',
};
export function OPTIONS() {
  return new Response(null, { status: 204, headers });
}
async function handle(
  req: Request,
  ctx: { params: Promise<{ path: string[] }> },
) {
  try {
    return Response.json(await route(req, (await ctx.params).path), {
      headers,
    });
  } catch (err) {
    const conflict =
      err instanceof Error && 'code' in err && err.code === '23505';
    const status =
      err instanceof HttpError
        ? err.status
        : err instanceof ZodError
          ? 400
          : conflict
            ? 409
            : 500;
    const message =
      err instanceof HttpError
        ? err.message
        : status === 400
          ? 'Invalid request fields.'
          : conflict
            ? 'Evidence already recorded. Refresh the issue.'
            : 'CivicTrace could not complete this request.';
    return Response.json({ message }, { status, headers });
  }
}
export { handle as GET, handle as POST };
