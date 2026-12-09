import { isIPv4, isIPv6 } from "node:net";
import { getLogger } from "./logger.js";
import { PACKAGE_NAME } from "./constants.js";

const logger = getLogger(`${PACKAGE_NAME}/lib/user-ip-address`);

export function extractIpAddress(forwarded) {
  logger.trace({ forwarded }, `Extracting IP address from ${forwarded}`);
  const forwardedHeaders = Object.fromEntries(
    forwarded?.split(";").map((s) => s.split("=")) ?? [],
  );
  const clientIp = forwardedHeaders?.for?.toString().trim();

  let ipType = "invalid";
  if (isIPv4(clientIp)) ipType = "IPv4";
  else if (isIPv6(clientIp)) ipType = "IPv6";

  logger.trace(
    { ipType, clientIp },
    `Resolved ${ipType} client IP: ${clientIp}`,
  );

  return ipType !== "invalid" ? clientIp : null;
}
