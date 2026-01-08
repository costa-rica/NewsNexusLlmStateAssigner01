import { logger } from "../config/logger";
import OpenAI from "openai";
import * as fs from "fs";
import * as path from "path";

export interface ChatGptResponse {
  occuredInTheUS: boolean;
  reasoning: string;
  state?: string;
}

export class ChatGptClient {
  private client: OpenAI;
  private savePath?: string;

  constructor(apiKey: string, savePath?: string) {
    this.client = new OpenAI({ apiKey });
    this.savePath = savePath;
  }

  async analyzeArticle(
    promptTemplate: string,
    articleTitle: string,
    articleContent: string,
    articleId: number
  ): Promise<ChatGptResponse> {
    try {
      // Replace placeholders in prompt
      const prompt = promptTemplate
        .replace("{articleTitle}", articleTitle)
        .replace("{articleContent}", articleContent);

      logger.info(`Sending article ${articleId} to ChatGPT API`);

      // Make API request
      const completion = await this.client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.3,
      });

      const responseText = completion.choices[0]?.message?.content;

      if (!responseText) {
        throw new Error("No response from ChatGPT API");
      }

      logger.debug(`Raw ChatGPT response for article ${articleId}: ${responseText}`);

      // Save response if path is configured
      if (this.savePath) {
        await this.saveResponse(articleId, responseText);
      }

      // Parse JSON response
      let parsedResponse: ChatGptResponse;
      try {
        parsedResponse = JSON.parse(responseText);
      } catch (parseError) {
        logger.error(
          `Failed to parse ChatGPT response as JSON for article ${articleId}: ${responseText}`
        );
        throw new Error(`Invalid JSON response from ChatGPT: ${parseError}`);
      }

      // Validate response structure
      if (typeof parsedResponse.occuredInTheUS !== "boolean") {
        throw new Error(
          "Invalid response: missing or invalid 'occuredInTheUS' field"
        );
      }

      if (!parsedResponse.reasoning) {
        throw new Error("Invalid response: missing 'reasoning' field");
      }

      if (
        parsedResponse.occuredInTheUS === true &&
        !parsedResponse.state
      ) {
        throw new Error(
          "Invalid response: 'state' field required when occuredInTheUS is true"
        );
      }

      logger.info(
        `ChatGPT analysis complete for article ${articleId}: occuredInTheUS=${parsedResponse.occuredInTheUS}`
      );

      return parsedResponse;
    } catch (error) {
      logger.error(`ChatGPT API error for article ${articleId}: ${error}`);
      throw error;
    }
  }

  private async saveResponse(
    articleId: number,
    response: string
  ): Promise<void> {
    try {
      if (!this.savePath) {
        return;
      }

      // Ensure directory exists
      if (!fs.existsSync(this.savePath)) {
        fs.mkdirSync(this.savePath, { recursive: true });
      }

      const timestamp = new Date().toISOString().replace(/:/g, "-");
      const filename = `response-${articleId}-${timestamp}.json`;
      const filepath = path.join(this.savePath, filename);

      fs.writeFileSync(filepath, response, "utf-8");
      logger.debug(`Saved ChatGPT response to: ${filepath}`);
    } catch (error) {
      logger.warn(`Failed to save ChatGPT response: ${error}`);
      // Don't throw - saving is optional
    }
  }
}
