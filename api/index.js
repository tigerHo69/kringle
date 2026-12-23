// The Vercel entry point. vercel.json sends every path here.
import { createHandler } from '../src/api/handler.js';

const handle = createHandler({ analytics: true });

export default {
  fetch(request) {
    const { pathname, searchParams } = new URL(request.url);
    // Depending on the rewrite, the original path is in the URL or in __path.
    const path = pathname.startsWith('/api') ? searchParams.get('__path') ?? '/' : pathname;
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
    return handle(request, { ip, path });
  },
};
