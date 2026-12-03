import { getLogger } from "./logger.js";
import { PACKAGE_NAME } from "./constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/headers`);

export function setProtocolHeader(req, res, next) {
  logger.trace(`Setting protocol header`);
  req.headers["x-forwarded-proto"] = "https";

  next();
}
