import { existsSync, readFileSync, readdirSync } from "fs";
import path from "path";

const contentRoot = path.join(process.cwd(), "src", "content");

export function getPageHtml(relativePath: string): string {
  const filePath = path.join(contentRoot, relativePath);
  if (!existsSync(filePath)) {
    throw new Error(`Missing content: ${relativePath}`);
  }
  return readFileSync(filePath, "utf8");
}

export function productExists(slug: string): boolean {
  return existsSync(path.join(contentRoot, "products", `${slug}.html`));
}

export function listProductSlugs(): string[] {
  const dir = path.join(contentRoot, "products");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".html"))
    .map((f) => f.replace(/\.html$/, ""));
}
