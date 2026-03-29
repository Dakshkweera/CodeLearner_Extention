import { Request, Response } from "express";
import { buildTreeGraph } from "../services/treeService";

let latestTree: any = null;

export const generateLocalTree = (req: Request, res: Response) => {

  try {

    const { projectPath } = req.body;

    if (!projectPath) {
      return res.status(400).json({
        error: "projectPath is required"
      });
    }

    console.log("Building folder tree for:", projectPath);

    const graph = buildTreeGraph(projectPath);

    latestTree = graph;

    res.status(200).json({
      graph   // ✅ return graph instead of tree
    });

  } catch (error: any) {

    console.error("Tree generation error:", error);

    res.status(500).json({
      error: error.message
    });

  }

};

export const getLatestTree = (req: Request, res: Response) => {

  res.json({
    graph: latestTree   // ✅ return graph here too
  });

};