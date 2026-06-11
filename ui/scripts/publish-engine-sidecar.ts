import { copyFileSync, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here = dirname(fileURLToPath(import.meta.url));
const uiRoot = resolve(here, "..");
const repoRoot = resolve(uiRoot, "..");
const projectPath = resolve(repoRoot, "src", "Messunsicherheit.Engine.Host", "Messunsicherheit.Engine.Host.csproj");
const binariesDir = resolve(uiRoot, "src-tauri", "binaries");

function dotnetCommand(): string {
  if (process.env.DOTNET_ROOT) {
    const candidate = resolve(process.env.DOTNET_ROOT, process.platform === "win32" ? "dotnet.exe" : "dotnet");
    if (existsSync(candidate)) return candidate;
  }

  const homeCandidate = resolve(homedir(), ".dotnet", process.platform === "win32" ? "dotnet.exe" : "dotnet");
  return existsSync(homeCandidate) ? homeCandidate : "dotnet";
}

interface TargetInfo {
  rid: string;
  triple: string;
  extension: string;
}

function currentTarget(): TargetInfo {
  const platform = process.env.TAURI_ENGINE_PLATFORM ?? process.platform;
  const arch = process.env.TAURI_ENGINE_ARCH ?? process.arch;

  if (platform === "darwin" && arch === "arm64") {
    return { rid: "osx-arm64", triple: "aarch64-apple-darwin", extension: "" };
  }
  if (platform === "darwin" && arch === "x64") {
    return { rid: "osx-x64", triple: "x86_64-apple-darwin", extension: "" };
  }
  if (platform === "win32" && arch === "arm64") {
    return { rid: "win-arm64", triple: "aarch64-pc-windows-msvc", extension: ".exe" };
  }
  if (platform === "win32" && arch === "x64") {
    return { rid: "win-x64", triple: "x86_64-pc-windows-msvc", extension: ".exe" };
  }
  if (platform === "linux" && arch === "arm64") {
    return { rid: "linux-arm64", triple: "aarch64-unknown-linux-gnu", extension: "" };
  }
  if (platform === "linux" && arch === "x64") {
    return { rid: "linux-x64", triple: "x86_64-unknown-linux-gnu", extension: "" };
  }

  throw new Error(`Nicht unterstuetzte Sidecar-Zielplattform: ${platform}/${arch}`);
}

function run(command: string, args: string[]) {
  const result = spawnSync(command, args, { cwd: repoRoot, stdio: "inherit" });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} ist fehlgeschlagen.`);
  }
}

function main() {
  const target = currentTarget();
  const publishDir = resolve(binariesDir, "publish", target.rid);
  const source = resolve(publishDir, `engine${target.extension}`);
  const targetPath = resolve(binariesDir, `engine-host-${target.triple}${target.extension}`);

  mkdirSync(publishDir, { recursive: true });
  mkdirSync(binariesDir, { recursive: true });

  run(dotnetCommand(), [
    "publish",
    projectPath,
    "--configuration",
    "Release",
    "--runtime",
    target.rid,
    "--self-contained",
    "true",
    "-p:PublishSingleFile=true",
    "-p:PublishTrimmed=false",
    "-p:IncludeNativeLibrariesForSelfExtract=true",
    "--output",
    publishDir,
  ]);

  if (!existsSync(source) || !statSync(source).isFile()) {
    throw new Error(`Publiziertes Engine-Binary nicht gefunden: ${source}`);
  }

  rmSync(targetPath, { force: true });
  copyFileSync(source, targetPath);
  console.log(`Engine-Sidecar publiziert: ${targetPath}`);
}

main();
