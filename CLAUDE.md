# Sheet Email Reporter

Workflow: user pastes a Google Sheet URL → Claude reads the sheet → formats into email → sends via Gmail.

## MCP servers required
- `google-sheets` — read sheet data (SERVICE_ACCOUNT_PATH: ~/.google/service-account.json)
- `google-docs` — send email via Gmail

## Default sender
Your authenticated Gmail account (set via GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET env vars)

## How to use
User says something like "đọc sheet này và gửi email report" or "send report from this sheet".
Trigger the `/email-report` skill.
