import { i18nextHandler } from "./handler.js";
import { replaceTranslate } from "./replace-translate.js";
import { getLogger } from "../logger.js";
import { PACKAGE_NAME } from "../constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/i18next/index`);

export const setI18n = ({
  router,
  config: { cookieDomain, debug, secure, additionalNamespaces },
  onInit,
}) => {
  logger.debug(`Registering i18next`);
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
};
