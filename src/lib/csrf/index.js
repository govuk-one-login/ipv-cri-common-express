import { setSessionSecret, createCsrfToken, verifyCsrfToken } from "./token.js";
import { getLogger } from "../logger.js";
import { PACKAGE_NAME } from "../constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/csrf/index`);

export class CsrfError extends Error {
  constructor(message = "Invalid CSRF token") {
    super(message);
    this.name = "CsrfError";
    this.code = "BAD_CSRF_TOKEN";
    this.status = 403;
  }
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const TOKEN_FIELD = "_csrf";
const TOKEN_HEADER = "x-csrf-token";

const extractToken = (req) =>
  req.body?.[TOKEN_FIELD] ?? req.headers?.[TOKEN_HEADER];

const normaliseSecrets = (secret) => {
  const candidates = Array.isArray(secret) ? secret : [secret];
  logger.trace(
    {
      candidateCount: candidates.length,
    },
    `Normalising ${candidates.length} CSRF secret candidates`,
  );
  if (candidates.length === 0) {
    throw new Error("csrf middleware requires a non-empty 'secret' option");
  }
  for (const candidate of candidates) {
    if (typeof candidate !== "string" || candidate.length === 0) {
      throw new Error("csrf middleware requires a non-empty 'secret' option");
    }
  }
  return candidates;
};

export const buildCsrfMiddleware = ({ secret } = {}) => {
  logger.debug(`Registering CSRF middleware`);

  logger.trace(
    { secret: { length: secret?.length, type: typeof secret } },
    `Using CSRF secret(s)`,
  );

  const secrets = normaliseSecrets(secret);

  logger.debug(
    { secrets: { count: secrets.length } },
    `Identified ${secrets.length} secrets`,
  );

  return function csrfMiddleware(req, res, next) {
    if (!req.session) {
      logger.trace(
        { session: req.session },
        `No session on request. Throwing CsrfError.`,
      );
      return next(new CsrfError("CSRF middleware requires a session"));
    }

    if (!req.session.csrfSecret) {
      logger.trace(`Setting CSRF secret on session`);
      req.session.csrfSecret = setSessionSecret();
    }

    res.locals.csrfToken = createCsrfToken(secrets, req.session.csrfSecret);

    if (SAFE_METHODS.has(req.method)) {
      logger.trace(
        { reqMethod: req.method },
        `HTTP method ${req.method} is safe`,
      );
      return next();
    }

    const submitted = extractToken(req);
    if (!verifyCsrfToken(secrets, req.session.csrfSecret, submitted)) {
      logger.trace(`Failed to verify CSRF token`);
      return next(new CsrfError());
    }

    logger.trace(`CSRF validation complete`);

    return next();
  };
};
