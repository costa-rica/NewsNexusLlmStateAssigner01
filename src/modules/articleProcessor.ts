import { logger } from "../config/logger";
import { State, ArticleStateContract02, ArticleStateContract } from "newsnexus10db";
import { ChatGptClient, ChatGptResponse } from "./chatGptClient";
import { ArticleData } from "./articleSelector";

export interface ProcessingStats {
  totalProcessed: number;
  successful: number;
  failed: number;
  skipped: number;
}

export async function processArticles(
  articles: ArticleData[],
  promptContent: string,
  promptId: number,
  entityWhoCategorizesId: number,
  chatGptClient: ChatGptClient,
  skipErrors: boolean
): Promise<ProcessingStats> {
  const stats: ProcessingStats = {
    totalProcessed: 0,
    successful: 0,
    failed: 0,
    skipped: 0,
  };

  for (const article of articles) {
    stats.totalProcessed++;

    try {
      logger.info(
        `Processing article ${article.id} (${stats.totalProcessed}/${articles.length})`
      );

      // Check if article already has a state assignment in either table
      const existingContract02 = await ArticleStateContract02.findOne({
        where: { articleId: article.id },
      });

      const existingContract = await ArticleStateContract.findOne({
        where: { articleId: article.id },
      });

      if (existingContract02) {
        logger.info(
          `Article ${article.id} already has a state assignment (ArticleStateContracts02 id: ${existingContract02.id}). Skipping.`
        );
        stats.skipped++;
        continue;
      }

      if (existingContract) {
        logger.info(
          `Article ${article.id} already has a state assignment (ArticleStateContracts id: ${existingContract.id}). Skipping.`
        );
        stats.skipped++;
        continue;
      }

      // Get ChatGPT analysis
      const response = await chatGptClient.analyzeArticle(
        promptContent,
        article.title,
        article.content,
        article.id
      );

      // Save to database
      await saveArticleStateContract(
        article.id,
        response,
        promptId,
        entityWhoCategorizesId
      );

      stats.successful++;
      logger.info(`Successfully processed article ${article.id}`);
    } catch (error) {
      stats.failed++;
      logger.error(`Failed to process article ${article.id}: ${error}`);

      if (!skipErrors) {
        logger.error("Stopping processing due to error (--skip-chatgpt-errors not set)");
        throw error;
      }

      logger.warn(`Skipping article ${article.id} and continuing with next article`);
      stats.skipped++;
    }
  }

  logger.info(
    `Processing complete. Stats: ${stats.successful} successful, ${stats.failed} failed, ${stats.skipped} skipped`
  );

  return stats;
}

async function saveArticleStateContract(
  articleId: number,
  response: ChatGptResponse,
  promptId: number,
  entityWhoCategorizesId: number
): Promise<void> {
  try {
    let stateId: number | null = null;

    // If occurred in the US, look up state ID
    if (response.occuredInTheUS && response.state && response.state.trim() !== "") {
      const stateName = response.state.trim();
      logger.info(`Looking up state: ${stateName}`);

      // Try to find by name first
      let state = await State.findOne({
        where: { name: stateName },
      });

      // If not found by name, try by abbreviation
      if (!state) {
        state = await State.findOne({
          where: { abbreviation: stateName },
        });
      }

      if (!state) {
        logger.warn(
          `State not found in database: ${stateName}. Saving article ${articleId} with stateId=null`
        );
        stateId = null;
      } else {
        stateId = state.id;
        logger.info(`Found state: ${state.name} (id: ${stateId})`);
      }
    } else if (response.occuredInTheUS && (!response.state || response.state.trim() === "")) {
      logger.warn(
        `Article ${articleId}: occuredInTheUS=true but no state provided. Saving with stateId=null`
      );
    }

    // Create ArticleStateContract02 record
    await ArticleStateContract02.create({
      articleId,
      stateId,
      entityWhoCategorizesId,
      promptId,
      isHumanApproved: false,
      isDeterminedToBeError: false,
      occuredInTheUS: response.occuredInTheUS,
      reasoning: response.reasoning,
    });

    logger.info(
      `Created ArticleStateContract02 for article ${articleId} with stateId=${stateId}, occuredInTheUS=${response.occuredInTheUS}`
    );
  } catch (error) {
    logger.error(
      `Failed to save ArticleStateContract02 for article ${articleId}: ${error}`
    );
    throw error;
  }
}
