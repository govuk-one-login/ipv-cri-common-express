import { getLogger, logError } from "../../lib/logger.js";
import { PACKAGE_NAME } from "../../lib/constants.js";

const logger = getLogger(`${PACKAGE_NAME}/bootstrap/middleware/error-handler`);

export const errorHandlerMiddleware = ({
  startUrl = "/",
  sessionEndedView = "errors/session-ended",
  defaultErrorView = "errors/error",
} = {}) => {
  logger.debug(`Registering error handler middleware`);
  return (err, req, res, _next) => {
    logger.debug(
      {
        error: {
          name: err.name,
          code: err.code,
          status: err.status,
          method: err.method,
        },
      },
      `Handling error ${err?.name ?? "[unknown error name]"}`,
    );

    const urlFn = (url) =>
      typeof url === "function" ? url(err, req, res) : url;

    let backLink = req.method === "POST" ? req.path : res.locals.backLink;

    logger.trace({ backLink }, `Resolved backlink: ${backLink}`);

    if (err.code === "MISSING_PREREQ") {
      err.status = err.status || 403;
      if (!err.redirect && !err.template) {
        err.redirect = urlFn(startUrl);
      }
    }

    if (err.code === "SESSION_TIMEOUT") {
      err.status = err.status || 403;
      if (req.isNewBrowser && !err.redirect && !err.template) {
        err.redirect = urlFn(startUrl);
      }
      err.template = err.template || sessionEndedView;
      backLink = null;
    }

    if (err.code === "MISSING_AUTHPARAMS") {
      err.status = err.status || 403;
    }

    logger.trace(
      {
        err: {
          status: err.status,
          redirect: err.redirect,
          template: err.template,
        },
        backLink,
      },
      `Processed error code`,
    );

    if (res.finished || res._headerSent) {
      return logError(req, err, { message: "Error after response" });
    }

    if (err.redirect) {
      if (
        req.method === "POST" ||
        req.path.replace(/\/+$/, "") !== err.redirect
      ) {
        logger.info(
          { redirectDestination: err.redirect },
          `Redirecting to ${err.redirect}`,
        );
        return res.redirect(err.redirect);
      }
    }

    if (!err.template) {
      logger.trace(
        { defaultTemplate: defaultErrorView },
        `Using default error template ${defaultErrorView}`,
      );
      err.template = defaultErrorView;
      logError(req, err);
    }

    err.status = err.status || 500;

    res.statusCode = err.status;

    logger.debug(
      {
        template: err.template,
        showStack: req.app.get("dev"),
        backLink: backLink,
      },
      `Rendering error page ${err.template}`,
    );

    res.render(err.template, {
      error: err,
      showStack: req.app.get("dev"),
      backLink: backLink,
    });
  };
};
