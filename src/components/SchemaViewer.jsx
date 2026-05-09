import { useState } from "react";

const TABS = [
    { id: "overview", label: "Overview" },
    { id: "intent", label: "Intent" },
    { id: "design", label: "Design" },
    { id: "db", label: "Database" },
    { id: "api", label: "API" },
    { id: "ui", label: "UI" },
    { id: "auth", label: "Auth" },
    { id: "validation", label: "Validation" },
    { id: "runtime", label: "Runtime" },
    { id: "code", label: "Code Preview" },
];

export default function SchemaViewer({ result }) {
    const [activeTab, setActiveTab] = useState("overview");
    const [copied, setCopied] = useState(null);

    const copyJSON = (key, data) => {
        navigator.clipboard.writeText(JSON.stringify(data, null, 2));
        setCopied(key);
        setTimeout(() => setCopied(null), 2000);
    };

    const s = result.stages || {};

    return (
        <div className="viewer-container">
            <div className="viewer-header">
                <div className="viewer-title-row">
                    <h2 className="viewer-title">
                        {s.intent?.appName || "Generated App"}
                    </h2>
                    <div className="viewer-badges">
                        {result.success && <span className="badge success">✓ Pipeline Success</span>}
                        {result.simulation?.success && <span className="badge success">✓ Executable</span>}
                        {result.simulation?.score != null && (
                            <span className="badge info">Exec Score: {result.simulation.score}/100</span>
                        )}
                        {s.refinement?.consistencyScore != null && (
                            <span className="badge info">Consistency: {s.refinement.consistencyScore}%</span>
                        )}
                        <span className="badge neutral">{Math.round((result.latencyMs || 0) / 1000)}s</span>
                    </div>
                </div>
                <p className="viewer-desc">{s.intent?.description}</p>
                {result.cost && (
                    <div className="cost-row">
                        Est. cost: <strong>${result.cost.estimatedCostUSD}</strong> · {result.cost.stageCount} stages · ~{result.cost.estimatedInputTokens.toLocaleString()} tokens
                    </div>
                )}
            </div>

            <div className="viewer-tabs">
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        className={`viewer-tab ${activeTab === t.id ? "active" : ""}`}
                        onClick={() => setActiveTab(t.id)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            <div className="viewer-body">
                {activeTab === "overview" && <OverviewTab result={result} />}
                {activeTab === "intent" && <JSONTab data={s.intent} label="intent" onCopy={copyJSON} copied={copied} />}
                {activeTab === "design" && <JSONTab data={s.design} label="design" onCopy={copyJSON} copied={copied} />}
                {activeTab === "db" && <DBTab data={s.dbSchema} onCopy={copyJSON} copied={copied} />}
                {activeTab === "api" && <APITab data={s.apiSchema} onCopy={copyJSON} copied={copied} />}
                {activeTab === "ui" && <UITab data={s.uiSchema} onCopy={copyJSON} copied={copied} />}
                {activeTab === "auth" && <JSONTab data={s.authSchema} label="auth" onCopy={copyJSON} copied={copied} />}
                {activeTab === "validation" && <ValidationTab data={result.validation} repairs={result.repairs} />}
                {activeTab === "runtime" && <RuntimeTab data={result.simulation} />}
                {activeTab === "code" && <CodeTab data={result.codePreview} />}
            </div>
        </div>
    );
}

function OverviewTab({ result }) {
    const s = result.stages;
    const intent = s?.intent;
    const design = s?.design;
    const db = s?.dbSchema;
    const api = s?.apiSchema;
    const ui = s?.uiSchema;
    const auth = s?.authSchema;

    const stats = [
        { label: "Entities", value: intent?.entities?.length || 0 },
        { label: "Features", value: intent?.features?.length || 0 },
        { label: "Roles", value: intent?.roles?.length || 0 },
        { label: "DB Tables", value: db?.tables?.length || 0 },
        { label: "API Endpoints", value: api?.endpoints?.length || 0 },
        { label: "Pages", value: ui?.pages?.length || 0 },
        { label: "Auth Guards", value: auth?.guards?.length || 0 },
        { label: "Issues Fixed", value: result.repairs?.length || 0 },
    ];

    return (
        <div className="overview-tab">
            <div className="stats-grid">
                {stats.map((stat) => (
                    <div key={stat.label} className="stat-card">
                        <div className="stat-value">{stat.value}</div>
                        <div className="stat-label">{stat.label}</div>
                    </div>
                ))}
            </div>

            {intent?.assumptions?.length > 0 && (
                <div className="section-card">
                    <h3>Assumptions Made</h3>
                    <ul className="assumption-list">
                        {intent.assumptions.map((a, i) => <li key={i}>{a}</li>)}
                    </ul>
                </div>
            )}

            {intent?.clarifications?.length > 0 && (
                <div className="section-card warning-card">
                    <h3>⚠ Clarifications Needed</h3>
                    <ul className="clarification-list">
                        {intent.clarifications.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                </div>
            )}

            {design?.businessRules?.length > 0 && (
                <div className="section-card">
                    <h3>Business Rules</h3>
                    <ul className="rules-list">
                        {design.businessRules.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                </div>
            )}

            {s?.refinement?.issues?.length > 0 && (
                <div className="section-card">
                    <h3>Refinement Issues Detected & Fixed</h3>
                    {s.refinement.issues.map((issue, i) => (
                        <div key={i} className={`issue-row ${issue.severity}`}>
                            <span className="issue-severity">{issue.severity}</span>
                            <span className="issue-layer">{issue.layer}</span>
                            <span className="issue-desc">{issue.description}</span>
                            {issue.fix && <span className="issue-fix">→ {issue.fix}</span>}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function DBTab({ data, onCopy, copied }) {
    if (!data) return <EmptyState label="DB Schema" />;
    return (
        <div className="db-tab">
            <div className="tab-actions">
                <button className="copy-btn" onClick={() => onCopy("db", data)}>
                    {copied === "db" ? "✓ Copied" : "Copy JSON"}
                </button>
            </div>
            {data.tables?.map((table) => (
                <div key={table.name} className="table-card">
                    <div className="table-header">
                        <span className="table-name">{table.name}</span>
                        {table.description && <span className="table-desc">{table.description}</span>}
                    </div>
                    <table className="cols-table">
                        <thead>
                            <tr>
                                <th>Column</th><th>Type</th><th>Nullable</th><th>Default</th><th>Flags</th>
                            </tr>
                        </thead>
                        <tbody>
                            {table.columns?.map((col) => (
                                <tr key={col.name}>
                                    <td className="col-name">{col.name}</td>
                                    <td className="col-type">{col.type}</td>
                                    <td>{col.nullable ? "yes" : "no"}</td>
                                    <td className="col-default">{col.default || "—"}</td>
                                    <td>
                                        {col.unique && <span className="flag unique">unique</span>}
                                        {col.indexed && <span className="flag index">index</span>}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {table.foreignKeys?.length > 0 && (
                        <div className="fk-row">
                            {table.foreignKeys.map((fk, i) => (
                                <span key={i} className="fk-badge">{fk.column} → {fk.references}</span>
                            ))}
                        </div>
                    )}
                </div>
            ))}
            {data.migrations?.length > 0 && (
                <div className="migrations-block">
                    <h3>Migrations</h3>
                    <pre className="code-block">{data.migrations.join("\n\n")}</pre>
                </div>
            )}
        </div>
    );
}

function APITab({ data, onCopy, copied }) {
    const [expanded, setExpanded] = useState(null);
    if (!data) return <EmptyState label="API Schema" />;

    const methodColors = { GET: "get", POST: "post", PUT: "put", PATCH: "patch", DELETE: "delete" };

    return (
        <div className="api-tab">
            <div className="tab-actions">
                <span className="base-url">Base: {data.baseUrl}</span>
                <button className="copy-btn" onClick={() => onCopy("api", data)}>
                    {copied === "api" ? "✓ Copied" : "Copy JSON"}
                </button>
            </div>
            {data.endpoints?.map((ep, i) => (
                <div key={i} className="endpoint-card" onClick={() => setExpanded(expanded === i ? null : i)}>
                    <div className="endpoint-row">
                        <span className={`method-badge ${methodColors[ep.method] || "get"}`}>{ep.method}</span>
                        <span className="endpoint-path">{ep.path}</span>
                        <span className="endpoint-desc">{ep.description}</span>
                        <div className="endpoint-roles">
                            {ep.roles?.map((r) => <span key={r} className="role-chip">{r}</span>)}
                        </div>
                        <span className="expand-icon">{expanded === i ? "▲" : "▼"}</span>
                    </div>
                    {expanded === i && (
                        <div className="endpoint-detail">
                            {ep.requestBody && (
                                <div className="detail-section">
                                    <div className="detail-label">Request Body</div>
                                    <pre className="code-block small">{JSON.stringify(ep.requestBody, null, 2)}</pre>
                                </div>
                            )}
                            {ep.responseSchema && (
                                <div className="detail-section">
                                    <div className="detail-label">Response Schema</div>
                                    <pre className="code-block small">{JSON.stringify(ep.responseSchema, null, 2)}</pre>
                                </div>
                            )}
                            {ep.errorCodes?.length > 0 && (
                                <div className="detail-section">
                                    <div className="detail-label">Error Codes</div>
                                    {ep.errorCodes.map((e, j) => (
                                        <span key={j} className="error-code-chip">{e.code}: {e.reason}</span>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

function UITab({ data, onCopy, copied }) {
    if (!data) return <EmptyState label="UI Schema" />;
    return (
        <div className="ui-tab">
            <div className="tab-actions">
                <button className="copy-btn" onClick={() => onCopy("ui", data)}>
                    {copied === "ui" ? "✓ Copied" : "Copy JSON"}
                </button>
            </div>
            <div className="ui-meta">
                <span>Layout: <strong>{data.layout?.type}</strong></span>
                <span>Theme: <strong>{data.theme?.mode}</strong></span>
                <span>Primary: <strong>{data.theme?.primaryColor}</strong></span>
            </div>
            {data.pages?.map((page) => (
                <div key={page.name} className="page-card">
                    <div className="page-header">
                        <span className="page-route">{page.route}</span>
                        <span className="page-name">{page.name}</span>
                        <div className="page-roles">
                            {page.roles?.map((r) => <span key={r} className="role-chip">{r}</span>)}
                        </div>
                    </div>
                    <div className="components-grid">
                        {page.components?.map((comp) => (
                            <div key={comp.id} className="comp-card">
                                <div className="comp-type-badge">{comp.type}</div>
                                <div className="comp-label">{comp.label || comp.id}</div>
                                {comp.bindsTo && <div className="comp-binding">→ {comp.bindsTo}</div>}
                                {comp.fields?.length > 0 && (
                                    <div className="comp-fields">
                                        {comp.fields.map((f) => (
                                            <span key={f.name} className="field-chip">{f.name}</span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

function ValidationTab({ data, repairs }) {
    if (!data) return <EmptyState label="Validation" />;
    const layers = ["intent", "db", "api", "ui", "auth"];

    return (
        <div className="validation-tab">
            <div className="validation-summary">
                <div className={`summary-badge ${data.summary?.allValid ? "success" : "error"}`}>
                    {data.summary?.allValid ? "✓ All schemas valid" : `✗ ${data.summary?.totalErrors} errors`}
                </div>
                <span>{data.summary?.totalWarnings} warnings</span>
                <span>{data.crossLayer?.length} cross-layer issues</span>
            </div>

            {layers.map((layer) => {
                const layerData = data[layer];
                if (!layerData) return null;
                return (
                    <div key={layer} className={`layer-result ${layerData.valid ? "valid" : "invalid"}`}>
                        <div className="layer-header">
                            <span className={`layer-badge ${layerData.valid ? "valid" : "invalid"}`}>
                                {layerData.valid ? "✓" : "✗"} {layer.toUpperCase()}
                            </span>
                        </div>
                        {layerData.errors?.length > 0 && (
                            <ul className="error-list">
                                {layerData.errors.map((e, i) => (
                                    <li key={i} className="error-item">
                                        {e.field && <code>{e.field}</code>} {e.message}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                );
            })}

            {data.crossLayer?.length > 0 && (
                <div className="section-card">
                    <h3>Cross-Layer Issues</h3>
                    {data.crossLayer.map((issue, i) => (
                        <div key={i} className={`issue-row ${issue.severity}`}>
                            <span className="issue-severity">{issue.severity}</span>
                            <span className="issue-layer">{issue.layer}</span>
                            <span className="issue-desc">{issue.description}</span>
                        </div>
                    ))}
                </div>
            )}

            {repairs?.length > 0 && (
                <div className="section-card">
                    <h3>Auto-Repairs Applied ({repairs.length})</h3>
                    {repairs.map((r, i) => (
                        <div key={i} className="repair-row">
                            <span className="repair-layer">{r.layer}</span>
                            <span>{r.action}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

function RuntimeTab({ data }) {
    if (!data) return <EmptyState label="Runtime Simulation" />;

    return (
        <div className="runtime-tab">
            <div className={`runtime-banner ${data.success ? "success" : "error"}`}>
                <span className="runtime-score">{data.score}/100</span>
                <span>{data.executability}</span>
            </div>

            <div className="runtime-sections">
                {[
                    { key: "db", label: "Database Runtime", itemKey: "tablesCreated", itemLabel: "Tables Created" },
                    { key: "api", label: "API Runtime", itemKey: "routesRegistered", itemLabel: "Routes Registered" },
                    { key: "ui", label: "UI Runtime", itemKey: "componentsGenerated", itemLabel: "Pages Generated" },
                ].map(({ key, label, itemKey, itemLabel }) => {
                    const section = data[key];
                    if (!section) return null;
                    return (
                        <div key={key} className="runtime-section">
                            <div className="runtime-section-header">
                                <span className={`runtime-dot ${section.success ? "ok" : "fail"}`} />
                                <strong>{label}</strong>
                                <span className="runtime-summary">{section.summary}</span>
                            </div>
                            {section.errors?.length > 0 && (
                                <ul className="error-list">
                                    {section.errors.map((e, i) => <li key={i} className="error-item">{e}</li>)}
                                </ul>
                            )}
                            {section.warnings?.length > 0 && (
                                <ul className="warning-list">
                                    {section.warnings.map((w, i) => <li key={i} className="warning-item">{w}</li>)}
                                </ul>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function CodeTab({ data }) {
    if (!data) return <EmptyState label="Code Preview" />;
    const [copied, setCopied] = useState(null);

    const copy = (key, text) => {
        navigator.clipboard.writeText(text);
        setCopied(key);
        setTimeout(() => setCopied(null), 2000);
    };

    return (
        <div className="code-tab">
            <p className="code-desc">
                Auto-generated code snippets from the schema. These prove the output can directly power real application code.
            </p>
            {data.sql && (
                <div className="code-block-wrap">
                    <div className="code-block-header">
                        <span>PostgreSQL Migration</span>
                        <button className="copy-btn small" onClick={() => copy("sql", data.sql)}>
                            {copied === "sql" ? "✓" : "Copy"}
                        </button>
                    </div>
                    <pre className="code-block">{data.sql}</pre>
                </div>
            )}
            {data.express && (
                <div className="code-block-wrap">
                    <div className="code-block-header">
                        <span>Express.js Route</span>
                        <button className="copy-btn small" onClick={() => copy("express", data.express)}>
                            {copied === "express" ? "✓" : "Copy"}
                        </button>
                    </div>
                    <pre className="code-block">{data.express}</pre>
                </div>
            )}
            {data.react && (
                <div className="code-block-wrap">
                    <div className="code-block-header">
                        <span>React Component</span>
                        <button className="copy-btn small" onClick={() => copy("react", data.react)}>
                            {copied === "react" ? "✓" : "Copy"}
                        </button>
                    </div>
                    <pre className="code-block">{data.react}</pre>
                </div>
            )}
        </div>
    );
}

function JSONTab({ data, label, onCopy, copied }) {
    if (!data) return <EmptyState label={label} />;
    return (
        <div className="json-tab">
            <div className="tab-actions">
                <button className="copy-btn" onClick={() => onCopy(label, data)}>
                    {copied === label ? "✓ Copied" : "Copy JSON"}
                </button>
            </div>
            <pre className="code-block json">{JSON.stringify(data, null, 2)}</pre>
        </div>
    );
}

function EmptyState({ label }) {
    return (
        <div className="empty-state">
            <div className="empty-icon">◎</div>
            <p>{label} — not yet generated</p>
        </div>
    );
}