import { useEffect, useRef, useState } from "react";
import Header from "../../../shared/components/Header";

interface TreeNode {
  id: string;
  label: string;
  type: "folder" | "file";
  children: TreeNode[];
}

export default function FolderTreePanel() {

  const [tree, setTree] = useState<TreeNode | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [activePath, setActivePath] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<TreeNode[]>([]);

  const nodeRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("http://localhost:5000/api/tree/latest")
      .then(res => res.json())
      .then(data => {
        const graph = data.tree || data.graph;
        if (!graph) return;
        setTree(buildTree(graph));
      });
  }, []);

  /*
  =====================
  NAVIGATION
  =====================
  */

  function goToNode(id: string) {
    if (!tree) return;

    const path = findPath(tree, id);

    setSelected(id);
    setActivePath(path);

    const expand: Record<string, boolean> = {};
    path.forEach(p => expand[p] = true);
    setExpandedMap(prev => ({ ...prev, ...expand }));

    setTimeout(() => {
      const el = nodeRefs.current.get(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("pulse");
        setTimeout(() => el.classList.remove("pulse"), 800);
      }
    }, 200);
  }

  /*
  =====================
  SEARCH
  =====================
  */

  function handleSearch() {
    if (!tree || !search.trim()) return;

    const query = search.toLowerCase();

    const exact = findNode(tree, query);
    if (exact) {
      setSuggestions([]);
      goToNode(exact.id);
      return;
    }

    const allNodes = flattenTree(tree);

    const matches = allNodes
      .map(n => ({
        node: n,
        score: similarity(query, n.label.toLowerCase())
      }))
      .filter(s => s.score > 0.55)
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    setSuggestions(matches.map(m => m.node));
  }

  /*
  =====================
  CONTROLS
  =====================
  */

  function expandAll(node: TreeNode) {
    const map: Record<string, boolean> = {};
    function dfs(n: TreeNode) {
      map[n.id] = true;
      n.children.forEach(dfs);
    }
    dfs(node);
    setExpandedMap(map);
  }

  function collapseAll() {
    setExpandedMap({});
  }

  function resetView() {
    setSelected(null);
    setActivePath([]);
  }

  /*
  =====================
  FAVORITES
  =====================
  */

  function toggleFavorite(id: string) {
    setFavorites(prev =>
      prev.includes(id)
        ? prev.filter(f => f !== id)
        : [...prev, id]
    );
  }

  return (
    <>
      {/* ✅ HEADER */}
      <Header />

      {/* ✅ BODY */}
      <div style={{
        height: "calc(100vh - 80px)", // important
        background: "linear-gradient(135deg,#1e293b,#334155)",
        display: "flex",
        padding: "25px",
        gap: "20px",
        fontFamily: "Inter"
      }}>

        {/* SIDEBAR */}
        <div style={{
          width: "300px",
          background: "#1e293b",
          borderRadius: "14px",
          padding: "16px"
        }}>

          <h3 style={{ color: "#e2e8f0" }}>🔍 Explorer</h3>

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            style={inputStyle}
          />

          <button onClick={handleSearch} style={btnStyle}>
            Search
          </button>

          {/* Suggestions */}
          {suggestions.length > 0 && (
            <div style={{ marginTop: 10 }}>
              {suggestions.map(s => (
                <div
                  key={s.id}
                  onClick={() => {
                    setSuggestions([]);
                    goToNode(s.id);
                  }}
                  style={suggestionStyle}
                >
                  {s.label}
                </div>
              ))}
            </div>
          )}

          {/* Favorites */}
          <h4 style={{ color: "#94a3b8", marginTop: 20 }}>⭐ Favorites</h4>
          {favorites.map(id => (
            <div
              key={id}
              onClick={() => goToNode(id)}
              style={favStyle}
            >
              {id.split("/").pop()}
            </div>
          ))}

          {/* Controls */}
          <h4 style={{ color: "#94a3b8", marginTop: 20 }}>⚡ Controls</h4>

          <button onClick={() => tree && expandAll(tree)} style={btnStyle}>
            Expand All
          </button>

          <button onClick={collapseAll} style={btnStyle}>
            Collapse All
          </button>

          <button onClick={resetView} style={btnStyle}>
            Reset View
          </button>
        </div>

        {/* TREE */}
        <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
          <div style={{
            width: 720,
            background: "#1e293b",
            borderRadius: 14,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column"
          }}>
            <div style={{
              padding: 12,
              borderBottom: "1px solid #334155",
              color: "#94a3b8"
            }}>
              {activePath.join(" / ")}
            </div>

            <div style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px"
            }}>
              {tree && (
                <TreeNodeView
                  node={tree}
                  level={0}
                  {...{
                    selected,
                    setSelected,
                    tree,
                    activePath,
                    setActivePath,
                    nodeRefs,
                    expandedMap,
                    setExpandedMap,
                    favorites,
                    toggleFavorite
                  }}
                />
              )}
            </div>
          </div>
        </div>

        <style>{`
          .pulse {
            animation: pulse 0.8s ease;
          }
          @keyframes pulse {
            50% { transform: scale(1.05); }
          }
        `}</style>
      </div>
    </>
  );
}

