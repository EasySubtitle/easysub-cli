# EasySub CLI and MCP

Upload a recording in [EasySub](https://easyssub.com/workspaces/projects) and select that project when approving access. This CLI uses the hosted service. Production upload is available in the workbench.

## Quick start

Use Node.js 22 or later. From a source checkout, run `node easysub.mjs` in place of `easysub`. After npm installation, use the commands below. Approve login only on easyssub.com. Keep the session in ~/.easysub private.

```sh
easysub login
easysub balance
easysub projects
easysub tracks 123
easysub generate 123 --from ja-JP
easysub translate 123 --track 456 --to en
```

Replace the project and track numbers. Generation and translation return a quote by default. To accept a charge against your workspace time, repeat the intended command with the approved ceiling, for example `--max-seconds 60`. Check an interrupted job with `easysub status JOB_ID` before retrying. Export requires separate eligibility.

```sh
easysub download 123 --track 456 --format srt --content bilingual --out subtitles.srt
easysub logout
```

Download to a new file. Revoke access in [Developer Center](https://easyssub.com/workspaces/developer-center). Never share API keys, credentials or private download links.

## Remote MCP

Use https://easyssub.com/developer-api/mcp with OAuth. See [agent.md](agent.md) for the workflow. The plugin directory contains an OAuth manifest and skill. Client availability depends on your platform and workspace permissions.
