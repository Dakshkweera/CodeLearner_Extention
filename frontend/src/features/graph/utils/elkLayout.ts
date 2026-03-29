import ELK from "elkjs/lib/elk.bundled.js";

const elk = new ELK();

export async function getElkLayout(nodes: any[], edges: any[]) {

  const elkGraph = {
    id: "root",
    layoutOptions: {
  "elk.algorithm": "layered",
  "elk.direction": "DOWN",

  // 🔥 KEY FIXES
  "elk.layered.spacing.nodeNodeBetweenLayers": "100",
  "elk.spacing.nodeNode": "40",

  // 🔥 THIS REDUCES HORIZONTAL SPREAD
  "elk.layered.nodePlacement.strategy": "BRANDES_KOEPF",

  // 🔥 FORCE COMPACT ALIGNMENT
  "elk.layered.nodePlacement.bk.fixedAlignment": "LEFT",

  // 🔥 REDUCE WIDTH EXPANSION
  "elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",

  // 🔥 THIS IS IMPORTANT
  "elk.layered.considerModelOrder": "true"
  },
    children: nodes,
    edges: edges.map((e) => ({
      id: e.id,
      sources: [e.source],
      targets: [e.target]
    }))
  };

  const layout = await elk.layout(elkGraph);

  return layout;
}