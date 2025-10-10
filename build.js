//@ts-check
/// <reference types="node" />

const { copyFileSync, readdirSync, mkdirSync } = require("fs");
const { join, relative, dirname } = require("path");
const { workspaceRoot } = require("@nx/devkit");

/**
 * @param {string} path
 */
function ensureDir(path) {
    try {
        mkdirSync(path, { recursive: true });
    } catch (/** @type {any} */ e) {
        if (e.code !== "EEXIST") throw e;
    }
}

const source = readdirSync(__dirname, { withFileTypes: true, recursive: true });
for (const file of source) {
    if (file.isFile() && !file.parentPath.includes("node_modules")) {
        const relativePath = join(
            relative(workspaceRoot, file.parentPath),
            file.name
        );
        const dest = join(workspaceRoot, "dist", relativePath);
        ensureDir(dirname(dest));
        copyFileSync(join(workspaceRoot, relativePath), dest);
    }
}
