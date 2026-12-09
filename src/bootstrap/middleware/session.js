import expressSession from "express-session";
import { getRedisClient } from "../lib/redis-client.js";
import connectRedis from "connect-redis";
import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/session`);

export const sessionMiddleware = (opts = {}) => {
  let {
    cookieName = "hmpo.sid",
    secret = "not-secret",
    ttl = 30000,
    sessionStore,
    cookieOptions = {},
  } = opts;

  logger.debug(
    {
      options: {
        ...opts,
        secret: opts.secret ? { length: opts.secret.length } : opts.secret,
      },
    },
    `Registering session middleware`,
  );

  if (!sessionStore) {
    logger.debug(`Setting up Redis session store`);
    const RedisStore = connectRedis(expressSession);
    sessionStore = new RedisStore({
      client: getRedisClient(),
      ttl,
    });
  }

  const session = expressSession({
    store: sessionStore,
    cookie: {
      secure: "auto",
      ...cookieOptions,
    },
    key: cookieName,
    secret: secret,
    resave: true,
    saveUninitialized: true,
  });

  return [
    session,
    (req, res, next) => {
      logger.trace(`Attaching session data to request`);
      req.isNewBrowser = !req.cookies[cookieName];
      req.session["start-time"] = req.session["start-time"] || Date.now();
      res.locals.sessionid = req.sessionID;
      req.sessionTTL = ttl;
      res.locals.sessionTTL = ttl;
      next();
    },
  ];
};
