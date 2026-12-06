/**
 * Centralized Environment Configuration for BambiSleep Chat
 * Standardizes environment variable access across the entire codebase
 */

const dotenv = require("dotenv");
const path = require("path");

// Load environment variables
dotenv.config();

/**
 * Environment Mode Detection
 */
const NODE_ENV = process.env.NODE_ENV || "development";
const isProduction = NODE_ENV === "production";
const isDevelopment = NODE_ENV === "development";
const isTest = NODE_ENV === "test";

/**
 * Server Configuration
 */
const SERVER = {
  PORT: parseInt(process.env.PORT) || 6969,
  VITE_PORT: parseInt(process.env.VITE_PORT) || 5173,
  HOST: process.env.SERVER_HOST || "localhost",
  NODE_ENV,
  isProduction,
  isDevelopment,
  isTest,

  // Where SQLite data lives; override with DATA_DIR when the service user
  // can't write inside the project directory (e.g. shared hosting)
  DATA_DIR: process.env.DATA_DIR || path.join(__dirname, "..", "data"),

  // Computed URLs
  get URL() {
    return `http://${this.HOST}:${this.PORT}`;
  },

  get VITE_URL() {
    return `http://${this.HOST}:${this.VITE_PORT}`;
  },
};

/**
 * Model API Gateway Configuration
 * Single authenticated HTTPS gateway fronting Ollama (chat), OpenVoice
 * (TTS/voice cloning) and Whisper (transcription).
 * The API key is server-only: never expose it to the browser, logs, or git.
 */
const MODEL_API = {
  BASE_URL: (process.env.MODEL_API_BASE_URL || "https://204.12.253.35").replace(
    /\/+$/,
    "",
  ),
  KEY: process.env.MODEL_API_KEY || "",

  // Value for the Authorization header on gateway requests (null when unset)
  get AUTH_HEADER() {
    return this.KEY ? `Bearer ${this.KEY}` : null;
  },

  get HOST() {
    try {
      return new URL(this.BASE_URL).hostname;
    } catch {
      return null;
    }
  },

  get PORT() {
    try {
      const url = new URL(this.BASE_URL);
      return parseInt(url.port) || (url.protocol === "https:" ? 443 : 80);
    } catch {
      return null;
    }
  },

  get isConfigured() {
    return !!(this.BASE_URL && this.KEY);
  },
};

/**
 * Ollama AI Configuration
 * Chat service reached through the authenticated model API gateway
 */
const OLLAMA = {
  get HOST() {
    return MODEL_API.HOST;
  },
  get PORT() {
    return MODEL_API.PORT;
  },

  // Model Configuration
  MODEL: process.env.OLLAMA_MODEL || "defiant-fable:dark-roast",
  MAX_SEARCH_ATTEMPTS: parseInt(process.env.OLLAMA_MAX_SEARCH_ATTEMPTS) || 3,

  // Timeouts (milliseconds)
  MODEL_LOAD_TIMEOUT: parseInt(process.env.OLLAMA_MODEL_LOAD_TIMEOUT) || 120000,
  API_CALL_TIMEOUT: parseInt(process.env.OLLAMA_API_CALL_TIMEOUT) || 600000,
  REST_API_TIMEOUT: parseInt(process.env.OLLAMA_REST_API_TIMEOUT) || 15000,
  SESSION_TIMEOUT_MINUTES: parseInt(process.env.SESSION_TIMEOUT_MINUTES) || 30,

  // Context Window
  MAX_CONTEXT_TOKENS: parseInt(process.env.MAX_CONTEXT_TOKENS) || 6144,
  MAX_COMPLETION_TOKENS: parseInt(process.env.MAX_COMPLETION_TOKENS) || 2048,

  // Derived values
  get URL() {
    return MODEL_API.BASE_URL;
  },

  get AUTH_HEADER() {
    return MODEL_API.AUTH_HEADER;
  },

  get isConfigured() {
    return MODEL_API.isConfigured;
  },
};

/**
 * OpenVoice V1 TTS Configuration
 * Voice service reached through the authenticated model API gateway. Every
 * TTS request is voice-cloned from REFERENCE_PATH (the default "bambi" voice).
 */
