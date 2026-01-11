# NewsNexusLlmStateAssigner01

## Overview

This is a TypeScript microservice that takes a news article and assigns a state to it based on the content of the article using an AI agent that calls the ChatGPT API.

## Project Structure

NewsNexusLlmStateAssigner01/
├── src/
│ ├── config/
│ │ └── logger.ts # Winston logger with environment-based
configuration
│ ├── modules/
│ │ ├── envValidator.ts # Environment variable validation
│ │ ├── argParser.ts # Command-line argument parsing
│ │ ├── dbInit.ts # Database initialization and entity lookup
│ │ ├── promptManager.ts # Prompt loading and retrieval
│ │ ├── articleSelector.ts # Article selection from database
│ │ ├── chatGptClient.ts # OpenAI API integration
│ │ ├── articleProcessor.ts # Article processing orchestration
│ │ └── testMode.ts # Test article loading
│ └── index.ts # Main entry point
├── dist/ # Compiled JavaScript
├── package.json
├── tsconfig.json
└── .env

Features Implemented

✅ Environment validation - validates all required .env variables on startup
✅ Database integration - looks up AI entity and categorizer ID
✅ Article selection - selects articles without human-approved state assignments
✅ ChatGPT integration - uses gpt-4o-mini model for state analysis
✅ Prompt management - loads prompts from files and retrieves from database
✅ State assignment - saves results to ArticleStateContracts02 table
✅ Test mode - processes test articles with --test flag
✅ Error handling - --skip-chatgpt-errors flag to continue on errors
✅ Response saving - --save-chatgpt-responses flag to save API responses
✅ Winston logging - follows LOGGING_NODE_JS_V04 guidelines

Before Testing

Your .env file needs to be updated with these required variables:

```
# Required

NAME_APP=NewsNexusLlmStateAssigner01
TARGET_ARTICLE_STATE_REVIEW_COUNT=100
PATH_TO_LOGS=/Users/nick/Documents/\_project_resources/
NAME_DB=newsnexus10.db
PATH_DATABASE=/Users/nick/Documents/\_databases/NewsNexus10/
KEY_OPEN_AI=sk-YOUR-ACTUAL-KEY
NODE_ENV=development

# Optional

PROMPT_ID=1
PATH_TO_SAVE_CHATGPT_RESPONSES=/Users/nick/Documents/\_project_resources/NewsNexus10/
state-assigner-chatgpt-responses/
```

## Usage Examples

### Test mode with test articles

`npm run test`

### Test mode with prompt loading

`npm run build && node dist/index.js --test --load-prompt=prompt.md`

- This test will render a SQL error due to the test data article ID not existing in the database. Ex:

```
]: Found state: Minnesota (id: 24)
]: Failed to save ArticleStateContract02 for article 1: SequelizeForeignKeyConstraintError: SQLITE_CONSTRAINT: FOREIGN KEY constraint failed
]: Failed to process article 1: SequelizeForeignKeyConstraintError: SQLITE_CONSTRAINT: FOREIGN KEY constraint failed
]: Stopping processing due to error (--skip-chatgpt-errors not set)
]: Application error: SequelizeForeignKeyConstraintError: SQLITE_CONSTRAINT: FOREIGN KEY constraint failed
```

### Production mode

`npm start`

### Production with error skipping

`npm run build && node dist/index.js --skip-chatgpt-errors`

### Save ChatGPT responses

`npm run build && node dist/index.js --save-chatgpt-responses`

## Workflow

### Article Selection

**Production Mode:**
1. Queries both `ArticleStateContracts` and `ArticleStateContracts02` tables for all article IDs with existing state assignments
2. Combines and deduplicates IDs from both tables
3. Selects articles (ordered by ID descending, highest first) that don't have assignments in either table
4. Limits selection to `TARGET_ARTICLE_STATE_REVIEW_COUNT`
5. Before ChatGPT analysis, double-checks both tables and skips if assignment exists

**Test Mode:**
- Loads articles from `tests/articles/*.md` files (bypasses database selection)

### ChatGPT Integration
