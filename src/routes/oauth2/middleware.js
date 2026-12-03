import { buildRedirectUrl } from "../../lib/oauth.js";
import { PACKAGE_NAME } from "../../lib/constants.js";
import { createPersonalDataHeaders } from "@govuk-one-login/frontend-passthrough-headers";
import { getLogger, logError } from "../../lib/logger.js";

const logger = getLogger(`${PACKAGE_NAME}/routes/oauth2/middleware`);

export const addAuthParamsToSession = async (req, res, next) => {
  logger.trace(
    { clientId: req.query.client_id },
    `Adding client ID to req.session`,
  );

  req.session.authParams = { client_id: req.query.client_id };

  next();
};

export const addJWTToRequest = (req, res, next) => {
  logger.trace(`Reading JWT into req.jwt`);

  req.jwt = req.query?.request;
  next();
};

export const initSessionWithJWT = async (req, res, next) => {
  if (!req.jwt) {
    logger.trace({ jwt: { type: typeof req.jwt } }, `No JWT found at req.jwt`);
    return next(new Error("Missing JWT"));
  }

  if (!req.session?.authParams?.client_id) {
    logger.trace(
      {
        sessionPresent: Boolean(req.session),
        authParamsPresent: Boolean(req.authParams),
        clientId: req.session?.authParams?.client_id,
      },
      `No client ID found in req.session.authParams`,
    );
    return next(new Error("Missing client_id"));
  }

  const sessionPath = req.app.get("API.PATHS.SESSION");
  if (!sessionPath) {
    logger.debug(
      { sessionPath },
      `No session path found - unable to call the session function`,
    );

    return next(new Error("Missing API.PATHS.SESSION value"));
  }

  const requestJWT = req.jwt;
  try {
    if (requestJWT) {
      logger.debug(
        { client_id: req.session.authParams.client_id },
        `Calling session endpoint with JWT and client ID`,
      );

      const headers = createPersonalDataHeaders(
        `${req.app.get("API.BASE_URL")}${req.app.get("API.PATHS.SESSION")}`,
        req,
      );

      logger.trace(
        { headers },
        `Personal data headers (TxMA audit encoded / IP address) generated. Calling session endpoint.`,
      );

      const apiResponse = await req.customFetch(sessionPath, {
        method: "POST",
        headers,
        jsonBody: {
          request: req.jwt,
          client_id: req.session.authParams.client_id,
        },
      });

      logger.debug(`Session response received`);

      const apiBody = await apiResponse.json();

      if (!apiBody["session_id"]) {
        logger.warn("No session ID in session response");
      }

      if (!apiBody.redirect_uri) {
        logger.warn("No redirect URI in session response");
      }

      req.session.tokenId = apiBody["session_id"];
      req.session.authParams.state = apiBody.state;
      req.session.authParams.redirect_uri = apiBody.redirect_uri;
      req.session.govuk_signin_journey_id = apiBody["govuk_signin_journey_id"];

      logger.info({ sessionResponse: apiBody }, "Session created");
    }
    return next();
  } catch (error) {
    logger.debug(
      { error: { name: error.name } },
      `Error thrown when calling session endpoint.`,
    );
    return next(error);
  }
};

