import { logger } from "../config/logger";

export interface Config {
  NAME_APP: string;
  TARGET_ARTICLE_STATE_REVIEW_COUNT: number;
  TARGET_ARTICLE_THRESHOLD_DAYS_OLD: number;
  PATH_TO_LOGS: string;
  NAME_DB: string;
  PATH_DATABASE: string;
  KEY_OPEN_AI: string;
  NODE_ENV: string;
  PROMPT_ID?: number;
  PATH_TO_SAVE_CHATGPT_RESPONSES?: string;
}

export function validateEnvironment(): Config {
  const requiredVars = [
    "NAME_APP",
    "TARGET_ARTICLE_STATE_REVIEW_COUNT",
    "TARGET_ARTICLE_THRESHOLD_DAYS_OLD",
    "PATH_TO_LOGS",
    "NAME_DB",
    "PATH_DATABASE",
    "KEY_OPEN_AI",
  ];

  const missingVars = requiredVars.filter((varName) => !process.env[varName]);

  if (missingVars.length > 0) {
    logger.error(
      `Missing required environment variable(s): ${missingVars.join(", ")}`
    );
    process.exit(1);
  }

  const config: Config = {
    NAME_APP: process.env.NAME_APP!,
    TARGET_ARTICLE_STATE_REVIEW_COUNT: parseInt(
      process.env.TARGET_ARTICLE_STATE_REVIEW_COUNT!,
      10
    ),
    TARGET_ARTICLE_THRESHOLD_DAYS_OLD: parseInt(
      process.env.TARGET_ARTICLE_THRESHOLD_DAYS_OLD!,
      10
    ),
    PATH_TO_LOGS: process.env.PATH_TO_LOGS!,
    NAME_DB: process.env.NAME_DB!,
    PATH_DATABASE: process.env.PATH_DATABASE!,
    KEY_OPEN_AI: process.env.KEY_OPEN_AI!,
    NODE_ENV: process.env.NODE_ENV || "development",
  };

  // Optional variables
  if (process.env.PROMPT_ID) {
    config.PROMPT_ID = parseInt(process.env.PROMPT_ID, 10);
  }

  if (process.env.PATH_TO_SAVE_CHATGPT_RESPONSES) {
    config.PATH_TO_SAVE_CHATGPT_RESPONSES =
      process.env.PATH_TO_SAVE_CHATGPT_RESPONSES;
  }

  logger.info("Environment variables validated successfully");
  return config;
}
