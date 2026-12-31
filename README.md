# EasySub CLI

Upload a local MP4 and get a project ID. Generate subtitles, translate a track and download the result from your terminal. EasySub processes your recording in the cloud.

## Install

Use Node.js 22 or newer.

```sh
npm install -g @easysub/cli
easysub --help
```

For the [ZIP](https://easyssub.com/static/easysub-agent-v1/cli.zip) or a source checkout, use `node easysub.mjs` in place of `easysub`.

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
