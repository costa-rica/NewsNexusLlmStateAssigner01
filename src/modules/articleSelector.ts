import { logger } from "../config/logger";
import {
  Article,
  ArticleContent,
  ArticleStateContract02,
  ArticleStateContract,
} from "newsnexus10db";
import { Op } from "sequelize";

export interface ArticleData {
  id: number;
  title: string;
  content: string;
}

export async function selectArticles(
  targetCount: number,
  thresholdDaysOld: number
): Promise<ArticleData[]> {
  try {
    logger.info(`Selecting up to ${targetCount} articles for processing`);

    // Calculate the cutoff date for article age filtering
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - thresholdDaysOld);
    const cutoffDateString = cutoffDate.toISOString().split('T')[0]; // Format: YYYY-MM-DD
    logger.info(`Filtering articles published on or after ${cutoffDateString} (within ${thresholdDaysOld} days)`);

    // Get all article IDs that have state assignments in ArticleStateContracts02
    const contract02ArticleIds = await ArticleStateContract02.findAll({
      attributes: ["articleId"],
      raw: true,
    });

    // Get all article IDs that have state assignments in ArticleStateContracts (old table)
    const contractArticleIds = await ArticleStateContract.findAll({
      attributes: ["articleId"],
      raw: true,
    });

    // Combine and deduplicate article IDs from both tables
    const assignedIds = [
      ...contract02ArticleIds.map((row: any) => row.articleId),
      ...contractArticleIds.map((row: any) => row.articleId),
    ];
    const uniqueAssignedIds = [...new Set(assignedIds)];

    logger.info(
      `Found ${uniqueAssignedIds.length} articles with existing state assignments (${contract02ArticleIds.length} in ArticleStateContracts02, ${contractArticleIds.length} in ArticleStateContracts)`
    );

    // Find articles that don't have any state assignments
    const whereClause: any = {};
    if (uniqueAssignedIds.length > 0) {
      whereClause.id = { [Op.notIn]: uniqueAssignedIds };
    }

    // Add date filter to only select articles within the threshold
    whereClause.publishedDate = { [Op.gte]: cutoffDateString };

    const articles = await Article.findAll({
      where: whereClause,
      order: [["id", "DESC"]],
      limit: targetCount,
    });

    logger.info(`Found ${articles.length} articles to process`);

    // Fetch content for each article
    const articleDataPromises = articles.map(async (article) => {
      const articleContent = await ArticleContent.findOne({
        where: { articleId: article.id },
      });

      let content: string;
      if (articleContent && articleContent.content) {
        content = articleContent.content;
        logger.debug(
          `Using ArticleContent for article ${article.id}`
        );
      } else {
        content = article.description || "";
        logger.debug(
          `Using Article description for article ${article.id} (no ArticleContent found)`
        );
      }

      return {
        id: article.id,
        title: article.title || "",
        content,
      };
    });

    const articleData = await Promise.all(articleDataPromises);
    logger.info(`Prepared ${articleData.length} articles for processing`);

    return articleData;
  } catch (error) {
    logger.error(`Failed to select articles: ${error}`);
    throw error;
  }
}
