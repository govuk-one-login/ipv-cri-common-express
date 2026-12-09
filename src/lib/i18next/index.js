import { i18nextHandler } from "./handler.js";
import { replaceTranslate } from "./replace-translate.js";
import { getLogger } from "../logger.js";
import { PACKAGE_NAME } from "../constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/i18next/index`);

export const setI18n = (opts) => {
  logger.debug(`Registering i18next handler`);
  logger.trace({ options: opts }, `setI18n() options`);

  const {
    router,
    config: { cookieDomain, debug, secure, additionalNamespaces },
    onInit,
  } = opts;

  router.use(
    i18nextHandler({
      cookieDomain,
      debug,
      secure,
      additionalNamespaces,
      onInit,
    }),
  );
  router.use(replaceTranslate);

  logger.trace(`Finished registering i18next`);
};
