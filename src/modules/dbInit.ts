import { logger } from "../config/logger";
import {
  initModels,
  ArtificialIntelligence,
  EntityWhoCategorizedArticle,
} from "newsnexus10db";

export async function initializeDatabase(
  appName: string
): Promise<number> {
  try {
    // Initialize models
    logger.info("Initializing database models...");
    initModels();
    logger.info("Database models initialized successfully");

    // Look up AI entity in ArtificialIntelligences table
    logger.info(`Looking up ArtificialIntelligence with name: ${appName}`);
    const aiEntity = await ArtificialIntelligence.findOne({
      where: { name: appName },
    });

    if (!aiEntity) {
      logger.error(
        `No ArtificialIntelligence found with name: ${appName}`
      );
      throw new Error(
        `No ArtificialIntelligence found with name: ${appName}`
      );
    }

    logger.info(`Found ArtificialIntelligence with id: ${aiEntity.id}`);

    // Look up entity in EntityWhoCategorizedArticles table
    logger.info(
      `Looking up EntityWhoCategorizedArticle with artificialIntelligenceId: ${aiEntity.id}`
    );
    const categorizerEntity = await EntityWhoCategorizedArticle.findOne({
      where: { artificialIntelligenceId: aiEntity.id },
    });

    if (!categorizerEntity) {
      logger.error(
        `No EntityWhoCategorizedArticle found with artificialIntelligenceId: ${aiEntity.id}`
      );
      throw new Error(
        `No EntityWhoCategorizedArticle found with artificialIntelligenceId: ${aiEntity.id}`
      );
    }

    logger.info(
      `Found EntityWhoCategorizedArticle with id: ${categorizerEntity.id}`
    );
    return categorizerEntity.id;
  } catch (error) {
    logger.error(`Database initialization failed: ${error}`);
    throw error;
  }
}
