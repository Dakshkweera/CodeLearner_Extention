import fs from "fs";
import path from "path";

export interface TreeNode {
  id: string;
  label: string;
}

export interface TreeEdge {
  id: string;
  source: string;
  target: string;
}

const IGNORE = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".turbo",
  "coverage"
]);

// 👇 Limit how deep we go in folder structure
const MAX_DEPTH = 3;

export const buildTreeGraph = (rootPath: string) => {

  const nodes: TreeNode[] = [];
  const edges: TreeEdge[] = [];

  function walk(currentPath: string, parentId?: string, depth: number = 0) {

    if (depth > MAX_DEPTH) return;

    const name = path.basename(currentPath);

    if (IGNORE.has(name)) return;

    const stat = fs.statSync(currentPath);

    // 👇 only folders
    if (!stat.isDirectory()) return;

    const nodeId = currentPath.replace(/\\/g, "/");

    nodes.push({
      id: nodeId,
      label: name
    });

    if (parentId) {

      edges.push({
        id: `${parentId}-${nodeId}`,
        source: parentId,
        target: nodeId
      });

    }

    const children = fs.readdirSync(currentPath);

    for (const child of children) {

      const childPath = path.join(currentPath, child);

      try {

        const childStat = fs.statSync(childPath);

        if (childStat.isDirectory()) {
          walk(childPath, nodeId, depth + 1);
        }

      } catch {
        // ignore permission errors
      }

    }

  }

  walk(rootPath);

  console.log("Clean folder nodes:", nodes.length);

  return { nodes, edges };

};