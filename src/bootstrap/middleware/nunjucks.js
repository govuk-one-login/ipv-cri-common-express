import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { getConfig } from "../lib/config.js";
import nunjucks from "nunjucks";
import { addFrontendUiGlobals } from "@govuk-one-login/frontend-ui";
import { fileURLToPath } from "node:url";
import { getLogger } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/nunjucks`);

export const setupNunjucks = (app, opts = {}) => {
  let { views = "views", hmpoComponentsDir, ...otherOptions } = opts;

  logger.debug({ options: opts }, `Setting up Nunjucks`);

  const isDevEnv = Boolean(app.get("dev"));
  const APP_ROOT = getConfig("APP_ROOT");

  if (!Array.isArray(views)) views = [views];

  views = [
    ...views,
    ...(hmpoComponentsDir ? [resolve(hmpoComponentsDir, "components")] : []),
    resolve(
      dirname(fileURLToPath(import.meta.resolve("govuk-frontend"))),
      "..",
    ),
    resolve("node_modules/@govuk-one-login/"),
  ];

  views = views
    .map((dir) => resolve(APP_ROOT, dir))
    .filter((dir) => dir && existsSync(dir));

  logger.debug({ views: { appRoot: APP_ROOT, dirs: views } }, "Resolved views");

  const nunjucksEnv = nunjucks.configure(views, {
    express: app,
    dev: isDevEnv,
    noCache: isDevEnv,
    watch: isDevEnv,
    ...otherOptions,
  });

  logger.trace(`Configured nunjucks. Applying necessary config to the app...`);

  addFrontendUiGlobals(nunjucksEnv);
  nunjucksEnv.addGlobal("MAY_2025_REBRAND_ENABLED", true);

  app.set("view engine", "html");
  app.set("nunjucks", nunjucksEnv);

  logger.trace(`Nunjucks setup complete.`);

  return nunjucksEnv;
};
