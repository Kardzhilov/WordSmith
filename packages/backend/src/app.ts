import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import pinoHttp from 'pino-http';
import { getEnv } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRateLimit, globalRateLimit } from './middleware/rateLimit.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { charactersRouter } from './routes/characters.js';
import { preferencesRouter } from './routes/preferences.js';
import { partiesRouter } from './routes/parties.js';
import { combatRouter } from './routes/combat.js';
import { monstersRouter } from './routes/monsters.js';
import { shareRouter, linkedCharactersRouter } from './routes/share.js';
import { campaignsRouter } from './routes/campaigns.js';
import { portraitsRouter } from './routes/portraits.js';
import { gmPeopleRouter } from './routes/gm-people.js';
import { savedEncountersRouter } from './routes/saved-encounters.js';
import { gmEncountersRouter } from './routes/gm-encounters.js';

export function createApp() {
  const env = getEnv();
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.FRONTEND_ORIGIN,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(pinoHttp({ logger }));

  app.use('/api', globalRateLimit);

  app.use('/api/health', healthRouter);

  app.use('/api/auth', authRateLimit, authRouter);

  app.use('/api/characters', charactersRouter);
  app.use('/api/preferences', preferencesRouter);
  app.use('/api/parties', partiesRouter);
  app.use('/api/parties/:id/saved-encounters', (_req, res, next) => {
    // Deprecated: superseded by GM-owned /api/gm/encounters. Kept for one release.
    res.setHeader('Deprecation', 'true');
    res.setHeader('Link', '</api/gm/encounters>; rel="successor-version"');
    next();
  }, savedEncountersRouter);
  app.use('/api/gm/encounters', gmEncountersRouter);
  app.use('/api/combat', combatRouter);
  app.use('/api/monsters', monstersRouter);
  app.use('/api/share', shareRouter);
  app.use('/api/linked-characters', linkedCharactersRouter);
  app.use('/api/campaigns', campaignsRouter);
  app.use('/api/portraits', portraitsRouter);
  app.use('/api/gm/people', gmPeopleRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
