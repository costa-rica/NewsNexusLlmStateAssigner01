import { logger } from "../config/logger";
import {
  Article,
  ArticleContent,
  ArticleStateContract02,
} from "newsnexus10db";
import { Op } from "sequelize";

export interface ArticleData {
  id: number;
  title: string;
  content: string;
}

export async function selectArticles(
  targetCount: number
): Promise<ArticleData[]> {
  try {
    logger.info(`Selecting up to ${targetCount} articles for processing`);

    // Get all article IDs that have human-approved state assignments
    const approvedArticleIds = await ArticleStateContract02.findAll({
      where: { isHumanApproved: true },
      attributes: ["articleId"],
      raw: true,
    });

    const approvedIds = approvedArticleIds.map((row: any) => row.articleId);
    logger.info(
      `Found ${approvedIds.length} articles with human-approved state assignments`
    );

    // Find articles that don't have human-approved state assignments
    const whereClause: any = {};
    if (approvedIds.length > 0) {
      whereClause.id = { [Op.notIn]: approvedIds };
    }

    const articles = await Article.findAll({
      where: whereClause,
      order: [["id", "ASC"]],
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
