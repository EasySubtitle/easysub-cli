# EasySub CLI

Upload a local MP4 and get a project ID. Generate subtitles, translate a track and download the result from your terminal. EasySub processes your recording in the cloud.

## Install

Use Node.js 22 or newer.

```sh
npm install -g @easysub/cli
easysub --help
```

## One video to bilingual SRT (0.3.0+)

```sh
easysub caption interview.mp4 --from en-US --to zh-Hans --bilingual --out interview.srt
```

Approve the upload, then open the second URL in a new tab and select the new project ID printed by the CLI. This replaces the saved project session. Review the combined quote and type YES to start. Without an interactive terminal or an explicit budget, this command uploads and quotes only. Use the returned project ID for the next step. Do not upload twice.

For an already authorized project, run just one of these commands. The first permits up to 60 seconds of workspace time. The second checks an existing job and exports it without submitting another job.

```sh
easysub caption 123 --from en-US --to zh-Hans --bilingual --max-seconds 60
easysub caption 123 --resume JOB_ID --format ass --bilingual --out interview.ass
```

Omit `--to` and `--bilingual` for transcription only. With a target, the default is translation only. Repeat your format and language layout flags when resuming. A project key works for project IDs only. A 402 requires export access. Use a new output name. Results are JSON on stdout, prompts and progress go to stderr. Keep authorization links private.

[OpenAPI 3.1](openapi.json) · [Node and Python examples](examples/README.md) · [Codex, Cursor and VS Code](clients/README.md)

## Create a project from a video

Already uploaded? Skip to **Connect one project**.

```sh
easysub upload "interview.mp4"
```

Choose an MP4 with both audio and video (1 second to 4 hours, up to 4 GiB). Leave the terminal running. Open its EasySub link, sign in and compare the byte count and SHA-256 before approving. The CLI uploads in 4 MiB parts, retries individual parts and prints the new `project_id`. Uploading takes no subtitle time.

If the command stops, check [Projects](https://easyssub.com/workspaces/projects) before running it again. A fresh approval can create another project.

## Connect one project

```sh
easysub login
easysub projects
easysub balance
easysub tracks 123
```

Select the returned ID in the browser. File approval and project access are separate. Replace 123 with your project ID. Only approve on easyssub.com. Keep links and the session in ~/.easysub private.

## Quote before using subtitle time

```sh
easysub generate 123 --from en-US
```

Without `--max-seconds`, generation and translation only return quotes. Check eligibility, debit and remaining balance. If you agree to spend up to 15 seconds for transcription, run the first command below. Replace 456 with the resulting track ID to quote translation.

```sh
easysub generate 123 --from en-US --max-seconds 15
easysub translate 123 --track 456 --to zh-Hans
```

Translation uses a separate budget. Run the following only if you accept its quote. If interrupted, check `easysub status JOB_ID` before resubmitting.

```sh
easysub translate 123 --track 456 --to zh-Hans --max-seconds 15
```

## Export bilingual subtitles

Use the translated track ID in place of 789. Export requires an eligible account. Choose new filenames. The original appears first unless you add `--translation-first`.

```sh
easysub download 123 --track 789 --format srt --content bilingual --out interview.srt
easysub download 123 --track 789 --format ass --content bilingual --out interview.ass
easysub logout
```

## Connect an AI assistant

Add `https://easyssub.com/developer-api/mcp` as a remote MCP server using Streamable HTTP and OAuth. Select a project and approve individual jobs in [Developer Center](https://easyssub.com/workspaces/developer-center). You can revoke access there. See [agent.md](agent.md) for the workflow. Never paste credentials into a chat.

## AI agents

[Install the EasySub skill](https://github.com/EasySubtitle/skills) or [connect through MCP](https://easyssub.com/developers/#mcp).
