import { getLogger } from "./logger.js";
import { PACKAGE_NAME } from "./constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/oauth`);

export const addOAuthPropertiesToSession = ({ authParams, data } = {}) => {
  logger.trace(`Adding OAuth properties to session authParams`);

  authParams.redirect_uri = data.redirect_uri;
  authParams.state = data.state;

  if (data.code) {
    logger.trace(
      { authCode: { length: data.code.length, type: typeof data.code } },
      `Setting authorization code`,
    );
    authParams.authorization_code = data.code?.value || data.code;
  } else {
    const error = {
      code: "server_error",
      error_description: "Failed to retrieve authorization code",
    };

    logger.debug({ error }, `No authorization code available in data.code`);

    authParams.error = error;
  }
};

export const buildRedirectUrl = ({ authParams }) => {
  logger.trace(`Building redirect URL`);

  const authCode = authParams.authorization_code;
  const url = authParams.redirect_uri;
  const state = authParams.state;

  let redirectUrl = new URL(url);

  if (authCode) {
    logger.trace(
      {
        authParams: {
          redirect_uri: authParams.redirect_uri,
          client_id: authParams.client_id,
          state: authParams.state,
        },
      },
      `Auth code found; building successful redirect URL with client ID and auth code`,
    );
    redirectUrl.searchParams.append("client_id", authParams.client_id);
    redirectUrl.searchParams.append("code", authCode);
  } else {
    logger.trace(
      { authCode: { type: typeof authCode } },
      `No auth code found. Generating error redirect.`,
    );
    const error = authParams.error;
    const errorCode = error?.code;
    const errorDescription = error?.description ?? error?.message;

    redirectUrl.searchParams.append("error", errorCode);
    redirectUrl.searchParams.append("error_description", errorDescription);
  }

  if (state) {
    logger.trace({ state }, `Attaching state to redirect URL.`);
    redirectUrl.searchParams.append("state", state);
  }

  logger.trace(`Redirect URL constructed.`);

  return redirectUrl;
};
