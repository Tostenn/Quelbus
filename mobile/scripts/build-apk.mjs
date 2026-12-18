// Compile sur ce PC l'APK signé à distribuer sur le site, sans passer par EAS : npm run apk
//
// Prérequis : JDK 17 (JAVA_HOME), SDK Android (ANDROID_HOME) et la clé de signature dans ~/.quelbus :
//   quelbus-release.jks et signing.json { "storeFile", "alias", "password" }
// Résultat : mobile/dist/quelbus.apk
import { execFileSync, execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const windows = process.platform === 'win32'

function fail(message) {
  console.error(`\n${message}`)
  process.exit(1)
}

for (const name of ['JAVA_HOME', 'ANDROID_HOME']) {
  if (!process.env[name] || !existsSync(process.env[name])) fail(`${name} est absent ou pointe vers un dossier inexistant.`)
}
if (!existsSync(join(root, 'node_modules'))) fail('Lancez d’abord « npm ci » dans mobile/.')

const keyDir = process.env.QUELBUS_SIGNING_DIR ?? join(homedir(), '.quelbus')
if (!existsSync(join(keyDir, 'signing.json'))) {
  fail(`Clé de signature introuvable dans ${keyDir}. N’en créez pas une autre : les téléphones refuseraient la mise à jour.`)
}
const key = JSON.parse(readFileSync(join(keyDir, 'signing.json'), 'utf8'))
const storeFile = resolve(keyDir, key.storeFile)
if (!existsSync(storeFile)) fail(`Fichier de clé introuvable : ${storeFile}`)

// Les outils C++ de Windows s'arrêtent à 260 caractères par chemin : on compile dans un dossier court.
const work = process.env.QUELBUS_BUILD_DIR ?? (windows ? 'C:\\qb' : join(root, 'dist', 'build'))
mkdirSync(work, { recursive: true })
const skip = new Set(['android', 'ios', 'dist', '.expo'])
const entries = readdirSync(root).filter((name) => !skip.has(name))
console.log(`Copie du projet dans ${work}`)
for (const name of entries) {
  // node_modules est long à copier : seulement si les dépendances ont changé
  if (name === 'node_modules') {
    const stamp = join('node_modules', '.package-lock.json')
    const same =
      existsSync(join(work, stamp)) && readFileSync(join(work, stamp)).equals(readFileSync(join(root, stamp)))
    if (same) continue
  }
  rmSync(join(work, name), { recursive: true, force: true })
  cpSync(join(root, name), join(work, name), { recursive: true, verbatimSymlinks: true })
}

const env = { ...process.env, NODE_ENV: 'production', CI: '1' }
// L'APK public parle toujours à l'API de production, même si ce PC est réglé sur une API locale
delete env.EXPO_PUBLIC_API_URL
rmSync(join(work, '.env.local'), { force: true })
execSync('npx expo prebuild --platform android --clean --no-install', { cwd: work, env, stdio: 'inherit' })

// Signature transmise par l'environnement : le mot de passe n'apparaît ni dans les fichiers ni dans la commande
const signing = {
  'android.injected.signing.store.file': storeFile,
  'android.injected.signing.store.password': key.password,
  'android.injected.signing.key.alias': key.alias,
  'android.injected.signing.key.password': key.password,
}
for (const [name, value] of Object.entries(signing)) env[`ORG_GRADLE_PROJECT_${name}`] = value

// Téléphones uniquement (64 et 32 bits) : sans les variantes x86 des émulateurs, l'APK est bien plus léger
// Gradle est lancé sans passer par gradlew : sous Linux, son shell perd les variables dont le nom contient un point
const java = join(process.env.JAVA_HOME, 'bin', windows ? 'java.exe' : 'java')
execFileSync(
  java,
  [
    ...['-classpath', join('gradle', 'wrapper', 'gradle-wrapper.jar'), 'org.gradle.wrapper.GradleWrapperMain'],
    ...[':app:assembleRelease', '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a', '--no-daemon', '--console=plain'],
  ],
  { cwd: join(work, 'android'), env, stdio: 'inherit' },
)

const built = join(work, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
const tools = join(process.env.ANDROID_HOME, 'build-tools')
const latest = readdirSync(tools).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1)
const certs = execFileSync(
  java,
  ['-jar', join(tools, latest, 'lib', 'apksigner.jar'), 'verify', '--print-certs', built],
  { encoding: 'utf8' },
)
// Empreinte publique de la clé QuelBus : un APK signé avec une autre clé ne s'installerait pas par-dessus l'ancien
if (!certs.includes('bdc150a9adba6557b52e42a504ed7d0981ca55fe74d361ffdfcbfa1b2ee486c2')) fail(`L’APK n’est pas signé avec la clé QuelBus :\n${certs}`)

const out = join(root, 'dist', 'quelbus.apk')
mkdirSync(dirname(out), { recursive: true })
cpSync(built, out)
console.log(`\nAPK prêt : ${out} (${(statSync(out).size / 1e6).toFixed(1)} Mo)\n${certs}`)
