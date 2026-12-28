import { copyFileSync, mkdirSync, readFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { dirname, join } from "node:path"
import { createRequire } from "node:module"

const root = dirname(createRequire(import.meta.url).resolve("stockfish/package.json"))
const dest = "public/engine/19.0.2"
mkdirSync(dest, { recursive: true })
for (const [ext, digest] of Object.entries({
  js: "2ecba87750dc4dbd47085c1975610980f0cedba87ebab2e47a91f43ba5c3404c",
  wasm: "ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de",
})) {
  const file = "stockfish-19-lite-single." + ext
  const src = join(root, "bin", file)
  if (createHash("sha256").update(readFileSync(src)).digest("hex") !== digest)
    throw Error("Unexpected engine asset " + file)
  copyFileSync(src, join(dest, file))
}
copyFileSync(join(root, "Copying.txt"), join(dest, "COPYING.txt"))
copyFileSync("public/stockfish-notice.txt", join(dest, "SOURCE.txt"))
