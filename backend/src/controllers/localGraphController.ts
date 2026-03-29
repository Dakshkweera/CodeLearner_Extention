import { Request, Response } from "express";
import graphService from "../services/graphService";
import { getIO } from "../socket";

/**
 * In-memory storage for latest graph
 */
let latestGraph: any = null;

/**
 * Build graph from local project (VSCode extension calls this)
 */
export const getLocalGraph = async (req: Request, res: Response) => {

  try {

    const { projectPath } = req.body;

    console.log("📦 Received projectPath:", projectPath);

    if (!projectPath) {
      return res.status(400).json({
        error: "projectPath is required"
      });
    }

    const graph = await graphService.buildGraphFromLocalPath(projectPath);

    console.log("📊 Graph built");
    console.log("Nodes:", graph.nodes.length);
    console.log("Edges:", graph.edges.length);

    // ✅ store graph for frontend
    latestGraph = graph;

    const io=getIO();

    io.emit("graph:update",graph);

    res.status(200).json({
      graph,
      stats: {
        nodes: graph.nodes.length,
        edges: graph.edges.length
      }
    });

  } catch (error: any) {

    console.error("❌ Graph generation error:", error);

    res.status(500).json({
      error: error.message
    });

  }

};


/**
 * Return latest graph for frontend
 */
export const getLatestGraph = (req: Request, res: Response) => {

  if (!latestGraph) {
    return res.json({ graph: null });
  }

  res.json({
    graph: latestGraph,
    stats: {
      nodes: latestGraph.nodes.length,
      edges: latestGraph.edges.length
    }
  });

};