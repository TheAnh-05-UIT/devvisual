export type ComposePort = Readonly<{
  /** Null means Docker picks a free port when the container starts. */
  host: number | null;
  ip: string | null;
  container: number;
  protocol: "tcp" | "udp";
}>;

export type DependencyCondition =
  | "service_started"
  | "service_healthy"
  | "service_completed_successfully";

export type ComposeDependency = Readonly<{
  service: string;
  condition: DependencyCondition;
  required: boolean;
}>;

export type ComposeMount = Readonly<{
  /** Named volume, or null for a bind or anonymous mount. */
  volume: string | null;
  /** Host path of a bind mount. */
  path: string | null;
  target: string;
  readOnly: boolean;
}>;

export type ComposeService = Readonly<{
  name: string;
  line: number;
  image: string | null;
  builds: boolean;
  ports: readonly ComposePort[];
  networks: readonly string[];
  /** Set when the service opts out of project networks. */
  networkMode: string | null;
  dependsOn: readonly ComposeDependency[];
  healthcheck: boolean;
  mounts: readonly ComposeMount[];
  profiles: readonly string[];
}>;

export type ComposeResource = Readonly<{ name: string; external: boolean }>;

export type ComposeProject = Readonly<{
  /** In file order. */
  services: readonly ComposeService[];
  networks: readonly ComposeResource[];
  volumes: readonly ComposeResource[];
}>;

export type ComposeDiagnostic = Readonly<{
  /** `ignored` marks valid Compose that the simulator leaves out. */
  severity: "error" | "warning" | "ignored";
  line: number;
  message: string;
  fix?: string;
}>;

export type ComposeParseResult = Readonly<{
  /** Null when at least one error was found. */
  project: ComposeProject | null;
  diagnostics: readonly ComposeDiagnostic[];
}>;

export const COMPOSE_LIMITS = {
  bytes: 64 * 1024,
  services: 16,
  networks: 12,
  volumes: 12,
  portsPerService: 12,
} as const;

/** Dependencies first. Ties keep file order. Assumes there is no cycle. */
export function startOrder(
  services: readonly ComposeService[],
): readonly string[] {
  const byName = new Map(services.map((service) => [service.name, service]));
  const order: string[] = [];
  const visit = (name: string) => {
    const service = byName.get(name);
    if (!service || order.includes(name)) return;
    for (const dependency of service.dependsOn) visit(dependency.service);
    if (!order.includes(name)) order.push(name);
  };
  for (const { name } of services) visit(name);
  return order;
}

export function findCycle(
  services: readonly ComposeService[],
): readonly string[] | null {
  const byName = new Map(services.map((service) => [service.name, service]));
  const done = new Set<string>();
  const visit = (
    name: string,
    trail: readonly string[],
  ): readonly string[] | null => {
    if (trail.includes(name))
      return [...trail.slice(trail.indexOf(name)), name];
    if (done.has(name)) return null;
    for (const { service } of byName.get(name)?.dependsOn ?? []) {
      const cycle = visit(service, [...trail, name]);
      if (cycle) return cycle;
    }
    done.add(name);
    return null;
  };
  for (const { name } of services) {
    const cycle = visit(name, []);
    if (cycle) return cycle;
  }
  return null;
}

export function formatPort({ host, ip, container, protocol }: ComposePort) {
  const left = host === null ? "ngẫu nhiên" : String(host);
  return `${ip ? `${ip}:` : ""}${left}→${container}${protocol === "udp" ? "/udp" : ""}`;
}
