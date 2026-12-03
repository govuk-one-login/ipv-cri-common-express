import cookieParser from "cookie-parser";
import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/cookies`);

export const cookieMiddleware = ({ secret } = {}) => {
  logger.debug(`Registering cookie middleware`);
  return [
    cookieParser(secret),
    (req, res, next) => {
      logger.debug(`Registering cookies`);
      const cookie = res.cookie;
      res.cookie = (name, value, options) => {
        options = options || {};
        options.secure = req.protocol === "https";
        options.httpOnly = true;
        options.path = "/";
        cookie.call(res, name, value, options);
      };
      next();
    },
  ];
};
