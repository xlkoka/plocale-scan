# plocale-scan

Scans .txt, .md, .prompt, and .log files for lines that mix scripts. Each hit is printed with its line number and script ratios.

```sh
node --experimental-strip-types src/cli.ts prompts/ --min-ratio 0.2
```

Use `--json` for machine output and `--all` to include single-script lines.

Run `npm test` for the scanner tests.
