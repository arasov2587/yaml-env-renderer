import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { MissingEnvError, renderTemplate } from "./render.ts";

const USAGE = `Usage: yamlgen <template.yml> [options]

Render a YAML template with environment variables.

Options:
  --strict          Fail with exit code 2 when a key is missing
  --out <path>      Write rendered output to a file
  --env KEY=VALUE   Override one environment variable (repeatable)
  --help, -h        Show this help
  --version         Show the version

Exit codes:
  0  rendered successfully
  1  unexpected render failure
  2  invalid arguments, unreadable input, or strict missing key
`;

export interface CliOptions {
  file: string | null;
  strict: boolean;
  out: string | null;
  env: Record<string, string>;
  help: boolean;
  version: boolean;
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    file: null,
    strict: false,
    out: null,
    env: {},
    help: false,
    version: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === "--strict") {
      options.strict = true;
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--version") {
      options.version = true;
    } else if (arg === "--out") {
      const value = argv[index + 1];
      if (!value) {
        throw new Error("--out requires a path");
      }
      options.out = value;
      index += 1;
    } else if (arg === "--env") {
      const value = argv[index + 1];
      if (!value) {
        throw new Error("--env requires KEY=VALUE");
      }
      const equals = value.indexOf("=");
      if (equals <= 0) {
        throw new Error("--env requires KEY=VALUE");
      }
      options.env[value.slice(0, equals)] = value.slice(equals + 1);
      index += 1;
    } else if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    } else if (options.file === null) {
      options.file = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }

  return options;
}

export function main(argv = process.argv.slice(2)): number {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`yamlgen: ${(error as Error).message}`);
    return 2;
  }

  if (options.help) {
    process.stdout.write(USAGE);
    return 0;
  }

  if (options.version) {
    process.stdout.write("yamlgen 0.1.0\n");
    return 0;
  }

  if (options.file === null) {
    console.error("yamlgen: template path is required");
    console.error("");
    process.stderr.write(USAGE);
    return 2;
  }

  let template: string;
  try {
    template = readFileSync(options.file, "utf8");
  } catch {
    console.error(`yamlgen: cannot read ${options.file}`);
    return 2;
  }

  const env = { ...process.env, ...options.env };

  try {
    const result = renderTemplate(template, { strict: options.strict, env });
    if (result.missing.length > 0) {
      console.error(`yamlgen: unresolved variables: ${result.missing.join(", ")}`);
    }
    if (options.out !== null) {
      writeFileSync(options.out, result.text, "utf8");
    } else {
      process.stdout.write(result.text);
    }
    return 0;
  } catch (error) {
    if (error instanceof MissingEnvError) {
      console.error(`yamlgen: ${error.message}`);
      return 2;
    }
    console.error(`yamlgen: render failed: ${(error as Error).message}`);
    return 1;
  }
}

const entry = process.argv[1];
if (entry !== undefined && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = main();
}
