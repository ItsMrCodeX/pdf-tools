import { readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import JSZip from 'jszip'

const runtime = process.argv[2] ?? 'win-x64'

if (!/^win-(x64|arm64)$/.test(runtime)) {
  console.error('Uso: node scripts/package-desktop.mjs [win-x64|win-arm64]')
  process.exit(1)
}

const root = process.cwd()
const dist = path.join(root, 'dist')

try {
  await stat(path.join(dist, 'index.html'))
} catch {
  console.error('No existe dist/index.html. Ejecuta npm run build antes de empaquetar.')
  process.exit(1)
}

async function addDirectory(absolute, relative = '') {
  const entries = await readdir(absolute, { withFileTypes: true })

  for (const entry of entries) {
    const childAbsolute = path.join(absolute, entry.name)
    const childRelative = relative
      ? `${relative}/${entry.name}`
      : entry.name

    if (entry.isDirectory()) {
      await addDirectory(childAbsolute, childRelative)
      continue
    }

    if (!entry.isFile()) {
      continue
    }

    const contents = await readFile(childAbsolute)
    zip.file(childRelative, contents, { binary: true })
  }
}

const zip = new JSZip()
await addDirectory(dist)

const zipPath = path.join(root, 'desktop', 'wwwroot.zip')
const zipBytes = await zip.generateAsync({
  type: 'nodebuffer',
  compression: 'DEFLATE',
  compressionOptions: { level: 9 },
})
await writeFile(zipPath, zipBytes)

console.log(`Recursos empaquetados: ${(zipBytes.length / 1024 / 1024).toFixed(1)} MB`)

const outputDirectory = path.join(root, 'release', runtime)
await rm(outputDirectory, { recursive: true, force: true })

const project = path.join(root, 'desktop', 'ZeroPDF.Desktop.csproj')
const result = spawnSync(
  'dotnet',
  [
    'publish',
    project,
    '-c',
    'Release',
    '-r',
    runtime,
    '--self-contained',
    'true',
    '-o',
    outputDirectory,
  ],
  {
    cwd: root,
    stdio: 'inherit',
  },
)

if (result.error) {
  console.error(`No se pudo ejecutar dotnet: ${result.error.message}`)
  process.exit(1)
}

if (result.status !== 0) {
  process.exit(result.status ?? 1)
}

const executable = path.join(outputDirectory, 'ZeroPDF.exe')

try {
  const info = await stat(executable)
  console.log(
    `Ejecutable listo: ${executable} (${(info.size / 1024 / 1024).toFixed(1)} MB)`,
  )
} catch {
  console.error('La publicación terminó, pero no se encontró ZeroPDF.exe.')
  process.exit(1)
}
