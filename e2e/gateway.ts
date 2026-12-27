import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const ENGINE = resolve(import.meta.dirname, "../../engine/target");
const DIST = resolve(import.meta.dirname, "../dist");
const BACKENDS = [18591, 18592, 18593];

/** The same as in docs/features/console of the workspace: the console for a team. */
const config = (folder: string) => `
# Ours.
[[virtual_servers]]
name = "shop"
listen = "127.0.0.1:18590"
hosts = ["shop.test"]
routes = [{ path = "/", pool = "web" }, { path = "/old", rules = [{ redirect = "/new" }] }]

[[pools]]
name = "web"
servers = ["127.0.0.1:18591", "127.0.0.1:18592"]

[[tables]]
name = "moved"
by = "\${path}"
entries = { "/team" = "/about" }

[[virtual_servers]]
name = "console"
listen = "127.0.0.1:18589"

[[virtual_servers.routes]]
path = "/"
files = { folder = "${DIST}" }

[[virtual_servers.routes]]
path = "/api"
admin = true
strip_prefix = true
rules = [{ api_key = "staff" }]

[[api_keys]]
name = "staff"
file = "${folder}/keys"

[admin]
socket = "${folder}/admin.sock"
users = [{ name = "vera", role = "viewer" }]
`;

/** Starts a gateway with two servers behind it, and a console for it. */
export default async function setup(): Promise<() => void> {
  const program = process.env.LIMENTIN ?? newestBuild();
  if (!existsSync(DIST)) throw new Error("run `pnpm build` first");

  const folder = mkdtempSync(join(tmpdir(), "limentin-console-"));
  const made = execFileSync(program, ["key", "vera"], { encoding: "utf8" });
  const [key, line] = keyAndLine(made);
  writeFileSync(`${folder}/keys`, `${line}\n`);
  writeFileSync(`${folder}/limentin.toml`, config(folder));

  const backends = BACKENDS.map(backend);
  const programs = [await start(program, ["run", `${folder}/limentin.toml`], /listening/)];
  const args = ["console", `${folder}/admin.sock`, "--port", "18588"];
  const console_ = await start(program, args, /http:\/\/\S+/, { LIMENTIN_CONSOLE: DIST });
  programs.push(console_);
  process.env.CONSOLE = console_.said;
  process.env.VIEWER_KEY = key;
  return () => {
    programs.forEach(({ child }) => child.kill());
    backends.forEach((server) => server.close());
    rmSync(folder, { recursive: true });
  };
}

function newestBuild(): string {
  const builds = ["release", "debug"].map((kind) => `${ENGINE}/${kind}/limentin`);
  const age = (path: string) => statSync(path).mtimeMs;
  const [newest] = builds.filter((path) => existsSync(path)).sort((a, b) => age(b) - age(a));
  if (!newest) throw new Error("build the engine first, or say in LIMENTIN where it is");
  return newest;
}

function keyAndLine(text: string): [string, string] {
  const key = /lim_\w+/.exec(text)?.[0];
  const line = /vera:\w+/.exec(text)?.[0];
  if (!key || !line) throw new Error(`no key in: ${text}`);
  return [key, line];
}

function backend(port: number): Server {
  return createServer((_, response) => response.end(`${port}`)).listen(port, "127.0.0.1");
}

/** Waits until the program says what is expected, and gives it back. */
function start(
  program: string,
  args: string[],
  wanted: RegExp,
  env: Record<string, string> = {},
): Promise<{ child: ChildProcess; said: string }> {
  const child = spawn(program, args, { env: { ...process.env, ...env } });
  return new Promise((done, failed) => {
    let output = "";
    const listen = (piece: Buffer) => {
      output += piece.toString();
      const said = wanted.exec(output)?.[0];
      if (said) done({ child, said });
    };
    child.stdout.on("data", listen);
    child.stderr.on("data", listen);
    child.on("exit", () => failed(new Error(`${args[0]} ended: ${output}`)));
  });
}
