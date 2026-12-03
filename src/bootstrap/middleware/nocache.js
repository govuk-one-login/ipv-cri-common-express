import nocacheLib from "nocache";
import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/nocache`);

const nocache = nocacheLib();

export const noCacheMiddleware = ({ publicPath } = {}) => {
  logger.debug({ publicPath }, `Registering no cache middleware`);

  return (req, res, next) => {
    logger.trace(`Executing no cache middleware`);
    if (req.path.includes(publicPath)) {
      return next();
    }

    return nocache(req, res, next);
  };
};
