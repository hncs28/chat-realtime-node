import fs from "fs";
import path from "path";

const moduleName = process.argv[2];

if (!moduleName) {
  console.log("Please provide module name");
  process.exit(1);
}

const basePath = `src/modules/${moduleName}`;
fs.mkdirSync(basePath, { recursive: true });

const files = [
  `${moduleName}.model.js`,
  `${moduleName}.controller.js`,
  `${moduleName}.service.js`,
  `${moduleName}.route.js`,
];

files.forEach(file => {
  fs.writeFileSync(path.join(basePath, file), "");
});

console.log(`Module ${moduleName} created!`);