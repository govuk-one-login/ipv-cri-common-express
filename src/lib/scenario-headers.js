import { getLogger } from "./logger.js";
import { PACKAGE_NAME } from "./constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/scenario-headers`);

export function setScenarioHeader(req, res, next) {
  if (process.env.NODE_ENV === "development") {
    logger.trace(
      { scenarioIdHeader: req.headers["x-scenario-id"] },
      `Attaching x-scenario-id header to req`,
    );
    req.scenarioIDHeader = req.headers["x-scenario-id"];
  } else {
    logger.trace(
      { environment: process.env.NODE_ENV },
      `Not attaching scenario ID header`,
    );
  }

  next();
}
