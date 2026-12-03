import { parentPort, workerData } from "node:worker_threads";
import initSqlJs from "sql.js/dist/sql-wasm-inline.js";

const sqlTokens =
  /[ \t\r\n\f\uFEFF]+|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]]*\]|[a-z_\u0080-\uFFFF][a-z0-9_$\u0080-\uFFFF]*|./gis;
const endSources = new Set([
  "WHERE",
  "GROUP",
  "HAVING",
  "ORDER",
  "LIMIT",
  "UNION",
  "INTERSECT",
  "EXCEPT",
  "RETURNING",
]);

function validateQuery(sql) {
  if (typeof sql !== "string" || sql.includes("\0"))
    throw new Error("Use a single SELECT or WITH query.");
  let scope = { parent: null, inFrom: false, sourceNext: false };
  let started = false;
  let ended = false;
  for (const [token] of sql.matchAll(sqlTokens)) {
    if (/^(?:[ \t\r\n\f\uFEFF]|--|\/\*)/.test(token)) continue;
    const keyword = token.toUpperCase();
    if (!started && keyword !== "SELECT" && keyword !== "WITH")
      throw new Error("Use a single SELECT or WITH query.");
    started = true;
    if (ended) throw new Error("Use one query at a time.");
    if (token === ";") {
      ended = true;
      continue;
    }

    const quote = token[0];
    const quoted =
      quote === "'" || quote === '"' || quote === "`" || quote === "[";
    // SQLite also accepts single-quoted identifiers in table positions.
    if (
      (quote !== "'" || scope.sourceNext) &&
      /^(?:sqlite_|pragma_)/i.test(quoted ? token.slice(1, -1) : token)
    )
      throw new Error("Only catalog tables can be queried.");

    if (token === "(") {
      const inFrom = scope.sourceNext;
      scope.sourceNext = false;
      scope = { parent: scope, inFrom, sourceNext: inFrom };
    } else if (token === ")" && scope.parent) {
      scope = scope.parent;
    } else if (keyword === "FROM" || keyword === "JOIN") {
      scope.inFrom = true;
      scope.sourceNext = true;
    } else {
      if (endSources.has(keyword) || keyword === "SELECT") scope.inFrom = false;
      scope.sourceNext = token === "." || (token === "," && scope.inFrom);
    }
  }
  if (!started) throw new Error("Use a single SELECT or WITH query.");
}

const SQL = await initSqlJs();
const db = new SQL.Database();
// Bound SQLite allocations as well as the worker's JS heap and query deadline.
db.run("PRAGMA hard_heap_limit=67108864");
const quote = (name) => '"' + name.replaceAll('"', '""') + '"';
const roots = new Map();
for (const [name, table] of Object.entries(workerData)) {
  const fields = [
    ...new Set(table.rows.flatMap((row) => Object.keys(row))),
  ].sort();
  if (!fields.length) fields.push("id");
  db.run(`CREATE TABLE ${quote(name)} (${fields.map(quote).join(",")})`);
  const insert = db.prepare(
    `INSERT INTO ${quote(name)} VALUES (${fields.map(() => "?").join(",")})`,
  );
  db.run("BEGIN");
  for (const row of table.rows)
    insert.run(
      fields.map((field) => {
        const value = row[field];
        return value == null
          ? null
          : typeof value === "boolean"
            ? Number(value)
            : typeof value === "object"
              ? JSON.stringify(value)
              : value;
      }),
    );
  db.run("COMMIT");
  insert.free();
}
for (const row of db.exec(
  "SELECT name, rootpage FROM sqlite_master WHERE type='table'",
)[0].values)
  roots.set(row[1], row[0]);
db.run("PRAGMA query_only=ON");
parentPort.postMessage({ ready: true });
parentPort.on("message", ({ sql, offset }) => {
  let stmt;
  try {
    validateQuery(sql);
    stmt = db.prepare(sql);
    const plan = db.exec(`EXPLAIN ${sql}`)[0]?.values || [];
    const tables = [
      ...new Set(
        plan
          .filter((row) => row[1] === "OpenRead")
          .map((row) => roots.get(row[3]))
          .filter(Boolean),
      ),
    ];
    const rows = [];
    let skipped = 0;
    while (skipped < offset) {
      if (!stmt.step()) {
        parentPort.postMessage({
          rows: [],
          offset,
          has_more: false,
          next_offset: null,
          tables,
        });
        return;
      }
      skipped++;
    }
    while (rows.length < 100 && stmt.step()) rows.push(stmt.getAsObject());
    const has_more = rows.length === 100 && stmt.step();
    const result = {
      rows,
      offset,
      has_more,
      next_offset: has_more ? offset + rows.length : null,
      tables,
    };
    if (JSON.stringify(result).length > 512_000)
      throw new Error(
        "Result is too wide. Select fewer columns or extract specific JSON fields; no rows were returned.",
      );
    parentPort.postMessage(result);
  } catch (error) {
    parentPort.postMessage({ error: String(error.message).slice(0, 300) });
  } finally {
    stmt?.free();
  }
});
