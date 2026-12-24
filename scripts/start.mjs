// Starts the API and the app together, and stops both when either one ends.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const run = (...args) => spawn(process.execPath, args, { cwd: root, stdio: "inherit" });

const viteArgs = ["node_modules/vite/bin/vite.js", ...process.argv.slice(2)];
const processes = [run("server/server.mjs"), run(...viteArgs)];

let stopping = false;
const stop = (exitCode) => {
  if (stopping) {
    return;
  }
  stopping = true;
  processes.forEach((child) => child.kill());
  process.exitCode = exitCode;
};

processes.forEach((child) => child.on("exit", (code) => stop(code ?? 0)));
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
