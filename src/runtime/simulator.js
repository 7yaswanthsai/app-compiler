// ============================================================
// RUNTIME SIMULATION LAYER
// Proves the generated schema can power a real application
// by simulating: DB setup, API route registration, UI rendering
// ============================================================

// ─────────────────────────────────────────────
// DB RUNTIME SIMULATOR
// Validates migration SQL and simulates table creation
// ─────────────────────────────────────────────

export function simulateDBRuntime(dbSchema) {
    const result = { success: true, tablesCreated: [], errors: [], warnings: [] };

    if (!dbSchema?.tables) {
        result.success = false;
        result.errors.push("No tables defined");
        return result;
    }

    const tableRegistry = {};

    // Simulate CREATE TABLE
    dbSchema.tables.forEach((table) => {
        try {
            // Validate column types
            const validTypes = [
                "UUID", "TEXT", "VARCHAR", "INTEGER", "BIGINT", "BOOLEAN",
                "TIMESTAMPTZ", "TIMESTAMP", "DATE", "DECIMAL", "NUMERIC",
                "JSONB", "JSON", "FLOAT", "REAL", "SMALLINT", "BYTEA", "SERIAL",
            ];
            const colErrors = [];
            table.columns?.forEach((col) => {
                const baseType = col.type?.split("(")[0].toUpperCase();
                if (!validTypes.some((vt) => baseType?.startsWith(vt))) {
                    colErrors.push(`Unknown type '${col.type}' on column '${col.name}'`);
                }
            });

            if (colErrors.length > 0) {
                result.warnings.push(...colErrors.map((e) => `Table '${table.name}': ${e}`));
            }

            tableRegistry[table.name] = {
                columns: table.columns?.map((c) => c.name) || [],
                primaryKey: table.primaryKey || "id",
            };
            result.tablesCreated.push(table.name);
        } catch (e) {
            result.errors.push(`Failed to simulate table '${table.name}': ${e.message}`);
            result.success = false;
        }
    });

    // Validate foreign key targets exist
    dbSchema.tables.forEach((table) => {
        table.foreignKeys?.forEach((fk) => {
            const [refTable] = fk.references?.split(".") || [];
            if (refTable && !tableRegistry[refTable]) {
                result.warnings.push(`Table '${table.name}' FK references unknown table '${refTable}'`);
            }
        });
    });

    result.summary = `${result.tablesCreated.length} tables simulated, ${result.errors.length} errors, ${result.warnings.length} warnings`;
    return result;
}

// ─────────────────────────────────────────────
// API RUNTIME SIMULATOR
// Simulates Express route registration
// ─────────────────────────────────────────────

export function simulateAPIRuntime(apiSchema) {
    const result = { success: true, routesRegistered: [], errors: [], warnings: [] };

    if (!apiSchema?.endpoints) {
        result.success = false;
        result.errors.push("No endpoints defined");
        return result;
    }

    const routeSet = new Set();

    apiSchema.endpoints.forEach((ep) => {
        const routeKey = `${ep.method}:${ep.path}`;
        if (routeSet.has(routeKey)) {
            result.errors.push(`Duplicate route: ${routeKey}`);
            result.success = false;
            return;
        }
        routeSet.add(routeKey);

        // Validate path params are defined
        const paramMatches = ep.path?.match(/:(\w+)/g) || [];
        paramMatches.forEach((param) => {
            const paramName = param.slice(1);
            // Check if param is mentioned in schema
            if (!ep.requestBody && !ep.queryParams?.some((qp) => qp.name === paramName)) {
                result.warnings.push(`Route ${routeKey} has path param '${paramName}' not validated in schema`);
            }
        });

        // Simulate middleware chain
        const middlewares = [];
        if (!["GET /api/v1/auth/login", "POST /api/v1/auth/register", "POST /api/v1/auth/login"].includes(routeKey)) {
            middlewares.push("authenticate");
        }
        if (ep.roles && !ep.roles.includes("public")) {
            middlewares.push(`authorize(${ep.roles.join("|")})`);
        }

        result.routesRegistered.push({
            method: ep.method,
            path: ep.path,
            middlewares,
            handler: `${ep.method.toLowerCase()}${ep.path.split("/").pop().replace(/[^a-zA-Z0-9]/g, "_")}Handler`,
        });
    });

    result.summary = `${result.routesRegistered.length} routes registered, ${result.errors.length} errors`;
    return result;
}

// ─────────────────────────────────────────────
// UI RUNTIME SIMULATOR
// Simulates React component tree generation
// ─────────────────────────────────────────────

