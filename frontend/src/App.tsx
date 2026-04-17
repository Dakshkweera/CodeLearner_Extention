import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Header from "./shared/components/Header";
import ErrorMessage from "./shared/components/ErrorMessage";
import GraphPanel from "./features/graph/components/GraphPanel";
import CodePanel from "./features/codeViewer/components/CodePanel";
import { useAppStore } from "./shared/store/appStore";

import Signup from "./pages/Auth/Signup";
import Login from "./pages/Auth/Login";
import LandingPage from "./pages/LandingPage";

import socket from "./socket";
import FolderGraphPanel from "./features/graph/components/FolderGraphPanel";
import FolderTreePanel from "./features/graph/components/FolderTreePanel";

function App() {
  const { error, selectedFile, repository, setGraphData } = useAppStore();
  const [token, setToken] = useState<string | null>(null);

  /*
  =========================================
  Load token + latest graph from backend
  =========================================
  */
  useEffect(() => {
    const stored = localStorage.getItem("codelearnerToken");
    setToken(stored);

    const loadGraph = async () => {
      try {
        console.log("Fetching latest graph from backend...");

        const response = await fetch(
          "http://localhost:5000/api/graph/latest"
        );

        if (!response.ok) {
          console.log("No graph available yet");
          return;
        }

        const data = await response.json();

        if (data && data.graph) {
          setGraphData(data.graph);
          console.log("Graph loaded successfully:", data.graph);
        } else {
          console.log("Graph response empty");
        }
      } catch (error) {
        console.error("Failed to fetch graph:", error);
      }
    };

    loadGraph();
  }, [setGraphData]);

  /*
  =========================================
  Realtime Graph Updates (Socket.IO)
  =========================================
  */
  useEffect(() => {
    socket.on("graph:update", (graph) => {
      console.log("⚡ Realtime graph update received");
      setGraphData(graph);
    });

    return () => {
      socket.off("graph:update");
    };
  }, [setGraphData]);

  /*
  =========================================
  App Layout
  =========================================
  */
  const AppLayout = (
    <div className="flex h-screen flex-col bg-gray-900">
      <Header />

      {error && (
        <div className="px-6 pt-4">
          <ErrorMessage />
        </div>
      )}

      <div className="relative flex-1 overflow-hidden">
        <GraphPanel />

        {selectedFile && repository && (
          <CodePanel owner={repository.owner} name={repository.name} />
        )}
      </div>
    </div>
  );

  /*
  =========================================
  Router
  =========================================
  */
  return (
    <BrowserRouter>
      <Routes>

        {/* Landing Page */}
        <Route path="/" element={<LandingPage />} />

        {/* Auth */}
        <Route path="/signup" element={<Signup setToken={setToken} />} />
        <Route path="/login" element={<Login setToken={setToken} />} />

        {/* Main App */}
        <Route path="/app" element={AppLayout} />

        {/* Folder Tree */}
        <Route path="/folder" element={<FolderTreePanel/>} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/app" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;