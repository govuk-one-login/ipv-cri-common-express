import { getLogger } from "./logger.js";
import { PACKAGE_NAME } from "./constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/headers`);

export function setProtocolHeader(req, res, next) {
  const headerName = "x-forwarded-proto";
  const headerValue = "https";

  logger.trace(
    {
      headerName,
      headerValue,
    },
    `Setting protocol header: ${headerName}=${headerValue}`,
  );

  req.headers[headerName] = headerValue;

  next();
}
