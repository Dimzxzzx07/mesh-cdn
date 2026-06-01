import { rollup } from "rollup";
import typescript from "@rollup/plugin-typescript";
import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import fs from "fs";
import path from "path";

export async function bundleCommand(options: {
  input: string;
  output: string;
  minify: boolean;
  sourcemap: boolean;
}): Promise<void> {
  const inputPath = path.resolve(process.cwd(), options.input);
  const outputPath = path.resolve(process.cwd(), options.output);
  
  if (!fs.existsSync(inputPath)) {
    console.error("Input file not found: " + inputPath);
    process.exit(1);
  }
  
  const bundle = await rollup({
    input: inputPath,
    plugins: [
      resolve({ browser: true }),
      commonjs(),
      typescript({ tsconfig: false })
    ]
  });
  
  await bundle.write({
    file: outputPath,
    format: "iife",
    name: "MeshWorker",
    sourcemap: options.sourcemap,
    inlineDynamicImports: true
  });
  
  await bundle.close();
  
  console.log("Bundle created: " + outputPath);
}
