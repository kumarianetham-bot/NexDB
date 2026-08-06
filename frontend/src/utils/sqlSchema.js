const unquote = (value = "") => value.trim().replace(/^[`"[]|[`"\]]$/g, "");

function splitDefinitions(source) {
  const definitions = [];
  let start = 0;
  let depth = 0;
  let quote = null;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quote) {
      if (character === quote && source[index - 1] !== "\\") quote = null;
      continue;
    }
    if (["'", '"', "`"].includes(character)) quote = character;
    else if (character === "(") depth += 1;
    else if (character === ")") depth -= 1;
    else if (character === "," && depth === 0) {
      definitions.push(source.slice(start, index).trim());
      start = index + 1;
    }
  }

  const finalDefinition = source.slice(start).trim();
  if (finalDefinition) definitions.push(finalDefinition);
  return definitions;
}

// This intentionally covers the schema-definition SQL users write in the editor,
// rather than attempting to execute arbitrary SQL in the browser.
export function schemaFromSql(sql) {
  const tables = [];
  const links = [];
  const cleanSql = sql.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const createTable = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:[\w`"\[\]]+\.)?([\w`"\[\]]+)\s*\(([\s\S]*?)\)\s*;/gi;
  let match;

  while ((match = createTable.exec(cleanSql))) {
    const name = unquote(match[1]);
    const fields = [];
    const primaryKeys = new Set();
    const foreignKeys = new Set();
    const definitions = splitDefinitions(match[2]);

    definitions.forEach((definition) => {
      const primaryKey = definition.match(/PRIMARY\s+KEY\s*\(([^)]+)\)/i);
      if (primaryKey) primaryKey[1].split(",").forEach((key) => primaryKeys.add(unquote(key)));

      const foreignKey = definition.match(/FOREIGN\s+KEY\s*\(([^)]+)\)\s*REFERENCES\s+(?:[\w`"\[\]]+\.)?([\w`"\[\]]+)/i);
      if (foreignKey) {
        foreignKey[1].split(",").forEach((key) => foreignKeys.add(unquote(key)));
        links.push({ from: name, to: unquote(foreignKey[2]) });
      }

      if (/^(CONSTRAINT|PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK|INDEX)\b/i.test(definition)) return;
      const column = definition.match(/^([\w`"\[\]]+)\s+([^\s,]+)/);
      if (!column) return;

      const fieldName = unquote(column[1]);
      fields.push({
        name: fieldName,
        type: column[2].toLowerCase(),
        pk: /PRIMARY\s+KEY/i.test(definition),
        fk: /REFERENCES\s+/i.test(definition),
      });

      const inlineReference = definition.match(/REFERENCES\s+(?:[\w`"\[\]]+\.)?([\w`"\[\]]+)/i);
      if (inlineReference) links.push({ from: name, to: unquote(inlineReference[1]) });
    });

    fields.forEach((field) => {
      field.pk ||= primaryKeys.has(field.name);
      field.fk ||= foreignKeys.has(field.name);
    });
    tables.push({ name, fields });
  }

  const columns = Math.max(1, Math.ceil(Math.sqrt(tables.length)));
  const positionedTables = tables.map((table, index) => ({
    ...table,
    x: 40 + (index % columns) * 230,
    y: 32 + Math.floor(index / columns) * 180,
  }));
  const tableNames = new Set(positionedTables.map((table) => table.name));
  const uniqueLinks = links.filter((link, index, all) =>
    tableNames.has(link.from) && tableNames.has(link.to) && all.findIndex((item) => item.from === link.from && item.to === link.to) === index
  );

  return { tables: positionedTables, links: uniqueLinks };
}