/*
=====================
TREE NODE
=====================
*/

function TreeNodeView(props: any) {
  const {
    node, level, selected, setSelected, tree,
    activePath, setActivePath,
    nodeRefs, expandedMap, setExpandedMap,
    favorites, toggleFavorite
  } = props;

  const isFolder = node.children.length > 0;
  const open = expandedMap[node.id] ?? (level <= 1);
  const isActive = selected === node.id;
  const isInPath = activePath.includes(node.id);

  return (
    <div style={{ marginLeft: level ? 20 : 0, position: "relative" }}>

      {level > 0 && (
        <div style={{
          position: "absolute",
          left: -12,
          top: 0,
          bottom: 0,
          borderLeft: isInPath
            ? "2px solid #38bdf8"
            : "1px dashed #475569"
        }} />
      )}

      <div
        ref={(el) => el && nodeRefs.current.set(node.id, el)}
        onClick={() => {
          if (isFolder) {
            setExpandedMap((p: any) => ({
              ...p,
              [node.id]: !open
            }));
          }
          setSelected(node.id);
          setActivePath(findPath(tree, node.id));
        }}
        style={{
          display: "flex",
          gap: 10,
          padding: "7px 12px",
          borderRadius: 8,
          cursor: "pointer",
          background: isActive
            ? "#334155"
            : isInPath
            ? "#33415588"
            : "transparent"
        }}
      >
        {isFolder ? (open ? "📂" : "📁") : "📄"}

        <span style={{ color: isActive ? "#38bdf8" : "#e2e8f0" }}>
          {node.label}
        </span>

        <span
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(node.id);
          }}
          style={{ marginLeft: "auto", fontSize: 20 }}
        >
          {favorites.includes(node.id) ? "⭐" : "☆"}
        </span>
      </div>

      {open && node.children.map((c: any) => (
        <TreeNodeView key={c.id} {...props} node={c} level={level + 1} />
      ))}
    </div>
  );
}

/*
=====================
UTILS
=====================
*/

function buildTree(graph: any): TreeNode {
  const map = new Map();
  graph.nodes.forEach((n: any) => map.set(n.id, { ...n, children: [] }));

  const hasParent = new Set();
  graph.edges.forEach((e: any) => {
    map.get(e.source).children.push(map.get(e.target));
    hasParent.add(e.target);
  });

  const roots: any[] = [];
  map.forEach((n: any) => {
    if (!hasParent.has(n.id)) roots.push(n);
  });

  return { id: "root", label: "project", type: "folder", children: roots };
}

function findNode(node: TreeNode, q: string): TreeNode | null {
  if (node.label.toLowerCase().includes(q)) return node;
  for (const c of node.children) {
    const r = findNode(c, q);
    if (r) return r;
  }
  return null;
}

function flattenTree(node: TreeNode): TreeNode[] {
  let res = [node];
  node.children.forEach(c => res = res.concat(flattenTree(c)));
  return res;
}

function similarity(a: string, b: string): number {
  let matches = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    if (a[i] === b[i]) matches++;
  }
  return matches / Math.max(a.length, b.length);
}

function findPath(root: TreeNode, id: string): string[] {
  function dfs(n: TreeNode, p: string[]): string[] | null {
    if (n.id === id) return [...p, n.id];
    for (const c of n.children) {
      const r = dfs(c, [...p, n.id]);
      if (r) return r;
    }
    return null;
  }
  return dfs(root, []) || [];
}

/*
=====================
STYLES
=====================
*/

const inputStyle = {
  width: "100%",
  padding: "10px",
  borderRadius: "8px",
  border: "1px solid #475569",
  background: "#0f172a",
  color: "white",
  marginTop: "10px"
};

const btnStyle = {
  width: "100%",
  padding: "10px",
  marginTop: "8px",
  borderRadius: "8px",
  border: "none",
  background: "#38bdf8",
  color: "#0f172a",
  cursor: "pointer"
};

const suggestionStyle = {
  padding: "6px",
  cursor: "pointer",
  color: "#38bdf8"
};

const favStyle = {
  cursor: "pointer",
  color: "#38bdf8"
};