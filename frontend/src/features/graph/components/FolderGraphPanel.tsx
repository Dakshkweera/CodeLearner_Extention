import { useEffect } from "react";
import ReactFlow, {
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
  useReactFlow
} from "reactflow";

import type { Node, Edge } from "reactflow";

import "reactflow/dist/style.css";

import { useAppStore } from "../../../shared/store/appStore";
import { getElkLayout } from "../utils/elkLayout";

function FolderGraphContent() {

  const { graphData, setGraphData } = useAppStore();

  const [nodes, setNodes, onNodesChange] = useNodesState<Node[]>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge[]>([]);

  const { fitView } = useReactFlow();

  /*
  =====================================
  LOAD TREE FROM BACKEND
  =====================================
  */

  useEffect(() => {

    async function loadTree() {

      try {

        const res = await fetch(
          "http://localhost:5000/api/tree/latest"
        );

        const data = await res.json();

        if (!data.graph) {
          console.error("Tree graph missing");
          return;
        }

        console.log("Tree loaded:", data.graph.nodes.length);

        setGraphData(data.graph);

      } catch (err) {
        console.error("Failed to load tree:", err);
      }

    }

    if (!graphData) {
      loadTree();
    }

  }, [graphData, setGraphData]);


  /*
  =====================================
  BUILD TREE GRAPH (IMPORTANT FIX)
  =====================================
  */

  useEffect(() => {

    if (!graphData) return;

    async function buildGraph() {

      console.log("Rendering TREE graph");

      const ROOT_ID = "PROJECT_ROOT";

      /*
      ------------------------------
      Build parent map (ONLY 1 parent)
      ------------------------------
      */

      const parentMap = new Map<string, string>();

      graphData.edges.forEach((edge: any) => {
        if (!parentMap.has(edge.target)) {
          parentMap.set(edge.target, edge.source);
        }
      });

      /*
      ------------------------------
      Create nodes (with ROOT)
      ------------------------------
      */

      const rfNodes: Node[] = [
        {
          id: ROOT_ID,
          data: { label: "project" },
          position: { x: 0, y: 0 },
          style: {
            background: "#111827",
            color: "white",
            borderRadius: 6,
            padding: 10,
            width: 180
          }
        },
        ...graphData.nodes.map((node: any) => ({
          id: node.id,
          data: { label: node.label },
          position: { x: 0, y: 0 },
          style: {
            background: "#374151",
            color: "white",
            borderRadius: 6,
            padding: 10,
            width: 180
          }
        }))
      ];

      /*
      ------------------------------
      Create TREE edges
      ------------------------------
      */

      const rfEdges: Edge[] = [];

      graphData.nodes.forEach((node: any) => {

        const parent = parentMap.get(node.id);

        if (parent) {
          rfEdges.push({
            id: `${parent}-${node.id}`,
            source: parent,
            target: node.id,
            type: "smoothstep"
          });
        } else {
          rfEdges.push({
            id: `root-${node.id}`,
            source: ROOT_ID,
            target: node.id,
            type: "smoothstep"
          });
        }

      });

      /*
      ------------------------------
      Apply ELK layout
      ------------------------------
      */

      const layout = await getElkLayout(
        rfNodes.map((n) => ({
          id: n.id,
          width: 180,
          height: 60
        })),
        rfEdges
      );

      const positionMap = new Map<string, { x: number; y: number }>();

      const elkNodes = (layout as any).children || [];

      elkNodes.forEach((n: any) => {
        positionMap.set(n.id, { x: n.x, y: n.y });
      });

      const positionedNodes = rfNodes.map((n) => ({
        ...n,
        position: positionMap.get(n.id) || { x: 0, y: 0 }
      }));

      setNodes(positionedNodes);
      setEdges(rfEdges);

      setTimeout(() => {
        fitView({ padding: 0.2 });
      }, 100);

    }

    buildGraph();

  }, [graphData, setNodes, setEdges, fitView]);


  return (

    <div style={{ width: "100%", height: "100vh", background: "#1f2937" }}>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
      >

        <Background />
        <Controls />

      </ReactFlow>

    </div>

  );

}


export default function FolderGraphPanel() {

  return (

    <ReactFlowProvider>
      <FolderGraphContent />
    </ReactFlowProvider>

  );

}