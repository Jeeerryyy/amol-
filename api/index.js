import app from '../server/index.js';

export { app };

/**
 * Defensive Vercel serverless handler wrapper.
 * Ensures Express response completion is awaited cleanly and any unexpected
 * top-level or next(err) error returns structured JSON instead of crashing
 * the Node serverless runtime with an opaque Vercel 500 error.
 */
export default async function handler(req, res) {
  try {
    await new Promise((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        if (typeof res.off === 'function') {
          res.off('finish', done);
          res.off('close', done);
        } else if (typeof res.removeListener === 'function') {
          res.removeListener('finish', done);
          res.removeListener('close', done);
        }
        resolve();
      };

      res.on('finish', done);
      res.on('close', done);

      try {
        app(req, res, (err) => {
          if (err && !res.headersSent) {
            console.error('[Vercel Handler Fallback Error]', err);
            const statusCode = err.statusCode || err.status || 500;
            res.statusCode = statusCode;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error:
                  statusCode === 500
                    ? 'An internal server error occurred.'
                    : err.message || 'Request failed.',
              })
            );
          } else if (!res.headersSent) {
            res.statusCode = 404;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'API route not found.' }));
          }
          done();
        });
      } catch (syncErr) {
        console.error('[Vercel App Invocation Error]', syncErr);
        if (!res.headersSent) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'An internal server error occurred.' }));
        }
        done();
      }
    });
  } catch (err) {
    console.error('[Vercel Entrypoint Crash Guard]', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'An internal server error occurred.' }));
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}

