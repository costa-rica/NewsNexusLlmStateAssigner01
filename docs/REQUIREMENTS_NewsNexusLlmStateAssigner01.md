# NewsNexusLlmStateAssigner01

## Overview

This is a TypeScript microservice that takes a news article and assigns a state to it based on the content of the article using an AI agent that calls the ChatGPT API.

## .env

```
# required
NAME_APP=NewsNexusLlmStateAssigner01
TARGET_ARTICLE_STATE_REVIEW_COUNT=100
PATH_TO_LOGS=/Users/nick/Documents/_project_resources/
NAME_DB=newsnexus10.db
PATH_TO_DATABASE=/Users/nick/Documents/_databases/NewsNexus10/
KEY_OPEN_AI=sk-SECRET

# optional
PROMPT_ID=1
PATH_TO_SAVE_CHATGPT_RESPONSES=/Users/nick/Documents/_project_resources/NewsNexus10/state-assigner-chatgpt-responses/
```

## Requirements

Logging should follow the guidelines in the docs/LOGGING_NODE_JS_V04.md file.

This microservice will connect to the NewsNexus database and retrieve the latest news articles, based on articles.id, that have not been assigned a state. The code base will be in the src directory.

The microservice should be modular and use an index.ts file to be the main entry point. Create a src/modules directory that will contain functions. Make use of this to make the index.ts file more readable and maintainable.

### On Start

On start the microservice will check the required .env variables and will return an error and stop if any are missing. It will then use the `NAME_APP` .env variable to lookup in the database table `ArtificialIntelligences` the row where the `name` column matches the `NAME_APP` .env variable.

Then to get the entityId it will use the `ArtificialIntelligences.id` column to get the id from the row in the `EntityWhoCategorizedArticles` table. This id will be used for the `entityWhoCategorizesId` column in the `ArticleStateContracts02` table. If any part of this process fails, the microservice will return an error and stop.

The microservice will use a .env variable `TARGET_ARTICLE_STATE_REVIEW_COUNT` to determine how many articles to process at a time. This number is the target number of articles it will process at a time.

### Article Selection

States have not been assigned a state if the there is no row in the ArticleStateContracts table with the article id or if ArticleStateContracts02 table has no row with the articleId and `isHumanApproved=true`.

For each article, the microservice will make a request to the ChatGPT API using the article title found in the Articles table and the article content found in the ArticleContents table. If there is no row in the ArticleContents table for the article, the microservice will use the Articles table's description as the content.

### Prompt

The microservice will use a prompt from the Prompts table. There will be a `PROMPT_ID` .env variable that will be used to determine which prompt to use. The `PROMPT_ID` will correspond to the id of the prompt in the Prompts table. If there is no `PROMPT_ID` .env variable, the microservice will use the prompt with the highest id in the Prompts table.

To load a prompt the microservice will use an `--load-prompt=<promptFileName>` argument when the microservice is started. This will direct the microservice to load a prompt from the templates directory. the value of `<promptFileName>` will be the name of the prompt file in the templates directory. The microserivice will check for duplicate prompts and will return an error if a duplicate is found. The error will be clearly explain the issue and tell the user to either change the prompt or remove the argument. if there is no `<promptFileName>` value after `--load-prompt`, the microservice will return an error and stop.

### ChatGPT Request

The request to the ChatGPT API will use the "gpt-4o-mini" model.

On if a valid response is recieved, meaning the response is a valid JSON object, the microservice will update the ArticleStateContracts02 table with the matching stateId, articleId, promptId, reasoning and the entityWhoCategorizesId. If the response is not a valid JSON object, the microservice will stop processing articles and return an error.

If a valid JSON response is given with a occuredInTheUS value of true, the microservice will use the state value to look up the state id in the States table and update the ArticleStateContracts02 table with the matching stateId. The microservice will look up the state in the `name` column first but if the name is not found, it will look up the state in the `abbreviation` column.

### Prompt Sample

The prompt sample is in the src/templates/prompt.md file.

### Testing

The microservice will have a `--test` argument that will direct the microservice to run a test. The test will use the articles in the tests/articles directory. The microservice will use the `--load-prompt` argument to load the prompt from the templates directory. The microservice will use the `--test` argument to run the test.

In some cases the run command will be `node index.js --test --load-prompt`.

### Save ChatGPT Resposnes

The microservice will have a `--save-chatgpt-responses` argument that will direct the microservice to save the ChatGPT responses to a file. The file will be saved in the directory path found in the .env file `PATH_TO_SAVE_CHATGPT_RESPONSES`. If the argument is used but the .env file does not have a `PATH_TO_SAVE_CHATGPT_RESPONSES` variable, the microservice will return an error and stop. If the argument is not used, the microservice will not save the ChatGPT responses.

- Filename format: `response-{articleId}-{timestamp}.json`
