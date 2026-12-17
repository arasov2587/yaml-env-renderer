# yaml-env-renderer

Render a YAML template with environment variables and fail before writing output when `--strict` finds a missing key.

```sh
node --experimental-strip-types src/cli.ts deploy.yml --strict
```

A template can use `${NAME}` for required keys and `${NAME:-fallback}` for defaults:

```yaml
service: ${SERVICE_NAME:-api}
replicas: ${REPLICAS:-2}
database_url: ${DATABASE_URL}
```

With `DATABASE_URL` set and the other two unset, the command prints:

```yaml
service: api
replicas: 2
database_url: postgres://localhost/app
```

If `DATABASE_URL` is missing, `--strict` exits with code 2 and prints:

```text
yamlgen: missing environment variables: DATABASE_URL
```

## How it works

The renderer scans the template once, expands `$$` to a literal dollar sign, and substitutes `${NAME}` or `${NAME:-fallback}`. An empty environment value counts as present, so `TOKEN=` can intentionally render an empty field. Unknown or malformed placeholders are left untouched.

Strict mode is checked after rendering. The output is only written when every required key resolved.

## Options

- `--strict` fails with exit code 2 when a key has no value and no fallback.
- `--out <path>` writes the rendered text to a file instead of stdout.
- `--env KEY=VALUE` overrides one variable for the run and can be repeated.
- `--help` and `-h` print usage.
- `--version` prints the CLI version.

Exit codes are `0` for success, `1` for an unexpected render failure, and `2` for invalid arguments, unreadable input, or a strict missing key.

## Examples

Preview a deployment manifest without touching the original:

```sh
node --experimental-strip-types src/cli.ts deploy.yml --env DATABASE_URL=postgres://localhost/app
```

Write the rendered file and require all keys:

```sh
node --experimental-strip-types src/cli.ts deploy.yml --strict --out build/deploy.yml
```

## Project layout

```text
src/render.ts      template scanner and strict missing-key error
src/cli.ts         argument parsing, file IO, exit codes
tests/             node:test coverage for rendering and CLI flags
```

## Development and tests

The project uses Node 22 with erasable TypeScript and no npm dependencies.

```sh
node --experimental-strip-types --check src/render.ts
node --experimental-strip-types --check src/cli.ts
node --experimental-strip-types --test tests/*.test.ts
```

Clone or inspect the project at `https://github.com/arasov2587/yaml-env-renderer`.

## Limitations

This is a substitution renderer, not a full YAML parser. It preserves comments and formatting because it edits text directly. Defaults cannot contain a closing brace, and the tool does not validate YAML syntax after rendering.

Released under the MIT license; see `LICENSE`.
