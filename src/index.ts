import * as dotenv from "dotenv";

// Load environment variables first
dotenv.config();

// Import logger (which validates NODE_ENV, NAME_APP, PATH_TO_LOGS)
import { logger } from "./config/logger";

// Import modules
import { validateEnvironment, Config } from "./modules/envValidator";
import { parseArguments, ParsedArgs } from "./modules/argParser";
import { initializeDatabase } from "./modules/dbInit";
import { loadPromptFromFile, getPrompt, PromptData } from "./modules/promptManager";
import { selectArticles } from "./modules/articleSelector";
import { loadTestArticles } from "./modules/testMode";
import { ChatGptClient } from "./modules/chatGptClient";
import { processArticles } from "./modules/articleProcessor";

async function main() {
  try {
    logger.info("=".repeat(60));
    logger.info("NewsNexusLlmStateAssigner01 starting...");
    logger.info("=".repeat(60));

    // Parse command-line arguments
    const args: ParsedArgs = parseArguments(process.argv);

    // Validate environment variables
    const config: Config = validateEnvironment();

    // Validate save path if --save-chatgpt-responses is used
    let savePath: string | undefined;
    if (args.saveChatGptResponses) {
      if (!config.PATH_TO_SAVE_CHATGPT_RESPONSES) {
        logger.error(
          "--save-chatgpt-responses argument used but PATH_TO_SAVE_CHATGPT_RESPONSES environment variable is not set"
        );
        process.exit(1);
      }
      savePath = config.PATH_TO_SAVE_CHATGPT_RESPONSES;
      logger.info(`ChatGPT responses will be saved to: ${savePath}`);
    }

    // Initialize database and get entity ID
    const entityWhoCategorizesId = await initializeDatabase(config.NAME_APP);

    // Load prompt from file if specified
    if (args.loadPrompt) {
      await loadPromptFromFile(args.loadPrompt);
    }

    // Get prompt to use
    const prompt: PromptData = await getPrompt(config.PROMPT_ID);

    // Initialize ChatGPT client
    const chatGptClient = new ChatGptClient(config.KEY_OPEN_AI, savePath);

    // Get articles to process
    let articles;
    if (args.test) {
      logger.info("Running in TEST mode");
      articles = loadTestArticles();
    } else {
      logger.info("Running in PRODUCTION mode");
      articles = await selectArticles(
        config.TARGET_ARTICLE_STATE_REVIEW_COUNT,
        config.TARGET_ARTICLE_THRESHOLD_DAYS_OLD
      );
    }

    if (articles.length === 0) {
      logger.info("No articles to process");
      process.exit(0);
    }

    // Process articles
    logger.info(`Starting to process ${articles.length} articles`);
    const stats = await processArticles(
      articles,
      prompt.content,
      prompt.id,
      entityWhoCategorizesId,
      chatGptClient,
      args.skipChatGptErrors
    );

    // Log final summary
    logger.info("=".repeat(60));
    logger.info("Processing Summary:");
    logger.info(`  Total articles processed: ${stats.totalProcessed}`);
    logger.info(`  Successful: ${stats.successful}`);
    logger.info(`  Failed: ${stats.failed}`);
    logger.info(`  Skipped: ${stats.skipped}`);
    logger.info("=".repeat(60));
    logger.info("NewsNexusLlmStateAssigner01 completed successfully");

    process.exit(0);
  } catch (error) {
    logger.error(`Application error: ${error}`);
    process.exit(1);
  }
}

// Run main function
main();
