// ============================================================
// EVALUATION FRAMEWORK
// 10 real product prompts + 10 edge cases
// Tracks: success rate, retries, failure types, latency
// ============================================================

export const EVAL_DATASET = {
    real_products: [
        {
            id: "ep1",
            category: "real",
            label: "CRM Platform",
            prompt: "Build a CRM with login, contacts management, deal pipeline, activity feed, role-based access for admin/manager/sales reps, and a premium plan with Stripe payments. Admins see full analytics dashboard.",
        },
        {
            id: "ep2",
            category: "real",
            label: "E-commerce Store",
            prompt: "Create an e-commerce platform with product catalog, shopping cart, checkout with Stripe, order tracking, seller dashboard, customer accounts, product reviews, and an admin panel for inventory management.",
        },
        {
            id: "ep3",
            category: "real",
            label: "Project Management Tool",
            prompt: "Build a Jira-like project management app with workspaces, projects, tasks, subtasks, sprints, kanban board, Gantt chart, time tracking, team members with role permissions, file attachments, and comment threads.",
        },
        {
            id: "ep4",
            category: "real",
            label: "LMS Platform",
            prompt: "Create a learning management system with courses, video lessons, quizzes, student progress tracking, certificates, instructor dashboards, subscription plans, discussion forums, and assignment submissions.",
        },
        {
            id: "ep5",
            category: "real",
            label: "Healthcare App",
            prompt: "Build a patient management system with appointment booking, doctor profiles, electronic health records, prescription management, billing, insurance claims, HIPAA-compliant messaging, and admin reporting.",
        },
        {
            id: "ep6",
            category: "real",
            label: "SaaS Analytics",
            prompt: "Create an analytics dashboard SaaS with multi-tenant architecture, custom event tracking, funnel analysis, cohort reports, A/B test results, CSV export, API webhooks, and team collaboration with SSO.",
        },
        {
            id: "ep7",
            category: "real",
            label: "Food Delivery App",
            prompt: "Build a food delivery platform with restaurant listings, menu management, real-time order tracking, driver app, customer app, payment processing, ratings and reviews, and restaurant owner dashboard.",
        },
        {
            id: "ep8",
            category: "real",
            label: "HR Management System",
            prompt: "Create an HR system with employee profiles, onboarding workflows, leave management, performance reviews, payroll integration, org chart, job postings, applicant tracking, and compliance reporting.",
        },
        {
            id: "ep9",
            category: "real",
            label: "Social Platform",
            prompt: "Build a professional social network with user profiles, posts and feeds, follow/connect system, direct messaging, groups, job postings, skill endorsements, notifications, and content moderation tools.",
        },
        {
            id: "ep10",
            category: "real",
            label: "Inventory System",
            prompt: "Create an inventory management system with product catalog, barcode scanning, stock alerts, purchase orders, supplier management, warehouse locations, FIFO/LIFO tracking, and financial reporting.",
        },
    ],
    edge_cases: [
        {
            id: "ec1",
            category: "edge_vague",
            label: "Extremely Vague",
            prompt: "Build me an app",
            expectedBehavior: "Should ask clarifying questions and make documented assumptions",
        },
        {
            id: "ec2",
            category: "edge_vague",
            label: "Minimal Info",
            prompt: "I need a platform for my business",
            expectedBehavior: "Should extract minimal intent and request clarification",
        },
        {
            id: "ec3",
            category: "edge_conflicting",
            label: "Conflicting Requirements",
            prompt: "Build an app where all users are admins but also regular users cannot edit anything. Make it free but also charge $99/month for basic features.",
            expectedBehavior: "Should detect conflicts and resolve them with documented decisions",
        },
        {
            id: "ec4",
            category: "edge_conflicting",
            label: "Contradictory Auth",
            prompt: "Build a public app where everything is private. Users should see all data but also not see other users' data. No login required but also role-based access control.",
            expectedBehavior: "Should flag contradictions and choose most sensible resolution",
        },
        {
            id: "ec5",
            category: "edge_incomplete",
            label: "Missing Entity Details",
            prompt: "Build a marketplace for selling things with buyers and sellers",
            expectedBehavior: "Should infer common marketplace patterns and document assumptions",
        },
        {
            id: "ec6",
            category: "edge_incomplete",
            label: "No Auth Mention",
            prompt: "Build a to-do app with tasks, due dates, and categories",
            expectedBehavior: "Should add auth as a reasonable default assumption",
        },
        {
            id: "ec7",
            category: "edge_complex",
            label: "Very Complex Multi-feature",
            prompt: "Build an all-in-one business suite with CRM, ERP, accounting, HR, project management, customer support ticketing, inventory, e-commerce, marketing automation, and business intelligence — all integrated.",
            expectedBehavior: "Should scope appropriately, prioritize features, note complexity",
        },
        {
            id: "ec8",
            category: "edge_domain",
            label: "Niche Domain",
            prompt: "Build a cattle ranch management system with herd tracking, breeding records, health monitoring, feed management, and auction integration.",
            expectedBehavior: "Should correctly model domain-specific entities",
        },
        {
            id: "ec9",
            category: "edge_technical",
            label: "Technical Constraints",
            prompt: "Build a real-time collaborative code editor like VSCode Live Share with WebSocket sync, operational transforms for conflict resolution, and plugin system.",
            expectedBehavior: "Should handle technically specific requirements",
        },
        {
            id: "ec10",
            category: "edge_multilang",
            label: "Non-English Input",
            prompt: "Crea una tienda de comercio electrónico con carrito de compras, pagos con tarjeta de crédito y gestión de inventario.",
            expectedBehavior: "Should handle non-English input and produce English schema",
        },
    ],
};

