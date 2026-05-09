// ============================================================
// VALIDATION + REPAIR ENGINE
// Detects schema violations, type mismatches, missing fields,
// cross-layer inconsistencies — and repairs them.
// ============================================================

// ─────────────────────────────────────────────
// JSON STRUCTURE VALIDATORS
// Each returns { valid: bool, errors: [{field, message}] }
// ─────────────────────────────────────────────

export function validateIntentSchema(obj) {
    const errors = [];
    const required = ["appName", "description", "entities", "features", "roles"];
    for (const f of required) {
        if (obj[f] === undefined || obj[f] === null) errors.push({ field: f, message: `Missing required field: ${f}` });
    }
    if (obj.entities && !Array.isArray(obj.entities)) errors.push({ field: "entities", message: "Must be array" });
    if (obj.features && !Array.isArray(obj.features)) errors.push({ field: "features", message: "Must be array" });
    if (obj.roles && !Array.isArray(obj.roles)) errors.push({ field: "roles", message: "Must be array" });
    if (obj.features) {
        obj.features.forEach((f, i) => {
            if (!f.name) errors.push({ field: `features[${i}].name`, message: "Feature missing name" });
            if (!["must", "should", "nice"].includes(f.priority)) errors.push({ field: `features[${i}].priority`, message: "Invalid priority" });
        });
    }
    return { valid: errors.length === 0, errors };
}

export function validateDBSchema(obj) {
    const errors = [];
    if (!obj.tables || !Array.isArray(obj.tables)) {
        return { valid: false, errors: [{ field: "tables", message: "tables array required" }] };
    }
    const tableNames = new Set();
    obj.tables.forEach((t, i) => {
        if (!t.name) errors.push({ field: `tables[${i}].name`, message: "Table missing name" });
        if (tableNames.has(t.name)) errors.push({ field: `tables[${i}].name`, message: `Duplicate table: ${t.name}` });
        tableNames.add(t.name);
        if (!t.columns || !Array.isArray(t.columns)) {
            errors.push({ field: `tables[${i}].columns`, message: "Columns array required" });
            return;
        }
        const colNames = new Set(t.columns.map((c) => c.name));
        const requiredCols = ["id", "created_at", "updated_at"];
        for (const rc of requiredCols) {
            if (!colNames.has(rc)) errors.push({ field: `tables[${i}]`, message: `Missing required column: ${rc} in ${t.name}` });
        }
        t.columns.forEach((c, j) => {
            if (!c.name) errors.push({ field: `tables[${i}].columns[${j}]`, message: "Column missing name" });
            if (!c.type) errors.push({ field: `tables[${i}].columns[${j}]`, message: `Column ${c.name} missing type` });
        });
        if (t.foreignKeys) {
            t.foreignKeys.forEach((fk, k) => {
                if (!fk.references || !fk.references.includes(".")) {
                    errors.push({ field: `tables[${i}].foreignKeys[${k}]`, message: "Invalid FK format — must be table.column" });
                }
            });
        }
    });
    return { valid: errors.length === 0, errors };
}

export function validateAPISchema(obj) {
    const errors = [];
    if (!obj.endpoints || !Array.isArray(obj.endpoints)) {
        return { valid: false, errors: [{ field: "endpoints", message: "endpoints array required" }] };
    }
    const validMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"];
    obj.endpoints.forEach((ep, i) => {
        if (!ep.path) errors.push({ field: `endpoints[${i}].path`, message: "Missing path" });
        if (!validMethods.includes(ep.method)) errors.push({ field: `endpoints[${i}].method`, message: `Invalid method: ${ep.method}` });
        if (!ep.roles || !Array.isArray(ep.roles) || ep.roles.length === 0) {
            errors.push({ field: `endpoints[${i}].roles`, message: `Endpoint ${ep.path} has no roles defined` });
        }
        if (!ep.responseSchema) errors.push({ field: `endpoints[${i}].responseSchema`, message: "Missing responseSchema" });
    });
    return { valid: errors.length === 0, errors };
}

