# Connect a coding assistant to EasySub

Use one setup below. Merge only the easysub entry. Preserve other servers and never commit keys or headers. Each client needs remote Streamable HTTP and browser OAuth enabled.

| Client | Setup |
| --- | --- |
| [Codex](https://developers.openai.com/codex/mcp/) | Run `codex mcp add easysub --url https://easyssub.com/developer-api/mcp` then `codex mcp login easysub` if prompted. [TOML alternative](codex.toml) for ~/.codex/config.toml. |
| [Cursor](https://cursor.com/docs/context/mcp) | Merge [cursor.json](cursor.json) into .cursor/mcp.json and enable EasySub in MCP settings. |
| [VS Code Copilot](https://code.visualstudio.com/docs/copilot/customization/mcp-servers) | Merge [vscode.json](vscode.json) into .vscode/mcp.json. Run MCP: List Servers and start EasySub. |

Verify the EasySub domain, sign in and select one project. Use a fresh chat with tools enabled. Try “Show my EasySub balance and list the authorized project. Do not run a job.” Verify both before proceeding.

Ask “Quote an English transcription for this project. Wait for my confirmation.” Approve the specific task in [Developer Center](https://easyssub.com/workspaces/developer-center) only after checking duration. Translation of a finished track needs another quote. Check status before retrying. Download bilingual SRT after success. Open private download links in your signed-in browser.

If no tools appear, check organization policy and server status. Finish any pending browser consent before starting login again. Revoke in Developer Center when done. Clients without remote OAuth can use the [CLI](../README.md) locally. MCP does not read files on your computer.
