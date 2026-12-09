import express from "express";
import overloadProtectionLib from "overload-protection";
import { getConfig, setupConfig } from "./lib/config.js";
import {
  setupMiddlewares,
  listen,
  setupSessionMiddlewares,
  setupErrorHandlerMiddlewares,
} from "./middleware/index.js";
import { notFoundFallback } from "./middleware/public.js";
import { setupRedisClient } from "./lib/redis-client.js";
import { configureOverloadProtection } from "./lib/overload-protection.js";
import { buildCsrfMiddleware } from "../lib/csrf/index.js";
import { getLogger } from "../lib/logger.js";
import { PACKAGE_NAME } from "../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap`);

export const appSetup = async (
  options = {
    middlewareSetupFn: undefined,
    overloadProtection: undefined,
  },
) => {
  logger.trace({ options }, `Executing appSetup() with provided options`);
  logger.debug(`Initialising application`);

  const protect = overloadProtectionLib(
    "express",
    configureOverloadProtection(options.overloadProtection),
  );

  if (options.config !== false) setupConfig(options.config);

  if (options.redis != null && options.redis !== false) {
    logger.trace(`Initialising redis client`);
    setupRedisClient({
      ...getConfig("redis"),
      ...options.redis,
    });
  }

  logger.trace(`Attaching base middlewares`);

  const app = await setupMiddlewares({
    ...getConfig(),
    ...options,
  });

  if (
    options.middlewareSetupFn &&
    typeof options.middlewareSetupFn === "function"
  ) {
    logger.debug(`Executing provided middlewareSetupFn`);
    options.middlewareSetupFn(app);
  }

  logger.trace(`Setting up static router`);

  const staticRouter = express.Router();
  staticRouter.use(protect);
  app.use(staticRouter);

  if (options.public !== false) {
    logger.debug(`Registering 404 fallback for public directories`);
    app.use(notFoundFallback({ urls: app.locals.urls }));
  }

  if (options.session !== false) {
    logger.debug(`Registering session middlewares`);
    setupSessionMiddlewares(app, {
      ...getConfig("session"),
      ...options.session,
    });
  }

  if (options.csrf) {
    logger.debug(`Registering CSRF middleware`);
    app.use(buildCsrfMiddleware(options.csrf));
  }

  logger.trace(`Setting up main router`);

  const router = express.Router();
  router.use(protect);
  app.use(router);

  logger.trace(`Setting up error router`);

  const errorRouter = express.Router();
  errorRouter.use(protect);
  app.use(errorRouter);

  if (options.errors !== false) {
    logger.trace(`Setting up error handler middleware`);
    setupErrorHandlerMiddlewares(app, {
      ...getConfig("errors"),
      ...options.errors,
    });
  }

  if (options.port != null && options.port !== false) {
    logger.trace(`Listening on port ${options.port}`);
    listen(app, {
      port: options.port || getConfig("port"),
      host: options.host || getConfig("host"),
    });
  }

  logger.debug(`App setup complete.`);

  return { app, staticRouter, router, errorRouter };
};
