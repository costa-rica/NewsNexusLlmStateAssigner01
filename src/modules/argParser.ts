import { logger } from "../config/logger";

export interface ParsedArgs {
  test: boolean;
  loadPrompt: string | null;
  saveChatGptResponses: boolean;
  skipChatGptErrors: boolean;
}

export function parseArguments(args: string[]): ParsedArgs {
  const result: ParsedArgs = {
    test: false,
    loadPrompt: null,
    saveChatGptResponses: false,
    skipChatGptErrors: false,
  };

  for (let i = 2; i < args.length; i++) {
    const arg = args[i];

    if (arg === "--test") {
      result.test = true;
      logger.info("Test mode enabled");
    } else if (arg.startsWith("--load-prompt")) {
      if (arg === "--load-prompt") {
        logger.error("--load-prompt argument requires a value (e.g., --load-prompt=prompt.md)");
        process.exit(1);
      }
      const parts = arg.split("=");
      if (parts.length !== 2 || !parts[1]) {
        logger.error("--load-prompt argument must be in format: --load-prompt=<promptFileName>");
        process.exit(1);
      }
      result.loadPrompt = parts[1];
      logger.info(`Load prompt enabled: ${result.loadPrompt}`);
    } else if (arg === "--save-chatgpt-responses") {
      result.saveChatGptResponses = true;
      logger.info("Save ChatGPT responses enabled");
    } else if (arg === "--skip-chatgpt-errors") {
      result.skipChatGptErrors = true;
      logger.info("Skip ChatGPT errors enabled");
    } else {
      logger.warn(`Unknown argument: ${arg}`);
    }
  }

  return result;
}
