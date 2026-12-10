import {readFile, writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {build} from "esbuild";

const result = await build({
    absWorkingDir: fileURLToPath(new URL(".", import.meta.url)),
    entryPoints: ["entry.mjs"],
    outfile: "../../js/bootstrap-vue-sizer.min.js",
    alias: {vue: "./vue-global.mjs"},
    bundle: true,
    minify: true,
    target: "es2018",
    format: "iife",
    legalComments: "eof",
    metafile: true,
    write: false
});
const [output] = result.outputFiles;
if (process.argv.includes("--check")) {
    const committed = await readFile(output.path);
    if (!committed.equals(output.contents)) throw Error("Rebuild js/bootstrap-vue-sizer.min.js with npm run build");
} else {
    await writeFile(output.path, output.contents);
}
const dependencies = Object.keys(Object.values(result.metafile.outputs)[0].inputs)
    .filter(name => name.startsWith("node_modules/"))
    .map(name => name.split("/").slice(1, name.startsWith("node_modules/@") ? 3 : 2).join("/"));
console.log(`Sizer bundle ${output.contents.length} bytes. Bundled packages: ${[...new Set(dependencies)].sort().join(", ")}`);