export const retrieveAuthorizationCode = async (req, res, next) => {
  logger.trace(`Retrieving authorization code`);

  if (!req.session?.tokenId) {
    logger.debug(
      { sessionPresent: Boolean(req.session), tokenId: req.session?.tokenId },
      `No token ID in req.session`,
    );
    return next(new Error("Missing session-id"));
  }

  if (!req.session.authParams?.client_id) {
    logger.debug(
      {
        authParamsPresent: Boolean(req.session.authParams),
        clientId: req.session.authParams?.client_id,
      },
      `No client ID in req.session`,
    );
    return next(new Error("Missing client_id"));
  }

  if (!req.session.authParams.state) {
    logger.debug(
      { state: req.session.authParams.state },
      `No state in req.session.authParams`,
    );
    return next(new Error("Missing state"));
  }

  if (!req.session.authParams.redirect_uri) {
    logger.debug(
      { redirectUri: req.session.authParams.redirect_uri },
      `No redirect URI in req.session.authParams`,
    );
    return next(new Error("Missing redirect_uri"));
  }

  const authorizationPath = req.app.get("API.PATHS.AUTHORIZATION");
  if (!authorizationPath) {
    logger.debug(
      { authorizationPath },
      `No authorization path found - unable to call the authorization function`,
    );
    return next(new Error("Missing API.PATHS.AUTHORIZATION value"));
  }

  try {
    const headers = {
      "session-id": req.session.tokenId,
      session_id: req.session.tokenId,
      ...createPersonalDataHeaders(
        `${req.app.get("API.BASE_URL")}${req.app.get("API.PATHS.AUTHORIZATION")}`,
        req,
      ),
    };

    logger.trace(
      { headers },
      `Request headers generated. Calling authorization endpoint.`,
    );

    const authorizationQuery = new URLSearchParams({
      client_id: req.session.authParams.client_id,
      state: req.session.authParams.state,
      redirect_uri: req.session.authParams.redirect_uri,
      response_type: "code",
      scope: "openid",
    }).toString();

    logger.trace(
      { authorizationPath, headers, authorizationQuery },
      `Requesting authorization code`,
    );

    const authCodeResponse = await req.customFetch(
      `${authorizationPath}?${authorizationQuery}`,
      {
        headers,
      },
    );

    const authCodeBody = await authCodeResponse.json();

    req.session.authParams.authorization_code =
      authCodeBody?.authorizationCode?.value;

    logger.debug(
      {
        authCode: {
          bodyPresent: Boolean(authCodeBody),
          authCodeObjPresent: Boolean(authCodeBody?.authorizationCode),
          length: authCodeBody?.authorizationCode?.value?.length,
        },
      },
      `Retrieved authorization code`,
    );

    return next();
  } catch (e) {
    logger.debug(
      { error: { name: e.name } },
      `Error thrown when retrieving authorization code.`,
    );
    return next(e);
  }
};

export const redirectToCallback = async (req, res, next) => {
  logger.trace(`Attempting to redirect to callback endpoint`);

  try {
    const redirectUrl = buildRedirectUrl({
      authParams: req.session.authParams,
    });

    logger.info("Redirecting to callback");

    if (req.session?.save) {
      logger.debug(`Saving session using req.session.save()`);
      req.session.save((err) => {
        if (err) {
          logError(req, err, {
            message: "Error saving session before redirect to callback",
          });
        }
        res.redirect(redirectUrl.toString());
      });
    } else {
      logger.debug(
        { saveFunction: req.session?.save },
        `Redirecting without saving session`,
      );
      res.redirect(redirectUrl.toString());
    }
  } catch (e) {
    logger.debug(
      { error: { name: e.name } },
      `Failed to redirect to callback endpoint`,
    );
    return next(e);
  }
};

export const redirectToEntryPoint = async (req, res, next) => {
  logger.trace(`Attempting to redirect back to entrypoint`);

  const entryPointPath = req.app.get("APP.PATHS.ENTRYPOINT");
  if (!entryPointPath) {
    logger.debug(
      { entryPointPath },
      `No entrypoint path found - unable to redirect to it`,
    );
    return next(new Error("Missing APP.PATHS.ENTRYPOINT value"));
  }

  if (req.session?.save) {
    logger.debug(`Saving session using req.session.save()`);
    req.session.save((err) => {
      if (err) {
        logError(req, err, {
          message: "Error saving session before redirect to entry point",
        });
      }
      res.redirect(entryPointPath);
    });
  } else {
    logger.debug(
      { saveFunction: req.session?.save },
      `Redirecting without saving session`,
    );
    res.redirect(entryPointPath);
  }
};
