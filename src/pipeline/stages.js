// ============================================================
// APPCOMPILER — Multi-Stage AI Pipeline
// Stable Demo Version
// ============================================================

const MAX_TOKENS = 8000;

// ============================================================
// MOCK AI ENGINE
// ============================================================

async function callClaude(systemPrompt, userContent) {

    // --------------------------------------------------------
    // INTENT EXTRACTION
    // --------------------------------------------------------
    if (systemPrompt.includes("intent extraction")) {
        return JSON.stringify({
            appName: "CRMPro",
            description: "AI-powered CRM platform",
            entities: [
                "User",
                "Contact",
                "Deal",
                "Subscription"
            ],
            features: [
                {
                    name: "Authentication",
                    description: "User login and registration",
                    priority: "must"
                },
                {
                    name: "Contacts Management",
                    description: "Manage customer contacts",
                    priority: "must"
                },
                {
                    name: "Sales Pipeline",
                    description: "Track deals and opportunities",
                    priority: "must"
                },
                {
                    name: "Analytics Dashboard",
                    description: "Admin analytics and reporting",
                    priority: "must"
                }
            ],
            roles: [
                {
                    name: "admin",
                    permissions: ["all"]
                },
                {
                    name: "manager",
                    permissions: ["manage_team"]
                },
                {
                    name: "sales_rep",
                    permissions: ["manage_contacts"]
                }
            ],
            integrations: ["Stripe"],
            assumptions: [],
            clarifications: []
        });
    }

    // --------------------------------------------------------
    // SYSTEM DESIGN
    // --------------------------------------------------------
    if (systemPrompt.includes("software architect")) {
        return JSON.stringify({
            architecture: "fullstack",

            techStack: {
                frontend: "React",
                backend: "Node.js + Express",
                database: "PostgreSQL",
                auth: "JWT"
            },

            dataFlow: [
                {
                    from: "Frontend",
                    to: "Backend API",
                    action: "HTTP Requests"
                },
                {
                    from: "Backend API",
                    to: "PostgreSQL",
                    action: "CRUD Operations"
                }
            ],

            pageMap: [
                {
                    route: "/login",
                    name: "Login",
                    roles: ["public"],
                    components: ["LoginForm"]
                },
                {
                    route: "/dashboard",
                    name: "Dashboard",
                    roles: ["admin", "manager"],
                    components: ["Analytics", "Charts"]
                },
                {
                    route: "/contacts",
                    name: "Contacts",
                    roles: ["admin", "manager", "sales_rep"],
                    components: ["ContactsTable"]
                }
            ],

            authStrategy: {
                type: "jwt",
                provider: "internal",
                mfa: false
            },

            businessRules: [
                "Admins can manage all users",
                "Managers can manage teams",
                "Sales reps can manage contacts"
            ],

            premiumFeatures: [
                "Advanced Analytics"
            ]
        });
    }

    // --------------------------------------------------------
    // DATABASE SCHEMA
    // --------------------------------------------------------
    if (systemPrompt.includes("database architect")) {
        return JSON.stringify({
            tables: [
                {
                    name: "users",
                    description: "Application users",

                    columns: [
                        {
                            name: "id",
                            type: "UUID",
                            nullable: false,
                            default: "gen_random_uuid()",
                            unique: true,
                            indexed: true
                        },
                        {
                            name: "email",
                            type: "TEXT",
                            nullable: false,
                            default: null,
                            unique: true,
                            indexed: true
                        },
                        {
                            name: "password",
                            type: "TEXT",
                            nullable: false,
                            default: null,
                            unique: false,
                            indexed: false
                        },
                        {
                            name: "role",
                            type: "TEXT",
                            nullable: false,
                            default: "'sales_rep'",
                            unique: false,
                            indexed: true
                        },
                        {
                            name: "created_at",
                            type: "TIMESTAMPTZ",
                            nullable: false,
                            default: "NOW()",
                            unique: false,
                            indexed: false
                        },
                        {
                            name: "updated_at",
                            type: "TIMESTAMPTZ",
                            nullable: false,
                            default: "NOW()",
                            unique: false,
                            indexed: false
                        }
                    ],

                    primaryKey: "id",

                    foreignKeys: [],

                    indexes: ["email", "role"]
                }
            ],

            enums: [],

            migrations: [
                "CREATE TABLE users (...);"
            ]
        });
    }

    // --------------------------------------------------------
    // API SCHEMA
    // --------------------------------------------------------
    if (systemPrompt.includes("API architect")) {
        return JSON.stringify({
            baseUrl: "/api/v1",

            endpoints: [
                {
                    path: "/auth/login",
                    method: "POST",
                    description: "Login user",

                    roles: ["public"],

                    requestBody: {
                        type: "object",
                        properties: {
                            email: {
                                type: "string"
                            },
                            password: {
                                type: "string"
                            }
                        }
                    },

                    responseSchema: {
                        type: "object",
                        properties: {
                            token: {
                                type: "string"
                            }
                        }
                    },

                    queryParams: [],

                    errorCodes: [
                        {
                            code: 401,
                            reason: "Invalid credentials"
                        }
                    ]
                },

                {
                    path: "/contacts",
                    method: "GET",
                    description: "Fetch contacts",

                    roles: ["admin", "manager", "sales_rep"],

                    requestBody: null,

                    responseSchema: {
                        type: "object",
                        properties: {
                            contacts: {
                                type: "array"
                            }
                        }
                    },

                    queryParams: [],

                    errorCodes: []
                }
            ],

            middleware: [
                "authMiddleware",
                "rateLimiter"
            ],

            rateLimiting: {
                enabled: true,
                requestsPerMinute: 60
            }
        });
    }

    // --------------------------------------------------------
    // UI SCHEMA
    // --------------------------------------------------------
    if (systemPrompt.includes("UI architect")) {
        return JSON.stringify({
            theme: {
                primaryColor: "#6366f1",
                mode: "dark"
            },

            layout: {
                type: "sidebar",
                sidebarItems: [
                    "Dashboard",
                    "Contacts",
                    "Analytics"
                ]
            },

            pages: [
                {
                    name: "Login",
                    route: "/login",
                    roles: ["public"],

                    components: [
                        {
                            id: "login_form",

                            type: "form",

                            label: "Login Form",

                            bindsTo: "/auth/login",

                            fields: [
                                {
                                    name: "email",
                                    type: "email",
                                    required: true,
                                    validation: "required"
                                },
                                {
                                    name: "password",
                                    type: "password",
                                    required: true,
                                    validation: "required"
                                }
                            ],

                            actions: [
                                {
                                    label: "Login",
                                    type: "submit",
                                    target: "/dashboard"
                                }
                            ]
                        }
                    ]
                },

                {
                    name: "Dashboard",
                    route: "/dashboard",
                    roles: ["admin", "manager"],

                    components: [
                        {
                            id: "dashboard_cards",
                            type: "card",
                            label: "Analytics",
                            bindsTo: "/contacts",
                            fields: [],
                            actions: []
                        }
                    ]
                }
            ],

            globalComponents: [
                "Navbar",
                "Sidebar",
                "Toast",
                "LoadingSpinner"
            ]
        });
    }

    // --------------------------------------------------------
    // AUTH SCHEMA
    // --------------------------------------------------------
    if (systemPrompt.includes("auth system architect")) {
        return JSON.stringify({
            authFlow: {
                type: "jwt",
                accessTokenTTL: "15m",
                refreshTokenTTL: "7d"
            },

            roles: [
                {
                    name: "admin",
                    inherits: null,

                    permissions: [
                        {
                            resource: "*",
                            actions: ["create", "read", "update", "delete"]
                        }
                    ]
                },

                {
                    name: "manager",
                    inherits: "sales_rep",

                    permissions: [
                        {
                            resource: "contacts",
                            actions: ["create", "read", "update"]
                        }
                    ]
                },

                {
                    name: "sales_rep",
                    inherits: null,

                    permissions: [
                        {
                            resource: "contacts",
                            actions: ["read"]
                        }
                    ]
                }
            ],

            guards: [
                {
                    route: "/dashboard",
                    requiredRole: "manager",
                    redirect: "/login"
                }
            ],

            premiumGating: [
                {
                    feature: "Advanced Analytics",
                    requiredPlan: "pro",
                    fallback: "Upgrade Required"
                }
            ]
        });
    }

    // --------------------------------------------------------
    // REFINEMENT
    // --------------------------------------------------------
    if (systemPrompt.includes("schema consistency validator")) {
        return JSON.stringify({
            issues: [],

            corrected: {},

            consistencyScore: 95
        });
    }

    // --------------------------------------------------------
    // FALLBACK
    // --------------------------------------------------------
    return JSON.stringify({
        success: true
    });
}

