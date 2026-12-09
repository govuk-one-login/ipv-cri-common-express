import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/compatibility`);

export const browserCompatibilityMiddleware = () => {
  logger.debug(`Registering browser compatibility middleware`);
  return (req, res, next) => {
    const headerName = "X-UA-Compatible";
    const headerValue = "IE=edge,chrome=1";

    logger.trace(
      {
        compatibility: { headerName, headerValue },
      },
      `Registering ${headerName} header: ${headerValue}`,
    );

    res.setHeader(headerName, headerValue);
    next();
  };
};
