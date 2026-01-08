import { logger } from "../config/logger";
import { Prompt } from "newsnexus10db";
import * as fs from "fs";
import * as path from "path";

export interface PromptData {
  id: number;
  content: string;
}

export async function loadPromptFromFile(
  fileName: string
): Promise<void> {
  try {
    const templatePath = path.join(
      process.cwd(),
      "src",
      "templates",
      fileName
    );

    logger.info(`Loading prompt from file: ${templatePath}`);

    if (!fs.existsSync(templatePath)) {
      logger.error(`Prompt file not found: ${templatePath}`);
      throw new Error(`Prompt file not found: ${templatePath}`);
    }

    const promptContent = fs.readFileSync(templatePath, "utf-8");

    // Check for duplicate prompts
    const existingPrompt = await Prompt.findOne({
      where: { promptInMarkdown: promptContent },
    });

    if (existingPrompt) {
      logger.error(
        `Duplicate prompt found in database (id: ${existingPrompt.id}). ` +
          `This prompt already exists. Either change the prompt content or remove the --load-prompt argument.`
      );
      throw new Error(
        `Duplicate prompt found. Change the prompt or remove the --load-prompt argument.`
      );
    }

    // Create new prompt in database
    const newPrompt = await Prompt.create({
      promptInMarkdown: promptContent,
    });

    logger.info(
      `Prompt loaded successfully and saved to database with id: ${newPrompt.id}`
    );
  } catch (error) {
    logger.error(`Failed to load prompt from file: ${error}`);
    throw error;
  }
}

export async function getPrompt(promptId?: number): Promise<PromptData> {
  try {
    let prompt;

    if (promptId) {
      logger.info(`Retrieving prompt with id: ${promptId}`);
      prompt = await Prompt.findByPk(promptId);

      if (!prompt) {
        logger.error(`No prompt found with id: ${promptId}`);
        throw new Error(`No prompt found with id: ${promptId}`);
      }
    } else {
      // Get prompt with highest id
      logger.info("Retrieving prompt with highest id");
      prompt = await Prompt.findOne({
        order: [["id", "DESC"]],
      });

      if (!prompt) {
        logger.error("No prompts found in database");
        throw new Error("No prompts found in database");
      }
    }

    logger.info(`Using prompt id: ${prompt.id}`);
    return {
      id: prompt.id,
      content: prompt.promptInMarkdown,
    };
  } catch (error) {
    logger.error(`Failed to retrieve prompt: ${error}`);
    throw error;
  }
}
