import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/page-not-found`);

export const pageNotFoundMiddleware = ({
  pageNotFoundView = "errors/page-not-found",
} = {}) => {
  logger.debug(`Registering page not found middleware`);
  return (req, res, next) => {
    logger.trace(`Triggering page not found error`);

    const err = new Error("Page not found");
    err.code = "PAGE_NOT_FOUND";
    err.template = pageNotFoundView;
    err.status = 404;
    next(err);
  };
};
