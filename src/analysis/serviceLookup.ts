import { SERVICES } from "./services.ts";

const BY_PORT = new Map(SERVICES.map((s) => [s.port, s]));

export function serviceName(port: number | undefined): string | undefined {
  return port === undefined ? undefined : BY_PORT.get(port)?.name;
}

export function isLoginPort(port: number | undefined): boolean {
  return port !== undefined && Boolean(BY_PORT.get(port)?.login);
}
