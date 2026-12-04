import nocacheLib from "nocache";
import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/nocache`);

const nocache = nocacheLib();

export const noCacheMiddleware = ({ publicPath } = {}) => {
  logger.debug(`Registering no cache middleware`);
  return (req, res, next) => {
    if (req.path.includes(publicPath)) {
      return next();
    }

    return nocache(req, res, next);
  };
};
