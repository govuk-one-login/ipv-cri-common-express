import { defaultI18nextConfig } from "./default-config.js";
import { getLogger } from "../logger.js";
import { PACKAGE_NAME } from "../constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/i18next/configure`);

export function configureI18next({
  cookieDomain,
  debug = false,
  secure,
  additionalNamespaces = [],
} = {}) {
  logger.debug(`Generating i18next config`);

  const config = {
    ...defaultI18nextConfig,
    ns: [...defaultI18nextConfig.ns, ...additionalNamespaces],
    debug: debug,
    detection: {
      ...defaultI18nextConfig.detection,
      cookieSecure: secure || defaultI18nextConfig?.detection?.cookieSecure,
      ...(cookieDomain && { cookieDomain: cookieDomain }),
    },
  };

  logger.trace({ config }, `Generated i18next config`);
  return config;
}
