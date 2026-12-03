const encoder = new TextEncoder();
const outputLimit = 16_384;

self.onmessage = async ({ data }) => {
  let database;
  try {
    if (
      typeof data?.code !== 'string' ||
      typeof data?.setup !== 'string' ||
      encoder.encode(data.code).byteLength > 24_576 ||
      encoder.encode(data.setup).byteLength > 131_072
    ) {
      throw new Error('Invalid SQL request.');
    }
    const query = data.code.replace(/^(?:\s+|--[^\r\n]*(?:\r\n|\n|\r|$)|\/\*[\s\S]*?\*\/)*/, '');
    if (!/^(?:SELECT|WITH)\b/i.test(query)) throw new Error('Use one SELECT query.');

    importScripts('/sqlite/sql-wasm.js');
    const SQLite = await initSqlJs({ locateFile: () => '/sqlite/sql-wasm.wasm' });
    database = new SQLite.Database();
    database.run('PRAGMA hard_heap_limit=16777216; PRAGMA max_page_count=512; PRAGMA temp_store=MEMORY;');
    database.run(data.setup);
    database.run('PRAGMA query_only=ON;');

    const iterator = database.iterateStatements(query);
    const { value: statement, done } = iterator.next();
    if (done || !statement) throw new Error('Use one SELECT query.');
    const columns = statement.getColumnNames().length;
    if (columns < 1 || columns > 16) throw new Error('Return 1 to 16 columns.');

    const rows = [];
    let bytes = 2;
    while (statement.step()) {
      if (rows.length >= 64) throw new Error('Return at most 64 rows.');
      const row = statement.get();
      if (row.some((cell) => typeof cell === 'object' && cell !== null)) {
        throw new Error('Return numeric or text values, or NULL.');
      }
      bytes += encoder.encode(JSON.stringify(row)).byteLength + 1;
      if (bytes > outputLimit) throw new Error('Result exceeds the output limit.');
      rows.push(row);
    }
    if (!iterator.next().done) throw new Error('Use one SELECT query.');
    self.postMessage({ json: JSON.stringify(rows) });
  } catch (error) {
    self.postMessage({ error: String(error?.message ?? error).slice(0, 1500) });
  } finally {
    database?.close();
  }
};
