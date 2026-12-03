import { getLogger } from "./logger.js";
import { PACKAGE_NAME } from "./constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/redis`);

export function getRedisConfig(opts = {}) {
  const { SESSION_URL, PORT } = opts;

  logger.trace({ options: opts }, `Building redis config`);

  if (!SESSION_URL) {
    logger.debug(
      { SESSION_URL },
      `No session URL found. Returning empty config.`,
    );
    return {};
  }

  const host = SESSION_URL;
  const port = PORT;
  const scheme = "redis";

  const connectionString = `${scheme}://${host}:${port}`;

  logger.trace(
    { connectionString },
    `Constructed connection string: ${connectionString}`,
  );

  return {
    connectionString,
    retry_strategy: function (options) {
      if (options.total_retry_time > 1000 * 60 * 60) {
        throw new Error("Retry time exhausted");
      }
      if (options.attempt > 10) {
        throw new Error("Attempts exhausted");
      }

      return Math.min(options.attempt * 100, 3000);
    },
  };
}
