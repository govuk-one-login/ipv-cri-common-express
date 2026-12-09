import { buildRedirectUrl } from "./oauth.js";
import { PACKAGE_NAME } from "./constants.js";
import { CustomFetchHttpError } from "./custom-fetch.js";
import { getLogger, logError } from "./logger.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/error-handling`);

const DEFAULT_ERROR_CODE = "server_error";
const DEFAULT_ERROR_DESCRIPTION = "general error";

async function handleHttpError(httpError) {
  logger.trace(`Handling CustomFetchHttpError`);
  let responseObject;
  if (httpError.body) {
    try {
      responseObject = JSON.parse(httpError.body);
    } catch (error) {
      logger.warn("Unable to parse HTTP response body as JSON");
      logger.trace(
        {
          error,
          httpResponse: {
            body: httpError.body,
            statusCode: httpError.code,
            headers: httpError.headers,
          },
        },
        `Non-JSON HTTP error response body`,
      );
    }
  }

  const errorCode = responseObject?.oauth_error?.error ?? responseObject?.code;
  const errorDescription =
    responseObject?.oauth_error?.error_description ?? responseObject?.message;
  const redirectUri = responseObject?.redirect_uri;

  const result = {
    code: errorCode,
    description: errorDescription,
    redirect_uri: redirectUri,
  };

  logger.trace({ result }, `HTTP error processed`);

  return result;
}

async function resolveErrorOutput(err) {
  logger.trace(
    { error: { name: err.name } },
    `Resolving output for error ${err.name ?? "[no name]"}`,
  );

  const outputData = {
    code: DEFAULT_ERROR_CODE,
    description: DEFAULT_ERROR_DESCRIPTION,
  };
  let redirect_uri;

  if (err instanceof CustomFetchHttpError) {
    const httpData = await handleHttpError(err);

    if (httpData.code) outputData.code = httpData.code;
    if (httpData.description) outputData.description = httpData.description;
    if (httpData.redirect_uri) redirect_uri = httpData.redirect_uri;
  }

  logger.debug({ outputData, redirect_uri }, `Error output resolved`);

  return { outputData, redirect_uri };
}

export const redirectAsErrorToCallback = async (err, req, res, next) => {
  logger.trace({ err }, `Handling error`);

  if (err.code === "MISSING_SESSION_DATA" && err.status === 401) {
    logger.trace(
      { err: { code: err.code, status: err.status } },
      `'MISSING_SESSION_DATA' error. Falling through.`,
    );
    return next(err);
  }

  // Ensure that missing public assets do not redirect to
  // IPV core error callback silently
  const assetPath = req.app?.locals?.assetPath || "/public";
  if (req.path?.startsWith(assetPath)) {
    logger.error(
      `Handling an error on a public asset path. This should not happen - either some failure happened when reading ` +
        `the file or you have not properly configured the public notFoundFallback middleware.`,
    );
    return next(err);
  }

  const { outputData, redirect_uri: httpRedirectUri } =
    await resolveErrorOutput(err);

  const redirect_uri = httpRedirectUri || req.session?.authParams?.redirect_uri;

  logger.trace({ redirect_uri }, `Resolved redirect URI`);

  if (redirect_uri) {
    try {
      const redirectUrl = buildRedirectUrl({
        authParams: {
          error: outputData,
          redirect_uri,
        },
      });

      logger.trace({ redirectUrl }, `Redirecting to redirect URL`);

      logError(req, err, {
        message: "Redirecting to callback with error",
        fields: { oauthError: outputData },
      });

      return res.redirect(redirectUrl.toString());
    } catch {
      return next(err);
    }
  } else if (!req.session?.tokenId && !req.session?.authParams?.state) {
    err.code = "MISSING_AUTHPARAMS";
    return next(err);
  } else {
    return next(new Error("Missing redirect_uri"));
  }
};
