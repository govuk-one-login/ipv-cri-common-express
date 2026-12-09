import { timingSafeEqual, randomBytes, createHmac } from "node:crypto";
import { getLogger } from "../logger.js";
import { PACKAGE_NAME } from "../constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/csrf/token`);

const SALT_BYTES = 16;
const SESSION_SECRET_BYTES = 32;
const TOKEN_SEPARATOR = ".";

const toBase64Url = (buffer) => buffer.toString("base64url");

export const setSessionSecret = () =>
  toBase64Url(randomBytes(SESSION_SECRET_BYTES));

const hmac = (consumerSecret, currentSessionCsrfSecret, salt) =>
  toBase64Url(
    createHmac(
      "sha256",
      `${consumerSecret.length}:${consumerSecret}:${currentSessionCsrfSecret}`,
    )
      .update(salt)
      .digest(),
  );

const timingSafeEqualString = (a, b) => {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
};

export const createCsrfToken = (consumerSecrets, currentSessionCsrfSecret) => {
  logger.trace(`Generating CSRF token`);
  const salt = toBase64Url(randomBytes(SALT_BYTES));
  return `${salt}${TOKEN_SEPARATOR}${hmac(consumerSecrets[0], currentSessionCsrfSecret, salt)}`;
};

export const verifyCsrfToken = (
  consumerSecrets,
  currentSessionCsrfSecret,
  token,
) => {
  logger.trace(`Verifying CSRF token`);
  if (typeof token !== "string") {
    logger.trace(
      { tokenType: typeof token },
      `Token is not a string. Failing validation.`,
    );
    return false;
  }

  const separatorIndex = token.indexOf(TOKEN_SEPARATOR);
  if (separatorIndex <= 0 || separatorIndex === token.length - 1) {
    logger.trace(
      { separatorIndex, tokenLength: token.length },
      `Token separator cannot be at start or end. Failing validation.`,
    );
    return false;
  }

  const salt = token.slice(0, separatorIndex);
  const provided = token.slice(separatorIndex + 1);

  let matched = false;
  for (const secret of consumerSecrets) {
    logger.trace(
      `Checking CSRF token validity (may involve multiple attempts for different secrets)`,
    );

    if (
      timingSafeEqualString(
        provided,
        hmac(secret, currentSessionCsrfSecret, salt),
      )
    ) {
      matched = true;
    }
  }

  logger.trace(
    { matched },
    `Provided token ${matched ? "matched" : "did not match"} an expected HMAC token.`,
  );
  return matched;
};
