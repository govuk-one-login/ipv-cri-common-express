import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/compatibility`);

export const browserCompatibilityMiddleware = () => {
  logger.debug(`Registering browser compatibility middleware`);
  return (req, res, next) => {
    logger.debug(`Registering X-UA-Compatible header`);
    res.setHeader("X-UA-Compatible", "IE=edge,chrome=1");
    next();
  };
};