export function validateUISchema(obj) {
    const errors = [];
    if (!obj.pages || !Array.isArray(obj.pages)) {
        return { valid: false, errors: [{ field: "pages", message: "pages array required" }] };
    }
    obj.pages.forEach((p, i) => {
        if (!p.name) errors.push({ field: `pages[${i}].name`, message: "Page missing name" });
        if (!p.route) errors.push({ field: `pages[${i}].route`, message: "Page missing route" });
        if (!p.components || !Array.isArray(p.components)) return;
        p.components.forEach((c, j) => {
            const validTypes = ["form", "table", "chart", "card", "modal", "button", "input", "select", "text", "list", "container", "grid", "header", "nav", "footer", "sidebar", "stats", "calendar", "map", "upload", "tabs", "accordion", "badge", "avatar", "timeline", "kanban", "gantt", "heatmap", "scatter", "bar", "line", "pie", "donut", "area", "funnel", "gauge", "progress", "stepper", "wizard", "breadcrumb", "pagination", "search", "filter", "sort", "export", "import", "print", "share", "notification", "chat", "comment", "review", "rating", "tag", "mention", "editor", "code", "markdown", "video", "audio", "image", "file", "icon", "tooltip", "popover", "dropdown", "menu", "drawer", "sheet", "dialog", "alert", "banner", "snackbar", "toast", "skeleton", "spinner", "empty", "error", "success", "warning", "info"];
            if (!c.type) errors.push({ field: `pages[${i}].components[${j}].type`, message: "Component missing type" });
            if (!c.id) errors.push({ field: `pages[${i}].components[${j}].id`, message: "Component missing id" });
        });
    });
    return { valid: errors.length === 0, errors };
}

export function validateAuthSchema(obj) {
    const errors = [];
    if (!obj.roles || !Array.isArray(obj.roles)) {
        return { valid: false, errors: [{ field: "roles", message: "roles array required" }] };
    }
    if (!obj.guards || !Array.isArray(obj.guards)) {
        errors.push({ field: "guards", message: "guards array required" });
    }
    obj.roles.forEach((r, i) => {
        if (!r.name) errors.push({ field: `roles[${i}].name`, message: "Role missing name" });
        if (!r.permissions || !Array.isArray(r.permissions)) {
            errors.push({ field: `roles[${i}].permissions`, message: "Permissions must be array" });
        }
    });
    return { valid: errors.length === 0, errors };
}

// ─────────────────────────────────────────────
// CROSS-LAYER CONSISTENCY CHECKS
// ─────────────────────────────────────────────

export function crossLayerValidation(stages) {
    const issues = [];
    const { dbSchema, apiSchema, uiSchema, authSchema, intent } = stages;

    // Check: API field names exist in DB tables
    if (apiSchema && dbSchema) {
        const allDBColumns = new Set();
        dbSchema.tables?.forEach((t) => t.columns?.forEach((c) => allDBColumns.add(c.name)));

        apiSchema.endpoints?.forEach((ep) => {
            if (ep.requestBody?.properties) {
                Object.keys(ep.requestBody.properties).forEach((field) => {
                    const normalized = field.replace(/Id$/, "_id");
                    if (!allDBColumns.has(field) && !allDBColumns.has(normalized) && !["password", "confirm_password", "token", "code"].includes(field)) {
                        issues.push({
                            severity: "warning",
                            layer: "api↔db",
                            description: `API field '${field}' in ${ep.method} ${ep.path} not found in any DB column`,
                        });
                    }
                });
            }
        });
    }

    // Check: UI form fields match API endpoints
    if (uiSchema && apiSchema) {
        const apiPaths = new Set(apiSchema.endpoints?.map((e) => e.path) || []);
        uiSchema.pages?.forEach((page) => {
            page.components?.forEach((comp) => {
                if (comp.bindsTo && !apiPaths.has(comp.bindsTo)) {
                    issues.push({
                        severity: "error",
                        layer: "ui↔api",
                        description: `UI component '${comp.id}' on page '${page.name}' binds to non-existent endpoint: ${comp.bindsTo}`,
                    });
                }
            });
        });
    }

    // Check: Auth guard routes match UI routes
    if (authSchema && uiSchema) {
        const uiRoutes = new Set(uiSchema.pages?.map((p) => p.route) || []);
        authSchema.guards?.forEach((guard) => {
            if (!uiRoutes.has(guard.route)) {
                issues.push({
                    severity: "warning",
                    layer: "auth↔ui",
                    description: `Auth guard references unknown route: ${guard.route}`,
                });
            }
        });
    }

    // Check: Role names consistent
    if (authSchema && apiSchema && intent) {
        const definedRoles = new Set(authSchema.roles?.map((r) => r.name.toLowerCase()) || []);
        const intentRoles = new Set(intent.roles?.map((r) => r.name.toLowerCase()) || []);
        apiSchema.endpoints?.forEach((ep) => {
            ep.roles?.forEach((role) => {
                const roleLower = role.toLowerCase();
                if (!definedRoles.has(roleLower) && !["public", "authenticated", "any"].includes(roleLower)) {
                    issues.push({
                        severity: "error",
                        layer: "api↔auth",
                        description: `Endpoint ${ep.method} ${ep.path} references undefined role: ${role}`,
                    });
                }
            });
        });
    }

    return issues;
}

