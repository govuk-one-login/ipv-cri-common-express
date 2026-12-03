import deepCloneMerge from "deep-clone-merge";
import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/model-options`);

export const modelOptionsMiddleware = (opts = {}) => {
  logger.debug({ options: opts }, `Registering model options middleware`);

  const {
    sessionIDHeader = "X-SESSION-ID",
    scenarioIDHeader = "X-SCENARIO-ID",
    ...otherOptions
  } = opts;

  return (req, res, next) => {
    logger.trace(
      `Executing model options middleware to register req.modelOptions function`,
    );

    req.modelOptions = (options) => {
      logger.trace(`Executing model options function`);
      return deepCloneMerge.extend(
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
    };

    next();
  };
};