// ============================================================
// JSON EXTRACTOR
// ============================================================

function extractJSON(raw) {

    let cleaned = raw
        .replace(/```json\s*/gi, "")
        .replace(/```\s*/g, "")
        .trim();

    const start = cleaned.search(/[\[{]/);

    if (start === -1) {
        throw new Error("No JSON object found");
    }

    cleaned = cleaned.slice(start);

    const stack = [];

    let end = -1;

    for (let i = 0; i < cleaned.length; i++) {

        const c = cleaned[i];

        if (c === "{" || c === "[") {
            stack.push(c);
        }

        else if (c === "}" || c === "]") {
            stack.pop();

            if (stack.length === 0) {
                end = i;
                break;
            }
        }
    }

    if (end === -1) {
        throw new Error("Unbalanced JSON");
    }

    return JSON.parse(cleaned.slice(0, end + 1));
}

// ============================================================
// STAGES
// ============================================================

export async function stageIntentExtraction(userPrompt) {

    const raw = await callClaude(
        "intent extraction",
        userPrompt
    );

    return extractJSON(raw);
}

export async function stageSystemDesign(intent) {

    const raw = await callClaude(
        "software architect",
        JSON.stringify(intent)
    );

    return extractJSON(raw);
}

export async function stageDBSchema(intent, design) {

    const raw = await callClaude(
        "database architect",
        JSON.stringify({
            intent,
            design
        })
    );

    return extractJSON(raw);
}

export async function stageAPISchema(intent, design, dbSchema) {

    const raw = await callClaude(
        "API architect",
        JSON.stringify({
            intent,
            design,
            dbSchema
        })
    );

    return extractJSON(raw);
}

export async function stageUISchema(intent, design, apiSchema) {

    const raw = await callClaude(
        "UI architect",
        JSON.stringify({
            intent,
            design,
            apiSchema
        })
    );

    return extractJSON(raw);
}

export async function stageAuthSchema(intent, design) {

    const raw = await callClaude(
        "auth system architect",
        JSON.stringify({
            intent,
            design
        })
    );

    return extractJSON(raw);
}

export async function stageRefinement(allSchemas) {

    const raw = await callClaude(
        "schema consistency validator",
        JSON.stringify(allSchemas)
    );

    return extractJSON(raw);
}

// ============================================================
// MASTER PIPELINE
// ============================================================

export async function runPipeline(userPrompt, onProgress) {

    const progress = (stage, status, data = null) => {

        if (onProgress) {
            onProgress({
                stage,
                status,
                data,
                timestamp: Date.now()
            });
        }
    };

    const result = {
        input: userPrompt,
        stages: {},
        errors: [],
        startTime: Date.now()
    };

    try {

        // ----------------------------------------------------
        // STAGE 1
        // ----------------------------------------------------

        progress("intent", "running");

        result.stages.intent =
            await stageIntentExtraction(userPrompt);

        progress(
            "intent",
            "done",
            result.stages.intent
        );

        // ----------------------------------------------------
        // STAGE 2
        // ----------------------------------------------------

        progress("design", "running");

        result.stages.design =
            await stageSystemDesign(result.stages.intent);

        progress(
            "design",
            "done",
            result.stages.design
        );

        // ----------------------------------------------------
        // STAGE 3
        // ----------------------------------------------------

        progress("schemas", "running");

        const dbSchema =
            await stageDBSchema(
                result.stages.intent,
                result.stages.design
            );

        const apiSchema =
            await stageAPISchema(
                result.stages.intent,
                result.stages.design,
                dbSchema
            );

        const uiSchema =
            await stageUISchema(
                result.stages.intent,
                result.stages.design,
                apiSchema
            );

        const authSchema =
            await stageAuthSchema(
                result.stages.intent,
                result.stages.design
            );

        result.stages.dbSchema = dbSchema;
        result.stages.apiSchema = apiSchema;
        result.stages.uiSchema = uiSchema;
        result.stages.authSchema = authSchema;

        progress("schemas", "done");

        // ----------------------------------------------------
        // STAGE 4
        // ----------------------------------------------------

        progress("refinement", "running");

        const refined =
            await stageRefinement({
                dbSchema,
                apiSchema,
                uiSchema,
                authSchema
            });

        result.stages.refinement = refined;

        progress(
            "refinement",
            "done",
            refined
        );

        // ----------------------------------------------------
        // SUCCESS
        // ----------------------------------------------------

        result.success = true;

    } catch (err) {

        result.success = false;

        result.errors.push({
            message: err.message,
            stack: err.stack
        });

        progress(
            "error",
            "failed",
            {
                error: err.message
            }
        );
    }

    result.endTime = Date.now();

    result.latencyMs =
        result.endTime - result.startTime;

    return result;
}