// ─────────────────────────────────────────────
// AUTO-REPAIR ENGINE
// ─────────────────────────────────────────────

export function autoRepair(stages, validationResults) {
    const repaired = JSON.parse(JSON.stringify(stages)); // deep clone
    const repairs = [];

    // Repair 1: Add missing audit columns to DB tables
    if (repaired.dbSchema?.tables) {
        repaired.dbSchema.tables.forEach((table) => {
            const colNames = new Set(table.columns?.map((c) => c.name) || []);
            const toAdd = [
                { name: "id", type: "UUID", nullable: false, default: "gen_random_uuid()", unique: true },
                { name: "created_at", type: "TIMESTAMPTZ", nullable: false, default: "NOW()" },
                { name: "updated_at", type: "TIMESTAMPTZ", nullable: false, default: "NOW()" },
            ];
            toAdd.forEach((col) => {
                if (!colNames.has(col.name)) {
                    table.columns = [col, ...(table.columns || [])];
                    repairs.push({ layer: "db", action: `Added missing '${col.name}' to table '${table.name}'` });
                }
            });
        });
    }

    // Repair 2: Add missing roles array to API endpoints
    if (repaired.apiSchema?.endpoints) {
        const fallbackRole = repaired.authSchema?.roles?.[0]?.name || "authenticated";
        repaired.apiSchema.endpoints.forEach((ep) => {
            if (!ep.roles || ep.roles.length === 0) {
                ep.roles = [fallbackRole];
                repairs.push({ layer: "api", action: `Added default role '${fallbackRole}' to ${ep.method} ${ep.path}` });
            }
            if (!ep.responseSchema) {
                ep.responseSchema = { type: "object", properties: { success: { type: "boolean" } } };
                repairs.push({ layer: "api", action: `Added default responseSchema to ${ep.method} ${ep.path}` });
            }
        });
    }

    // Repair 3: Fix UI components with no id
    if (repaired.uiSchema?.pages) {
        repaired.uiSchema.pages.forEach((page, pi) => {
            page.components?.forEach((comp, ci) => {
                if (!comp.id) {
                    comp.id = `${page.name.toLowerCase()}_${comp.type}_${ci}`;
                    repairs.push({ layer: "ui", action: `Generated id for component on page '${page.name}'` });
                }
            });
        });
    }

    // Repair 4: Add guards for pages with roles
    if (repaired.authSchema && repaired.uiSchema) {
        const existingGuards = new Set(repaired.authSchema.guards?.map((g) => g.route) || []);
        repaired.authSchema.guards = repaired.authSchema.guards || [];
        repaired.uiSchema.pages?.forEach((page) => {
            if (page.roles?.length > 0 && !existingGuards.has(page.route)) {
                repaired.authSchema.guards.push({
                    route: page.route,
                    requiredRole: page.roles[0],
                    redirect: "/login",
                });
                repairs.push({ layer: "auth", action: `Added guard for route '${page.route}'` });
            }
        });
    }

    return { repaired, repairs };
}

// ─────────────────────────────────────────────
// FULL VALIDATION RUN
// ─────────────────────────────────────────────

export function runValidation(stages) {
    const results = {
        intent: stages.intent ? validateIntentSchema(stages.intent) : { valid: false, errors: [{ message: "Missing" }] },
        db: stages.dbSchema ? validateDBSchema(stages.dbSchema) : { valid: false, errors: [{ message: "Missing" }] },
        api: stages.apiSchema ? validateAPISchema(stages.apiSchema) : { valid: false, errors: [{ message: "Missing" }] },
        ui: stages.uiSchema ? validateUISchema(stages.uiSchema) : { valid: false, errors: [{ message: "Missing" }] },
        auth: stages.authSchema ? validateAuthSchema(stages.authSchema) : { valid: false, errors: [{ message: "Missing" }] },
        crossLayer: crossLayerValidation(stages),
    };

    const totalErrors = Object.values(results)
        .flatMap((r) => (Array.isArray(r) ? r : r.errors || []))
        .filter((e) => e);
    const crossLayerErrors = results.crossLayer.filter((i) => i.severity === "error");
    const crossLayerWarnings = results.crossLayer.filter((i) => i.severity === "warning");

    results.summary = {
        totalErrors: totalErrors.length + crossLayerErrors.length,
        totalWarnings: crossLayerWarnings.length,
        allValid: Object.entries(results)
            .filter(([k]) => k !== "crossLayer" && k !== "summary")
            .every(([, v]) => v.valid),
    };

    return results;
}