const OPENVOICE = {
  get HOST() {
    return MODEL_API.HOST;
  },
  get PORT() {
    return MODEL_API.PORT;
  },

  get API_KEY() {
    return MODEL_API.KEY;
  },
  HEALTH_PATH: process.env.OPENVOICE_HEALTH_PATH || "/health/voice",
  TIMEOUT: parseInt(process.env.TTS_TIMEOUT) || 300000,

  // Default voice: the reference sample cloned for every TTS request
  DEFAULT_VOICE: "bambi",
  REFERENCE_PATH: path.resolve(
    __dirname,
    "..",
    process.env.OPENVOICE_REFERENCE_PATH || "public/bambi-reference.wav",
  ),

  // Derived values
  get URL() {
    return MODEL_API.BASE_URL;
  },

  get API_URL() {
    return `${MODEL_API.BASE_URL}/v1/audio/speech`;
  },

  // Voice cloning endpoint: multipart `text` + `reference` (+ `speed`)
  get CLONE_URL() {
    return `${MODEL_API.BASE_URL}/v1/audio/clone`;
  },

  get AUTH_HEADER() {
    return MODEL_API.AUTH_HEADER;
  },

  get isConfigured() {
    return MODEL_API.isConfigured;
  },
};

/**
 * Transcription (Speech-to-Text) Configuration
 * Whisper service reached through the authenticated model API gateway
 */
const TRANSCRIPTION = {
  get HOST() {
    return MODEL_API.HOST;
  },
  get PORT() {
    return MODEL_API.PORT;
  },
  TIMEOUT: parseInt(process.env.TRANSCRIPTION_TIMEOUT) || 60000,

  // Derived values
  get URL() {
    return MODEL_API.BASE_URL;
  },

  get API_URL() {
    return `${MODEL_API.BASE_URL}/v1/audio/transcriptions`;
  },

  // Live health-check endpoint for the transcription service
  get HEALTH_URL() {
    return `${MODEL_API.BASE_URL}/health/transcription`;
  },

  get AUTH_HEADER() {
    return MODEL_API.AUTH_HEADER;
  },

  get isConfigured() {
    return MODEL_API.isConfigured;
  },
};

/**
 * Patreon Configuration
 * OAuth2 and membership tier management
 */
const PATREON = {
  CLIENT_ID: process.env.PATREON_CLIENT_ID || "",
  CLIENT_SECRET: process.env.PATREON_CLIENT_SECRET || "",
  CREATOR_ACCESS_TOKEN: process.env.PATREON_CREATOR_ACCESS_TOKEN || "",
  CREATOR_REFRESH_TOKEN: process.env.PATREON_CREATOR_REFRESH_TOKEN || "",
  REDIRECT_URI:
    process.env.PATREON_REDIRECT_URI ||
    `http://localhost:${SERVER.PORT}/auth/patreon/callback`,

  // Campaign configuration
  CAMPAIGN_ID: process.env.PATREON_CAMPAIGN_ID || "",

  // Tier configuration
  MIN_TIER_CENTS: parseInt(process.env.PATREON_MIN_TIER_CENTS) || 100,
  TIER_NAME: process.env.PATREON_TIER_NAME || "Good Girl",

  // How often to re-verify each logged-in user's Patreon membership against
  // the Patreon API and refresh their cached tier (default: every 6 hours).
  // Set to 0 to disable the periodic recheck entirely.
  MEMBERSHIP_RECHECK_INTERVAL_MS:
    parseInt(process.env.PATREON_MEMBERSHIP_RECHECK_INTERVAL_MS) ||
    6 * 60 * 60 * 1000,

  // Patreon API URLs
  API_URL: "https://www.patreon.com/api/oauth2/v2",
  AUTH_URL: "https://www.patreon.com/oauth2/authorize",
  TOKEN_URL: "https://www.patreon.com/api/oauth2/token",

  // Tier IDs (configure these with your actual Patreon tier IDs)
  TIERS: {
    GOOD_GIRL: process.env.PATREON_TIER_GOOD_GIRL || "",
    PINK_POODLE: process.env.PATREON_TIER_PINK_POODLE || "",
    AIRHEAD_BARBIE: process.env.PATREON_TIER_AIRHEAD_BARBIE || "",
  },

  // Feature access mapping
  FEATURES: {
    FREE: ["chat"],
    GOOD_GIRL: ["chat", "tts", "triggers", "spiral"],
    PINK_POODLE: [
      "chat",
      "tts",
      "triggers",
      "spiral",
      "collar",
      "devices",
      "brainwave",
      "buttplug",
    ],
    AIRHEAD_BARBIE: [
      "chat",
      "tts",
      "triggers",
      "spiral",
      "collar",
      "devices",
      "brainwave",
      "buttplug",
      "admin",
    ],
  },

  // OAuth scopes
  SCOPES: "identity identity[email] campaigns campaigns.members",

  // Derived values
  get isConfigured() {
    return !!(this.CLIENT_ID && this.CLIENT_SECRET && this.REDIRECT_URI);
  },

  get isFullyConfigured() {
    return !!(
      this.CLIENT_ID &&
      this.CLIENT_SECRET &&
      this.REDIRECT_URI &&
      this.CAMPAIGN_ID &&
      this.TIERS.GOOD_GIRL &&
      this.TIERS.PINK_POODLE &&
      this.TIERS.AIRHEAD_BARBIE
    );
  },

  get getAuthUrl() {
    return (state) => {
      const params = new URLSearchParams({
        response_type: "code",
        client_id: this.CLIENT_ID,
        redirect_uri: this.REDIRECT_URI,
        scope: this.SCOPES,
        state: state,
      });
      return `${this.AUTH_URL}?${params.toString()}`;
    };
  },
};