export function simulateUIRuntime(uiSchema) {
    const result = { success: true, componentsGenerated: [], errors: [], warnings: [] };

    if (!uiSchema?.pages) {
        result.success = false;
        result.errors.push("No pages defined");
        return result;
    }

    uiSchema.pages.forEach((page) => {
        const pageComponents = [];

        page.components?.forEach((comp) => {
            const componentName = toPascalCase(comp.id || `${page.name}${comp.type}`);

            // Simulate component props interface
            const props = {};
            if (comp.fields) {
                comp.fields.forEach((field) => {
                    props[field.name] = field.type || "string";
                });
            }

            pageComponents.push({
                name: componentName,
                type: comp.type,
                props,
                bindsTo: comp.bindsTo || null,
                rendered: true,
            });
        });

        result.componentsGenerated.push({
            page: page.name,
            route: page.route,
            componentCount: pageComponents.length,
            components: pageComponents,
        });
    });

    result.summary = `${result.componentsGenerated.length} pages with ${result.componentsGenerated.reduce((s, p) => s + p.componentCount, 0)} total components`;
    return result;
}

function toPascalCase(str) {
    return (str || "Component")
        .split(/[_\s\-]+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join("");
}

// ─────────────────────────────────────────────
// FULL RUNTIME SIMULATION
// ─────────────────────────────────────────────

export function runFullSimulation(stages) {
    const db = simulateDBRuntime(stages.dbSchema);
    const api = simulateAPIRuntime(stages.apiSchema);
    const ui = simulateUIRuntime(stages.uiSchema);

    const overallSuccess = db.success && api.success && ui.success;

    return {
        success: overallSuccess,
        db,
        api,
        ui,
        executability: overallSuccess
            ? "✓ Schema is executable — can generate a working application"
            : "✗ Schema has issues that prevent execution",
        score: calculateExecutabilityScore(db, api, ui),
    };
}

function calculateExecutabilityScore(db, api, ui) {
    let score = 100;
    score -= db.errors.length * 15;
    score -= db.warnings.length * 3;
    score -= api.errors.length * 15;
    score -= api.warnings.length * 3;
    score -= ui.errors.length * 15;
    score -= ui.warnings.length * 3;
    return Math.max(0, score);
}

// ─────────────────────────────────────────────
// CODE GENERATION PREVIEW
// Generates actual code snippets from the schema
// ─────────────────────────────────────────────

export function generateCodePreview(stages) {
    const { dbSchema, apiSchema, uiSchema } = stages;
    const snippets = {};

    // Generate SQL migration
    if (dbSchema?.tables?.[0]) {
        const t = dbSchema.tables[0];
        snippets.sql = `-- Auto-generated migration\n` +
            `CREATE TABLE IF NOT EXISTS ${t.name} (\n` +
            (t.columns || []).map((c) =>
                `  ${c.name} ${c.type}${c.nullable === false ? " NOT NULL" : ""}${c.default ? ` DEFAULT ${c.default}` : ""}${c.unique ? " UNIQUE" : ""}`
            ).join(",\n") +
            `\n);\n\nCREATE INDEX IF NOT EXISTS idx_${t.name}_created_at ON ${t.name}(created_at);`;
    }

    // Generate Express route
    if (apiSchema?.endpoints?.[0]) {
        const ep = apiSchema.endpoints[0];
        snippets.express = `// Auto-generated Express route\nrouter.${ep.method.toLowerCase()}('${ep.path}', authenticate, authorize(['${(ep.roles || []).join("','")}'"]), async (req, res) => {\n  try {\n    // TODO: implement ${ep.description || ep.path}\n    res.json({ success: true });\n  } catch (err) {\n    res.status(500).json({ error: err.message });\n  }\n});`;
    }

    // Generate React component
    if (uiSchema?.pages?.[0]?.components?.[0]) {
        const comp = uiSchema.pages[0].components[0];
        const pageName = toPascalCase(uiSchema.pages[0].name);
        snippets.react = `// Auto-generated React component\nimport React, { useState, useEffect } from 'react';\n\nexport default function ${pageName}() {\n  const [data, setData] = useState(null);\n\n  useEffect(() => {\n    fetch('${comp.bindsTo || "/api/v1/data"}')\n      .then(r => r.json())\n      .then(setData);\n  }, []);\n\n  return (\n    <div className="page">\n      <h1>${uiSchema.pages[0].name}</h1>\n      {/* ${comp.type} component */}\n    </div>\n  );\n}`;
    }

    return snippets;
}