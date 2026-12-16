export interface RenderOptions {
  strict: boolean;
  env?: Record<string, string | undefined>;
}

export interface RenderResult {
  text: string;
  missing: string[];
  substituted: string[];
}

export class MissingEnvError extends Error {
  readonly missing: string[];

  constructor(missing: string[]) {
    super(`missing environment variables: ${missing.join(", ")}`);
    this.name = "MissingEnvError";
    this.missing = missing;
  }
}

const PLACEHOLDER = /^([A-Za-z_][A-Za-z0-9_]*)(?::-([^}]*))?$/;

export function renderTemplate(template: string, options: RenderOptions): RenderResult {
  const env = options.env ?? process.env;
  const missing = new Set<string>();
  const substituted = new Set<string>();
  let output = "";
  let index = 0;

  while (index < template.length) {
    if (template[index] === "$" && template[index + 1] === "$") {
      output += "$";
      index += 2;
      continue;
    }

    if (template[index] === "$" && template[index + 1] === "{") {
      const end = template.indexOf("}", index + 2);
      if (end === -1) {
        output += template[index];
        index += 1;
        continue;
      }

      const body = template.slice(index + 2, end);
      const match = PLACEHOLDER.exec(body);
      if (!match) {
        output += template.slice(index, end + 1);
        index = end + 1;
        continue;
      }

      const name = match[1];
      const fallback = match[2];
      const value = env[name];

      if (value !== undefined) {
        output += value;
        substituted.add(name);
      } else if (fallback !== undefined) {
        output += fallback;
        substituted.add(name);
      } else {
        missing.add(name);
        output += template.slice(index, end + 1);
      }

      index = end + 1;
      continue;
    }

    output += template[index];
    index += 1;
  }

  const missingNames = [...missing].sort();
  if (options.strict && missingNames.length > 0) {
    throw new MissingEnvError(missingNames);
  }

  return {
    text: output,
    missing: missingNames,
    substituted: [...substituted].sort(),
  };
}
