import { getRedisClient } from "../lib/redis-client.js";
import onFinished from "on-finished";
import { add, del, get } from "./linked-files-utils.js";
import { PACKAGE_NAME } from "../../lib/constants.js";
import { getLogger } from "../../lib/logger.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/linked-files`);

// redis records are stored as the uuid prefixed with this:
const PREFIX = "file:";

export const linkedFilesMiddleware = ({ ttl = 30000 } = {}) => {
  logger.debug(`Registering linked files middleware`);
  return (req, res, next) => {
    req.linkedFiles = {
      add: (...args) => add(req, ttl, ...args),
      get: (...args) => get(req, ...args),
      del: (...args) => del(req, ...args),
    };

    onFinished(res, () => {
      if (!req.session) return;
      let ids = Object.keys(req.session.linkedFiles || {});
      if (ids.length) {
        let client = getRedisClient();
        logger.debug(
          { linkedFileIds: ids },
          "Updated expiry date on linked files",
        );
        ids.forEach((id) => client.expire(PREFIX + id, ttl));
      }
    });

    next();
  };
};
