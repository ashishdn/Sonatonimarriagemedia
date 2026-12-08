import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Express, Request, Response } from 'express';
import { createApp } from '../server/app';

let appPromise: Promise<Express> | null = null;

function getApp(): Promise<Express> {
  if (!appPromise) {
    appPromise = createApp();
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.url) {
    const parsed = new URL(req.url, 'http://localhost');
    const routeOverride = parsed.searchParams.get('__route');
    if (routeOverride) {
      parsed.searchParams.delete('__route');
      const remaining = parsed.searchParams.toString();
      req.url = remaining ? `${routeOverride}?${remaining}` : routeOverride;
    }
  }

  const app = await getApp();
  return app(req as Request, res as Response);
}
