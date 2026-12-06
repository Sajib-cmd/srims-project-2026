import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/server/index.ts"],
  format: ["esm"],
  target: "node22",
  platform: "node",
  outDir: "dist",
  clean: true,
  splitting: false,
  sourcemap: true,
  dts: false,
  external: ["express", "jose", "bcryptjs", "cookie-parser", "cors", "dotenv"],
  noExternal: ["@prisma/client"],
  esbuildOptions: (options) => {
    options.banner = {
      js: 'import { createRequire } from "module"; import url from "url"; const require = createRequire(import.meta.url);',
    };
  },
});