/**
 * Chat Configuration
 */
const CHAT = {
  MAX_MESSAGE_LENGTH: parseInt(process.env.MAX_MESSAGE_LENGTH) || 500,
  HISTORY_LIMIT: parseInt(process.env.CHAT_HISTORY_LIMIT) || 100,
};

/**
 * Debug & Logging Configuration
 */
const DEBUG = {
  MODE: process.env.DEBUG_MODE === "true",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
};

/**
 * Testing Configuration
 */
const TEST = {
  CI: process.env.CI === "true",
  SERVER_TIMEOUT: parseInt(process.env.TEST_SERVER_TIMEOUT) || 10000,
};

/**
 * Security Configuration
 */
const SECURITY = {
  HTTPS_REDIRECT: process.env.HTTPS_REDIRECT === "true",
  SSL_CERT_PATH: process.env.SSL_CERT_PATH || "",
  SSL_KEY_PATH: process.env.SSL_KEY_PATH || "",
  CORS_ORIGIN: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((o) => o.trim())
    : [
        `http://${SERVER.HOST}:${SERVER.VITE_PORT}`,
        `http://${SERVER.HOST}:${SERVER.PORT}`,
      ],
};

/**
 * External Services & URLs
 * Official documentation and resource URLs
 */
const EXTERNAL = {
  BAMBISLEEP_WIKI: "https://bambisleep.info",
  BAMBISLEEP_TRIGGERS: "https://bambisleep.info/Triggers",
  OPENVOICE_DOCS: "https://github.com/myshell-ai/OpenVoice",
  SOCKETIO_CDN: "https://cdn.socket.io/4.7.5/socket.io.min.js",
  MARKDOWN_CDN:
    "https://cdn.jsdelivr.net/npm/markdown-it@13.0.1/dist/markdown-it.min.js",
};

/**
 * Validation Helper
 * Checks if required services are properly configured
 */
const validation = {
  validateModelApi() {
    const missing = [];
    if (!MODEL_API.BASE_URL) missing.push("MODEL_API_BASE_URL");
    if (!MODEL_API.KEY) missing.push("MODEL_API_KEY");

    return {
      valid: missing.length === 0,
      missing,
      configured: MODEL_API.isConfigured,
    };
  },

  validateOllama() {
    const result = this.validateModelApi();
    return { ...result, configured: OLLAMA.isConfigured };
  },

  validateOpenVoice() {
    const result = this.validateModelApi();
    return { ...result, configured: OPENVOICE.isConfigured };
  },

  validatePatreon() {
    const missing = [];
    if (!PATREON.CLIENT_ID) missing.push("PATREON_CLIENT_ID");
    if (!PATREON.CLIENT_SECRET) missing.push("PATREON_CLIENT_SECRET");
    if (!PATREON.REDIRECT_URI) missing.push("PATREON_REDIRECT_URI");

    return {
      valid: missing.length === 0,
      missing,
      configured: PATREON.isConfigured,
    };
  },

  validateTranscription() {
    const result = this.validateModelApi();
    return { ...result, configured: TRANSCRIPTION.isConfigured };
  },

  validateAll() {
    return {
      modelApi: this.validateModelApi(),
      ollama: this.validateOllama(),
      openvoice: this.validateOpenVoice(),
      patreon: this.validatePatreon(),
      transcription: this.validateTranscription(),
      server: {
        valid: true,
        configured: true,
      },
    };
  },
};

