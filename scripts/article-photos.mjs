// node scripts/article-photos.mjs <folder of originals> <output folder>: each photo turned upright, at most 2000 px, as a JPEG
// with no camera or location data (sharp drops metadata unless told to keep it).
import sharp from "sharp"; import { readdirSync } from "node:fs"; import { join } from "node:path";
const [from, to] = process.argv.slice(2);
for (const f of readdirSync(from)) {
  const { width, height } = await sharp(join(from, f)).rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#fff" }).jpeg({ quality: 82, mozjpeg: true }).toFile(join(to, f));
  console.log(f, width, height);
}
