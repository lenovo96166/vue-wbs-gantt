import { execFileSync } from 'node:child_process'

const npmCli = process.env.npm_execpath
const packArgs = ['pack', '--dry-run', '--json', '--ignore-scripts']
const command = npmCli ? process.execPath : process.platform === 'win32' ? 'npm.cmd' : 'npm'
const commandArgs = npmCli ? [npmCli, ...packArgs] : packArgs

let output
try {
  output = execFileSync(command, commandArgs, {
    encoding: 'utf8',
    shell: !npmCli && process.platform === 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
} catch (error) {
  console.error('Failed to inspect npm package contents. Run "npm run build" first and retry.')
  if (error.stdout) console.error(String(error.stdout))
  if (error.stderr) console.error(String(error.stderr))
  process.exit(1)
}

const [report] = JSON.parse(output)
const files = new Set(report.files.map((file) => file.path))

const required = [
  'LICENSE',
  'README.md',
  'README.en.md',
  'CHANGELOG.md',
  'CHANGELOG.en.md',
  'CONTRIBUTING.md',
  'CONTRIBUTING.en.md',
  'CODE_OF_CONDUCT.md',
  'CODE_OF_CONDUCT.en.md',
  'SECURITY.md',
  'SECURITY.en.md',
  'THIRD_PARTY_NOTICES.md',
  'package.json',
  'docs/README.md',
  'docs/README.en.md',
  'docs/getting-started.md',
  'docs/getting-started.en.md',
  'docs/integration.md',
  'docs/integration.en.md',
  'docs/project-management-model.md',
  'docs/project-management-model.en.md',
  'docs/preview.png',
  'docs/sponsor-qr.jpg',
  'dist/index.js',
  'dist/index.d.ts',
  'dist/style.css',
  'dist/components/VueWbsGantt.vue.d.ts',
  'dist/types/gantt.d.ts',
]

const forbidden = [
  /^src\//,
  /^tests\//,
  /^scripts\//,
  /^\.github\//,
  /^coverage\//,
  /^dist-demo\//,
  /^node_modules\//,
  /^artifacts\//,
  /(^|\/)package-lock\.json$/,
  /^vite(\.lib)?\.config\.ts$/,
  /^playwright\.config\.ts$/,
  /^eslint\.config\.js$/,
  /^tsconfig(\.lib)?\.json$/,
  /\.tgz$/,
]

const missing = required.filter((path) => !files.has(path))
const unexpected = [...files].filter((path) => forbidden.some((pattern) => pattern.test(path)))

if (missing.length || unexpected.length) {
  if (missing.length) console.error(`Missing files in package:\n- ${missing.join('\n- ')}`)
  if (unexpected.length) console.error(`Unexpected files in package:\n- ${unexpected.join('\n- ')}`)
  process.exit(1)
}

console.log(`Package contents verified: ${files.size} files, ${(report.size / 1024).toFixed(1)} kB packed.`)
