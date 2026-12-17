import test from "node:test";
import assert from "node:assert/strict";
import { MissingEnvError, renderTemplate } from "../src/render.ts";
import { parseArgs } from "../src/cli.ts";

test("replaces environment variables and defaults", () => {
  const result = renderTemplate("service: ${SERVICE:-api}\nreplicas: ${REPLICAS}\n", {
    strict: true,
    env: { REPLICAS: "3" },
  });
  assert.equal(result.text, "service: api\nreplicas: 3\n");
  assert.deepEqual(result.missing, []);
  assert.deepEqual(result.substituted, ["REPLICAS", "SERVICE"]);
});

test("reports missing keys without strict mode", () => {
  const result = renderTemplate("db: ${DATABASE_URL}\n", { strict: false, env: {} });
  assert.equal(result.text, "db: ${DATABASE_URL}\n");
  assert.deepEqual(result.missing, ["DATABASE_URL"]);
});

test("strict mode throws on missing keys", () => {
  assert.throws(
    () => renderTemplate("db: ${DATABASE_URL}\n", { strict: true, env: {} }),
    (error: unknown) => {
      assert.ok(error instanceof MissingEnvError);
      assert.deepEqual(error.missing, ["DATABASE_URL"]);
      return true;
    },
  );
});

test("escapes dollar signs and ignores malformed placeholders", () => {
  const result = renderTemplate("cost: $$5\nkeep: ${not valid}\n", {
    strict: true,
    env: {},
  });
  assert.equal(result.text, "cost: $5\nkeep: ${not valid}\n");
  assert.deepEqual(result.missing, []);
});

test("treats empty environment values as present", () => {
  const result = renderTemplate("token: ${TOKEN}\n", {
    strict: true,
    env: { TOKEN: "" },
  });
  assert.equal(result.text, "token: \n");
  assert.deepEqual(result.substituted, ["TOKEN"]);
});

test("parses strict, output, and env flags", () => {
  const options = parseArgs(["deploy.yml", "--strict", "--out", "build.yml", "--env", "A=1", "--env", "B=two"]);
  assert.equal(options.file, "deploy.yml");
  assert.equal(options.strict, true);
  assert.equal(options.out, "build.yml");
  assert.deepEqual(options.env, { A: "1", B: "two" });
});

test("rejects unknown options", () => {
  assert.throws(() => parseArgs(["--wat"]), /unknown option/);
});
