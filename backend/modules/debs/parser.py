import re
import json
import logging
from typing import Dict, Any, List

logger = logging.getLogger("nexdb.modules.debs.parser")

class DDLParser:
    """
    Bidirectional Code Converter (Squad A Infrastructure component).
    Transforms raw SQL DDL string blocks into structured JSON schemas, and vice versa.
    """

    @staticmethod
    def sql_to_json(sql_ddl: str) -> Dict[str, Any]:
        """
        Parses raw SQL DDL text containing CREATE TABLE statements into a structured JSON schema.
        Supports columns, data types, constraints (NULL/NOT NULL), and primary/foreign keys.
        """
        if not sql_ddl or not sql_ddl.strip():
            return {"tables": []}

        # Clean inline comments and normalize whitespace blocks
        clean_ddl = re.sub(r'--.*$', '', sql_ddl, flags=re.MULTILINE)
        clean_ddl = re.sub(r'\s+', ' ', clean_ddl).strip()

        # Isolate and match all CREATE TABLE syntax bodies (case-insensitive)
        table_matches = re.findall(r'CREATE\s+TABLE\s+(\w+)\s*\((.*?)\)\s*;', clean_ddl, re.IGNORECASE)
        
        schema = {"tables": []}

        for table_name, body in table_matches:
            table_obj = {
                "name": table_name,
                "columns": [],
                "foreign_keys": []
            }
            
            # Split by comma tokens but carefully preserve inner parameters (e.g., DECIMAL(10,2))
            tokens = []
            current_token = []
            paren_count = 0
            
            for char in body:
                if char == '(':
                    paren_count += 1
                elif char == ')':
                    paren_count -= 1
                
                if char == ',' and paren_count == 0:
                    tokens.append("".join(current_token).strip())
                    current_token = []
                else:
                    current_token.append(char)
            if current_token:
                tokens.append("".join(current_token).strip())

            # Parse each isolated configuration line inside the table body scope
            for token in tokens:
                token_upper = token.upper()
                
                # Context 1: Table-Level Foreign Key Constraints
                if token_upper.startswith("FOREIGN KEY"):
                    fk_match = re.match(r'FOREIGN\s+KEY\s*\((\w+)\)\s+REFERENCES\s+(\w+)\s*\((\w+)\)', token, re.IGNORECASE)
                    if fk_match:
                        table_obj["foreign_keys"].append({
                            "column": fk_match.group(1),
                            "references_table": fk_match.group(2),
                            "references_column": fk_match.group(3)
                        })
                    continue
                
                # Context 2: Table-Level Explicit Primary Key Definitions
                if token_upper.startswith("PRIMARY KEY"):
                    pk_match = re.match(r'PRIMARY\s+KEY\s*\((\w+)\)', token, re.IGNORECASE)
                    if pk_match:
                        pk_col = pk_match.group(1)
                        for col in table_obj["columns"]:
                            if col["name"] == pk_col:
                                col["primary_key"] = True
                    continue

                # Context 3: Standard Field Column Schema Deconstructions
                col_parts = token.split(' ', 2)
                if len(col_parts) >= 2:
                    col_name = col_parts[0]
                    col_type = col_parts[1]
                    col_meta = col_parts[2].upper() if len(col_parts) > 2 else ""

                    # Safe-guard filter: Skip unrelated database constraint tags
                    if col_name.upper() in ["CONSTRAINT", "UNIQUE", "INDEX"]:
                        continue

                    column_definition = {
                        "name": col_name,
                        "type": col_type,
                        "primary_key": "PRIMARY KEY" in col_meta,
                        "nullable": "NOT NULL" not in col_meta,
                        "auto_increment": "AUTO_INCREMENT" in col_meta
                    }
                    table_obj["columns"].append(column_definition)

            schema["tables"].append(table_obj)

        return schema

    @staticmethod
    def json_to_sql(json_schema: Dict[str, Any]) -> str:
        """
        Generates production-ready relational SQL DDL from a standardized structural JSON contract dictionary.
        """
        if not json_schema or "tables" not in json_schema:
            return ""

        sql_statements = []

        for table in json_schema.get("tables", []):
            table_name = table.get("name")
            definitions = []

            # 1. Map Columns attributes safely
            for col in table.get("columns", []):
                col_str = f"    {col.get('name')} {col.get('type')}"
                
                if col.get("primary_key"):
                    col_str += " PRIMARY KEY"
                if col.get("auto_increment"):
                    col_str += " AUTO_INCREMENT"
                if not col.get("nullable", True):
                    col_str += " NOT NULL"
                
                definitions.append(col_str)

            # 2. Map Table Level Foreign Key bounds
            for fk in table.get("foreign_keys", []):
                fk_str = (
                    f"    FOREIGN KEY ({fk.get('column')}) "
                    f"REFERENCES {fk.get('references_table')}({fk.get('references_column')})"
                )
                definitions.append(fk_str)

            # Assemble isolated statements into a structured, executable query string block
            body_str = ",\n".join(definitions)
            table_ddl = f"CREATE TABLE {table_name} (\n{body_str}\n);"
            sql_statements.append(table_ddl)

        return "\n\n".join(sql_statements)