// ─────────────────────────────────────────────
// METRICS TRACKER
// ─────────────────────────────────────────────

export class MetricsTracker {
    constructor() {
        this.results = [];
    }

    record(evalId, result, validationResult) {
        const entry = {
            evalId,
            timestamp: Date.now(),
            success: result.success,
            latencyMs: result.latencyMs,
            stagesCompleted: Object.keys(result.stages || {}).length,
            retries: result.retries || 0,
            validationErrors: validationResult?.summary?.totalErrors || 0,
            validationWarnings: validationResult?.summary?.totalWarnings || 0,
            consistencyScore: result.stages?.refinement?.consistencyScore || null,
            failureType: result.success ? null : classifyFailure(result.errors?.[0]?.message || ""),
            crossLayerIssues: validationResult?.crossLayer?.length || 0,
        };
        this.results.push(entry);
        return entry;
    }

    getMetrics() {
        const total = this.results.length;
        if (total === 0) return null;

        const successful = this.results.filter((r) => r.success);
        const failed = this.results.filter((r) => !r.success);

        const avgLatency = this.results.reduce((s, r) => s + r.latencyMs, 0) / total;
        const avgConsistency = this.results
            .filter((r) => r.consistencyScore !== null)
            .reduce((s, r) => s + r.consistencyScore, 0) / Math.max(1, this.results.filter((r) => r.consistencyScore !== null).length);

        const failureTypes = {};
        failed.forEach((r) => {
            failureTypes[r.failureType] = (failureTypes[r.failureType] || 0) + 1;
        });

        const byCategory = {};
        this.results.forEach((r) => {
            const cat = r.evalId.startsWith("ep") ? "real_products" : "edge_cases";
            if (!byCategory[cat]) byCategory[cat] = { total: 0, success: 0 };
            byCategory[cat].total++;
            if (r.success) byCategory[cat].success++;
        });

        return {
            total,
            successCount: successful.length,
            failureCount: failed.length,
            successRate: ((successful.length / total) * 100).toFixed(1) + "%",
            avgLatencyMs: Math.round(avgLatency),
            avgLatencySec: (avgLatency / 1000).toFixed(1) + "s",
            avgConsistencyScore: avgConsistency.toFixed(1),
            avgValidationErrors: (this.results.reduce((s, r) => s + r.validationErrors, 0) / total).toFixed(1),
            avgRetries: (this.results.reduce((s, r) => s + r.retries, 0) / total).toFixed(2),
            failureTypes,
            byCategory,
            raw: this.results,
        };
    }
}

function classifyFailure(errorMessage) {
    if (!errorMessage) return "unknown";
    const msg = errorMessage.toLowerCase();
    if (msg.includes("json") || msg.includes("parse")) return "json_parse_error";
    if (msg.includes("timeout") || msg.includes("network")) return "network_error";
    if (msg.includes("rate limit") || msg.includes("429")) return "rate_limit";
    if (msg.includes("validation") || msg.includes("missing")) return "validation_error";
    if (msg.includes("token") || msg.includes("length")) return "token_limit";
    return "generation_error";
}

// ─────────────────────────────────────────────
// COST ESTIMATOR
// Approximate token costs for Claude Sonnet
// ─────────────────────────────────────────────

const COST_PER_1K_INPUT = 0.003; // $0.003 per 1K input tokens
const COST_PER_1K_OUTPUT = 0.015; // $0.015 per 1K output tokens

export function estimateCost(pipelineResult) {
    // Rough estimate: each stage ≈ 2000 input + 3000 output tokens
    const stageCount = Object.keys(pipelineResult.stages || {}).length;
    const estimatedInputTokens = stageCount * 2000;
    const estimatedOutputTokens = stageCount * 3000;
    const estimatedCost =
        (estimatedInputTokens / 1000) * COST_PER_1K_INPUT +
        (estimatedOutputTokens / 1000) * COST_PER_1K_OUTPUT;

    return {
        estimatedInputTokens,
        estimatedOutputTokens,
        estimatedCostUSD: estimatedCost.toFixed(4),
        stageCount,
        note: "Approximate based on typical token usage per stage",
    };
}