/**
 * Configuration Summary
 * Returns a safe summary of the configuration (no sensitive data)
 */
function getSummary() {
  return {
    environment: NODE_ENV,
    server: {
      port: SERVER.PORT,
      vitePort: SERVER.VITE_PORT,
    },
    services: {
      modelApi: {
        configured: MODEL_API.isConfigured,
        baseUrl: MODEL_API.BASE_URL,
        hasKey: !!MODEL_API.KEY,
      },
      ollama: {
        configured: OLLAMA.isConfigured,
        url: OLLAMA.URL || "not-configured",
      },
      openvoice: {
        configured: OPENVOICE.isConfigured,
        url: OPENVOICE.URL || "not-configured",
        defaultVoice: OPENVOICE.DEFAULT_VOICE,
      },
      transcription: {
        configured: TRANSCRIPTION.isConfigured,
        url: TRANSCRIPTION.URL || "not-configured",
      },
      patreon: {
        configured: PATREON.isConfigured,
        redirectUri: PATREON.REDIRECT_URI || "not-configured",
      },
    },
    debug: DEBUG.MODE,
    test: TEST.CI,
  };
}

/**
 * Print Configuration Summary
 * Logs configuration to console in a readable format
 */
function printSummary() {
  console.log("\n🔧 BambiSleep Chat Configuration");
  console.log("═".repeat(50));
  console.log(`📍 Environment: ${NODE_ENV.toUpperCase()}`);
  console.log(`🌐 Server Port: ${SERVER.PORT}`);
  console.log(`⚡ Vite Port: ${SERVER.VITE_PORT}`);
  console.log("\n🤖 Services:");
  console.log(
    `   Model API Gateway: ${MODEL_API.BASE_URL} (key ${MODEL_API.KEY ? "✅ set" : "❌ missing"})`,
  );
  console.log(
    `   Ollama: ${OLLAMA.isConfigured ? "✅ " + OLLAMA.URL : "❌ Not Configured"}`,
  );
  console.log(
    `   OpenVoice TTS: ${OPENVOICE.isConfigured ? "✅ " + OPENVOICE.URL : "❌ Not Configured"}`,
  );
  console.log(`   Default Voice: ${OPENVOICE.DEFAULT_VOICE} (${path.basename(OPENVOICE.REFERENCE_PATH)})`);
  console.log(
    `   Transcription: ${TRANSCRIPTION.isConfigured ? "✅ " + TRANSCRIPTION.URL : "❌ Not Configured"}`,
  );
  console.log(
    `   Patreon OAuth: ${PATREON.isConfigured ? "✅ Configured" : "❌ Not Configured"}`,
  );
  console.log("\n📊 Limits:");
  console.log(`   Max Message Length: ${CHAT.MAX_MESSAGE_LENGTH}`);
  console.log(`   Chat History: ${CHAT.HISTORY_LIMIT}`);
  console.log(`   Ollama Timeout: ${OLLAMA.API_CALL_TIMEOUT}ms`);
  console.log(`   TTS Timeout: ${OPENVOICE.TIMEOUT}ms`);
  console.log("\n🔍 Debug Mode: " + (DEBUG.MODE ? "✅ ON" : "❌ OFF"));
  console.log("═".repeat(50) + "\n");
}

// Export all configuration
module.exports = {
  // Main config objects
  SERVER,
  MODEL_API,
  OLLAMA,
  OPENVOICE,
  TRANSCRIPTION,
  PATREON,
  CHAT,
  DEBUG,
  TEST,
  SECURITY,
  EXTERNAL,

  // Environment flags
  NODE_ENV,
  isProduction,
  isDevelopment,
  isTest,

  // Utilities
  validation,
  getSummary,
  printSummary,

  // Legacy compatibility - export individual values
  get PORT() {
    return SERVER.PORT;
  },
  get VITE_PORT() {
    return SERVER.VITE_PORT;
  },
  get SERVER_HOST() {
    return SERVER.HOST;
  },

  // OpenVoice legacy
  get OPENVOICE_API_URL() {
    return OPENVOICE.URL;
  },
  get OPENVOICE_API_KEY() {
    return OPENVOICE.API_KEY;
  },
  get OPENVOICE_DEFAULT_VOICE() {
    return OPENVOICE.DEFAULT_VOICE;
  },
  get TTS_TIMEOUT() {
    return OPENVOICE.TIMEOUT;
  },
};
