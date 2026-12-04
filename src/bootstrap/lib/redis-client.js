import redis from "redis";
import { getLogger } from "../../lib/logger.js";
import { getConfig } from "./config.js";
import fakeRedis from "fakeredis";
import { hostname as getHostname } from "node:os";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/lib/redis-client`);

const redisClientStore = { client: null };

export const getRedisClient = () => redisClientStore.client;

export const setupRedisClient = (
  { connectionString, host, port = 6379, ...redisOptions } = getConfig(
    "redis",
    {},
  ),
) => {
  logger.trace(
    {
      host,
      port,
      // connectionString may contain redis://username:password@host credentials
      connectionStringLength: connectionString?.length,
      redisOptions: {
        ...redisOptions,
        password: redisOptions.password
          ? `[redacted (length: ${redisOptions.password.length})]`
          : null,
      },
    },
    `Setting up redis client`,
  );

  const hostname = getHostname().split(".")[0];
  const clientName =
    getConfig("APP_NAME") + ":" + hostname + ":" + (process.env.pm_id || "0");

  logger.trace({ clientName }, `Generated redis client name: ${clientName}`);

  if (redisClientStore.client) closeRedisClient();

  redisOptions.legacyMode = true;

  if (connectionString) {
    logger.trace(`connectionString provided; setting url`);
    redisOptions.url = connectionString;
  }
  if (host && port) {
    logger.trace(`host & port provided; setting socket`);
    redisOptions.socket = {
      host,
      port,
      ...redisOptions.socket,
    };
  }

  if (redisOptions.url || redisOptions.socket) {
    logger.debug(`Creating redis client`);
    redisClientStore.client = redis.createClient(redisOptions);
  }

  if (redisClientStore.client) {
    redisClientStore.client.on("connect", () => {
      logger.info("Connected to redis");
      redisClientStore.client.sendCommand("CLIENT", ["SETNAME", clientName]);
    });
    redisClientStore.client.on("reconnecting", () => {
      logger.info("Reconnecting to redis");
    });
    redisClientStore.client.on("error", (e) => {
      logger.error({ error: e }, "Redis error");
    });

    logger.debug(`Connecting to redis client`);
    redisClientStore.client.connect();
  }

  if (!redisClientStore.client) {
    logger.info("Using In-memory Redis - sessions will be lost on restarts");
    redisClientStore.client = fakeRedis.createClient();

    redisClientStore.client.on("error", (e) => {
      logger.error({ error: e }, "Redis error");
    });
  }

  return redisClientStore.client;
};

export const closeRedisClient = (onCloseCallback) => {
  logger.debug(
    {
      onCloseCallback: { type: typeof onCloseCallback },
      truthy: Boolean(onCloseCallback),
    },
    `Closing redis client`,
  );
  if (!redisClientStore.client?.connected) {
    logger.trace(`Redis client no longer connected - clearing reference.`);
    redisClientStore.client = null;
    if (onCloseCallback) onCloseCallback();
    return;
  }

  redisClientStore.client.once("end", () => {
    logger.debug(`Redis client closed.`);
    if (onCloseCallback) onCloseCallback();
  });

  redisClientStore.client.quit();
  redisClientStore.client = null;
};
