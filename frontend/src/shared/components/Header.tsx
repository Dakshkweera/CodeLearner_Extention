import { useState } from 'react';
import { useAppStore } from '../store/appStore';
import { graphService } from '../../features/graph';
import { useNavigate } from "react-router-dom";

const Header = () => {
  const navigate=useNavigate();
  const [url, setUrl] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('');
  const [customFolder, setCustomFolder] = useState('');

  const {
    loading,
    setRepository,
    setError,
    setLoading,
    graphMode,
    setGraphMode
  } = useAppStore();

  const handleLoadRepo = async () => {

    if (!url.trim()) {
      setError({ message: 'Please enter a GitHub URL', type: 'validation' });
      return;
    }

    if (!graphService.isValidGitHubUrl(url)) {
      setError({ message: 'Invalid GitHub URL format', type: 'validation' });
      return;
    }

    const parsed = graphService.parseGitHubUrl(url);
    if (!parsed) return;

    const folderToAnalyze = selectedFolder === 'custom' ? customFolder : selectedFolder;

    try {

      setError(null);
      setLoading({ cloning: true });

      console.log(
        'Cloning repository:',
        url,
        folderToAnalyze ? `(folder: ${folderToAnalyze})` : ''
      );

      const cloneResult = await graphService.cloneRepository(url, folderToAnalyze);

      console.log('Clone result:', cloneResult);

      if (!cloneResult.success) {
        throw new Error(cloneResult.error || 'Failed to clone repository');
      }

      setRepository({
        owner: parsed.owner,
        name: parsed.name,
        url: url,
      });

      setLoading({ cloning: false, loadingGraph: true });

      const graphData = await graphService.getGraph(
        parsed.owner,
        parsed.name,
        folderToAnalyze
      );

      useAppStore.setState({ graphData: graphData.graph });

      setLoading({ loadingGraph: false });

    } catch (error: any) {

      setError({ message: error.message, type: 'api' });

      setLoading({ cloning: false, loadingGraph: false });

    }

  };

  const isLoading = loading.cloning || loading.loadingGraph;

  return (

    <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">

      <div className="flex items-center justify-between">

        {/* Logo */}
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">C</span>
          </div>
          <h1 className="text-xl font-bold text-white">CodeLearner</h1>
        </div>


        {/* URL Input + Folder Selector */}
        <div className="flex items-center space-x-3 flex-1 max-w-3xl mx-8">

          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleLoadRepo()}
            placeholder="https://github.com/owner/repo"
            disabled={isLoading}
            className="flex-1 bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          />

          {/* Folder Selector */}
          <select
            value={selectedFolder}
            onChange={(e) => {
              setSelectedFolder(e.target.value);
              if (e.target.value !== 'custom') {
                setCustomFolder('');
              }
            }}
            disabled={isLoading}
            className="bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed min-w-[160px]"
          >
            <option value="">📁 Entire Repo</option>
            <option value="backend">🖥️ Backend</option>
            <option value="frontend">🎨 Frontend</option>
            <option value="src">📂 /src</option>
            <option value="app">📱 /app</option>
            <option value="lib">📚 /lib</option>
            <option value="custom">✏️ Custom...</option>
          </select>


          {/* Custom Folder Input */}
          {selectedFolder === 'custom' && (
            <input
              type="text"
              value={customFolder}
              onChange={(e) => setCustomFolder(e.target.value)}
              placeholder="e.g., packages/core"
              disabled={isLoading}
              className="bg-gray-700 text-white px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:border-blue-500 disabled:opacity-50 disabled:cursor-not-allowed min-w-[200px]"
            />
          )}

          <button
            onClick={handleLoadRepo}
            disabled={isLoading}
            className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading.cloning && 'Cloning...'}
            {loading.loadingGraph && 'Loading Graph...'}
            {!isLoading && 'Load'}
          </button>

        </div>


        {/* Graph Mode Toggle */}
        <div className="flex items-center gap-2 mr-6">

          <button
            onClick={() => navigate("/app")}
            className={`px-3 py-1 rounded text-sm ${
              graphMode === "dependency"
                ? "bg-blue-600 text-white"
                : "bg-gray-700 text-white"
            }`}
          >
            Dependency Graph
          </button>

          <button
            onClick={() => navigate("/folder")}
            className={`px-3 py-1 rounded text-sm ${
              graphMode === "tree"
                ? "bg-blue-600 text-white"
                : "bg-gray-700 text-white"
            }`}
          >
            Folder Structure
          </button>

        </div>


        {/* Repo Stats */}
        <div className="text-gray-400 text-sm">

          {useAppStore.getState().repository && (
            <span>

              {useAppStore.getState().repository?.owner}/
              {useAppStore.getState().repository?.name}

              {selectedFolder && selectedFolder !== 'custom' && (
                <span className="text-blue-400 ml-2">
                  (/{selectedFolder})
                </span>
              )}

              {selectedFolder === 'custom' && customFolder && (
                <span className="text-blue-400 ml-2">
                  (/{customFolder})
                </span>
              )}

            </span>
          )}

        </div>

      </div>

    </header>

  );
};

export default Header;