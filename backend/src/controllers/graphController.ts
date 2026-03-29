import { Request, Response } from "express";
import path from "path";
import fs from "fs";

let latestGraph: any = null;


// POST /api/graph/local
export const generateGraph = async (req: Request, res: Response) => {
  try {
    const { projectPath } = req.body;

    if (!projectPath) {
      return res.status(400).json({ error: "projectPath required" });
    }

    // dummy graph for now (replace with your real analyzer)
    const graph = {
      nodes: [
        {
          id: "index.ts",
          path: "index.ts",
          label: "index.ts",
          language: "typescript"
        }
      ],
      edges: []
    };

    latestGraph = graph;

    res.json({ graph });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Graph generation failed" });
  }
};


// GET /api/graph/latest
export const getLatestGraph = (req: Request, res: Response) => {
  res.json({ graph: latestGraph });
};