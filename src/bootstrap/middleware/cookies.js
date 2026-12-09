import cookieParser from "cookie-parser";
import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/cookies`);

export const cookieMiddleware = ({ secret } = {}) => {
  logger.debug(
    { secretLength: secret?.length },
    `Registering cookie middleware`,
  );
  return [
    cookieParser(secret),
    (req, res, next) => {
      logger.trace(`Registering cookies`);
      const cookie = res.cookie;
      res.cookie = (name, value, options) => {
        options = options || {};
        options.secure = req.protocol === "https";
        options.httpOnly = true;
        options.path = "/";
        logger.trace({ options }, `Setting cookie with options`);
        cookie.call(res, name, value, options);
      };
      next();
    },
  ];
};
