import deepCloneMerge from "deep-clone-merge";
import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/model-options`);

export const modelOptionsMiddleware =
  ({
    sessionIDHeader = "X-SESSION-ID",
    scenarioIDHeader = "X-SCENARIO-ID",
    ...otherOptions
  } = {}) =>
  (req, res, next) => {
    logger.debug(`Registering model options middleware`);
    req.modelOptions = (options) =>
      deepCloneMerge.extend(
        {
          headers: {
            [sessionIDHeader]: req.sessionID,
            [scenarioIDHeader]: req.session?.scenarioID,
          },
          logging: {
            req,
          },
        },
        otherOptions,
        options,
      );

    next();
  };
