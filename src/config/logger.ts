import winston from "winston";
import path from "path";

// Validate required environment variables
const requiredEnvVars = ["NODE_ENV", "NAME_APP", "PATH_TO_LOGS"];
const missingVars = requiredEnvVars.filter((varName) => !process.env[varName]);

if (missingVars.length > 0) {
  console.error(
    `FATAL ERROR: Missing required environment variable(s): ${missingVars.join(", ")}`
  );
  process.exit(1);
}

const NODE_ENV = process.env.NODE_ENV!;
const NAME_APP = process.env.NAME_APP!;
const PATH_TO_LOGS = process.env.PATH_TO_LOGS!;
const LOG_MAX_SIZE = parseInt(process.env.LOG_MAX_SIZE || "5") * 1024 * 1024; // Convert MB to bytes
const LOG_MAX_FILES = parseInt(process.env.LOG_MAX_FILES || "5");

// Determine log level based on environment
let logLevel: string;
if (NODE_ENV === "development") {
  logLevel = "debug";
} else {
  logLevel = "info";
}

// Configure log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    const logMessage = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    return stack ? `${logMessage}\n${stack}` : logMessage;
  })
);

// Configure transports based on environment
const transports: winston.transport[] = [];

if (NODE_ENV === "development") {
  // Development: Console only
  transports.push(
    new winston.transports.Console({
      format: winston.format.combine(winston.format.colorize(), logFormat),
    })
  );
} else if (NODE_ENV === "testing") {
  // Testing: Console AND file
  transports.push(
    new winston.transports.Console({
      format: winston.format.combine(winston.format.colorize(), logFormat),
    })
  );
  transports.push(
    new winston.transports.File({
      filename: path.join(PATH_TO_LOGS, `${NAME_APP}.log`),
      format: logFormat,
      maxsize: LOG_MAX_SIZE,
      maxFiles: LOG_MAX_FILES,
    })
  );
} else if (NODE_ENV === "production") {
  // Production: File only
  transports.push(
    new winston.transports.File({
      filename: path.join(PATH_TO_LOGS, `${NAME_APP}.log`),
      format: logFormat,
      maxsize: LOG_MAX_SIZE,
      maxFiles: LOG_MAX_FILES,
    })
  );
}

// Create and export logger
export const logger = winston.createLogger({
  level: logLevel,
  transports,
});

// Log initialization
logger.info(`Logger initialized in ${NODE_ENV} mode`);
