import HmpoConfig from "hmpo-config";
import { PACKAGE_NAME } from "../../lib/constants.js";
import { getLogger } from "../../lib/logger.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/lib/config`);

export const defaultFiles = [
  "config/default.json",
  "config/default.yaml",
  "config/default.yml",
];

function evaluateConfigSources(config, input) {
  logger.trace({ input }, `Evaluating alternative config sources`);

  const {
    files = defaultFiles,
    envVarName = "HMPO_CONFIG",
    commandLineSwitch = "-c",
    merge = true,
    _commandLineArgs = process.argv,
    _environmentVariables = process.env,
  } = input;

  if (merge && globalThis.GLOBAL_CONFIG) {
    logger.debug(
      { config: { global: globalThis.GLOBAL_CONFIG } },
      `Global config provided - merging this in`,
    );
    config.addConfig(globalThis.GLOBAL_CONFIG);
  }

  if (files) {
    logger.debug({ files }, "Adding files");
    files.forEach((file) => config.addFile(file));
  }

  // load environment variable
  if (envVarName) {
    const envConfigText = _environmentVariables[envVarName];
    if (envConfigText) {
      logger.debug({ envVarName }, "Adding env var");
      config.addString(envConfigText);
    }
  }

  if (commandLineSwitch) {
    const args = _commandLineArgs.slice(2);
    while (args.length) {
      const arg = args.shift();
      if (arg === commandLineSwitch) {
        const filename = args.shift();
        logger.debug(
          { filename },
          "Adding config file provided in command line args",
        );
        config.addFile(filename);
      }
    }
  }
}

export const setupConfig = (input = {}) => {
  const { APP_ROOT, seed, _environmentVariables = process.env } = input;

  logger.trace({ input }, `Setting up config`);

  const config = new HmpoConfig(APP_ROOT);

  if (seed) {
    logger.debug(
      { config: { seed } },
      `Seed config provided - merging this in`,
    );
    config.addConfig(seed);
  } else {
    logger.debug(`No seed config. Checking other sources...`);
    evaluateConfigSources(config, input);
  }

  const configData = config.toJSON();

  // set timezone as early as possible
  if (configData.timezone) {
    _environmentVariables.TZ = configData.timezone;
  }

  globalThis.GLOBAL_CONFIG = configData;

  logger.trace({ config: { final: configData } }, `Config resolved.`);
};

export const getConfig = (path, defaultIfUndefined) => {
  logger.trace({ path }, `Getting config (path=${path})`);
  if (!globalThis.GLOBAL_CONFIG) throw new Error("Config not loaded");
  if (!path) return globalThis.GLOBAL_CONFIG;
  const value = path
    .split(".")
    .reduce((obj, part) => obj?.[part], globalThis.GLOBAL_CONFIG);
  logger.trace({ path }, `Returning config entry`);
  return value === undefined ? defaultIfUndefined : value;
};
