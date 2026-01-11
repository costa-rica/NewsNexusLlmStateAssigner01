import winston from "winston";
import path from "path";

// ============================================================================
// Environment Variable Validation
// ============================================================================

const requiredEnvVars = ["NODE_ENV", "NAME_APP", "PATH_TO_LOGS"] as const;

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(
      `FATAL ERROR: Required environment variable ${envVar} is not set`
    );
    process.exit(1);
  }
}

// ============================================================================
// Environment Variable Extraction
// ============================================================================

const NODE_ENV = process.env.NODE_ENV as string;
const NAME_APP = process.env.NAME_APP as string;
const PATH_TO_LOGS = process.env.PATH_TO_LOGS as string;

// Optional variables with defaults
const LOG_MAX_SIZE_MB = parseInt(process.env.LOG_MAX_SIZE || "5", 10);
const LOG_MAX_FILES = parseInt(process.env.LOG_MAX_FILES || "5", 10);

// Convert MB to bytes for Winston
const LOG_MAX_SIZE_BYTES = LOG_MAX_SIZE_MB * 1024 * 1024;

// ============================================================================
// Log Level Configuration
// ============================================================================

const getLogLevel = (): string => {
  switch (NODE_ENV) {
    case "development":
      return "debug";
    case "testing":
    case "production":
      return "info";
    default:
      return "info";
  }
};

// ============================================================================
// Winston Format Configuration
// ============================================================================

const logFormat = winston.format.combine(
  winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    if (stack) {
      return `${timestamp} [${level.toUpperCase()}]: ${message}\n${stack}`;
    }
    return `${timestamp} [${level.toUpperCase()}]: ${message}`;
  })
);

// ============================================================================
// Transport Configuration
// ============================================================================

const transports: winston.transport[] = [];

// Console transport for development and testing modes
if (NODE_ENV === "development" || NODE_ENV === "testing") {
  transports.push(
    new winston.transports.Console({
      format: winston.format.combine(winston.format.colorize(), logFormat),
    })
  );
}

// File transport for testing and production modes
if (NODE_ENV === "testing" || NODE_ENV === "production") {
  const logFilePath = path.join(PATH_TO_LOGS, `${NAME_APP}.log`);

  transports.push(
    new winston.transports.File({
      filename: logFilePath,
      maxsize: LOG_MAX_SIZE_BYTES,
      maxFiles: LOG_MAX_FILES,
      tailable: true,
      format: logFormat,
    })
  );
}

// ============================================================================
// Logger Instance Creation
// ============================================================================

const logger = winston.createLogger({
  level: getLogLevel(),
  transports: transports,
  exitOnError: false,
});

// ============================================================================
// Export Logger
// ============================================================================

export { logger };
