import { logger } from "../config/logger";
import * as fs from "fs";
import * as path from "path";
import { ArticleData } from "./articleSelector";

export function loadTestArticles(): ArticleData[] {
  try {
    const testArticlesDir = path.join(process.cwd(), "tests", "articles");
    logger.info(`Loading test articles from: ${testArticlesDir}`);

    if (!fs.existsSync(testArticlesDir)) {
      throw new Error(`Test articles directory not found: ${testArticlesDir}`);
    }

    const files = fs
      .readdirSync(testArticlesDir)
      .filter((file) => file.endsWith(".md"))
      .sort();

    logger.info(`Found ${files.length} test article files`);

    const articles: ArticleData[] = files.map((file, index) => {
      const filePath = path.join(testArticlesDir, file);
      const content = fs.readFileSync(filePath, "utf-8");

      // Parse the markdown file
      const { title, articleContent } = parseTestArticle(content);

      return {
        id: index + 1, // Use sequential IDs for test articles
        title,
        content: articleContent,
      };
    });

    logger.info(`Loaded ${articles.length} test articles`);
    return articles;
  } catch (error) {
    logger.error(`Failed to load test articles: ${error}`);
    throw error;
  }
}

function parseTestArticle(markdownContent: string): {
  title: string;
  articleContent: string;
} {
  const lines = markdownContent.split("\n");
  let title = "";
  let articleContent = "";
  let currentSection = "";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line === "# Title") {
      currentSection = "title";
      continue;
    } else if (line === "# Content") {
      currentSection = "content";
      continue;
    }

    if (currentSection === "title" && line) {
      title = line;
    } else if (currentSection === "content") {
      articleContent += lines[i] + "\n";
    }
  }

  return {
    title: title.trim(),
    articleContent: articleContent.trim(),
  };
}
