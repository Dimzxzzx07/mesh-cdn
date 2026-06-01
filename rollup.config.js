import typescript from "@rollup/plugin-typescript";
import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";

export default [
  {
    input: "src/client/mesh-cdn.ts",
    output: [
      {
        file: "dist/client/mesh-cdn.js",
        format: "esm",
        sourcemap: false
      },
      {
        file: "dist/client/mesh-cdn.umd.js",
        format: "umd",
        name: "MeshCDN",
        sourcemap: false
      }
    ],
    plugins: [
      resolve({ browser: true }),
      commonjs(),
      json(),
      typescript({ tsconfig: "./tsconfig.json", noEmitOnError: false })
    ]
  },
  {
    input: "src/signaling-server/index.ts",
    output: {
      file: "dist/signaling-server/index.js",
      format: "cjs",
      sourcemap: false
    },
    plugins: [
      resolve(),
      commonjs(),
      json(),
      typescript({ tsconfig: "./tsconfig.json" })
    ]
  },
  {
    input: "src/cli/index.ts",
    output: {
      file: "dist/cli/index.js",
      format: "cjs",
      sourcemap: false,
      banner: "#!/usr/bin/env node"
    },
    plugins: [
      resolve(),
      commonjs(),
      json(),
      typescript({ tsconfig: "./tsconfig.json" })
    ]
  }
];
