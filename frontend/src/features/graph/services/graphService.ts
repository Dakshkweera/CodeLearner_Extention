import apiClient from '../../../shared/services/api';
import type {
  CloneRepoResponse,
  GraphResponse,
  ApiError,
  FileGraph
} from '../../../shared/types';

class GraphService {

  /**
   * Normalize graph paths so ReactFlow works on Windows
   */
  private normalizeGraph(graph: FileGraph): FileGraph {

    const nodes = graph.nodes.map((node) => ({
      ...node,
      id: node.id.replace(/\\/g, '/'),
      path: node.path.replace(/\\/g, '/')
    }));

    const edges = graph.edges.map((edge) => ({
      ...edge,
      source: edge.source.replace(/\\/g, '/'),
      target: edge.target.replace(/\\/g, '/')
    }));

    return {
      ...graph,
      nodes,
      edges
    };
  }

  /**
   * Clone a GitHub repository
   */
  async cloneRepository(
    repoUrl: string,
    folder?: string
  ): Promise<CloneRepoResponse> {

    try {

      const response = await apiClient.post('/api/repo/clone', {
        repoUrl,
        folder: folder || undefined
      });

      if (response.data && response.data.data) {
        return {
          success: true,
          repoInfo: response.data.data
        };
      }

      return {
        success: false,
        error: 'Invalid response from server'
      };

    } catch (error) {

      const apiError = error as ApiError;

      return {
        success: false,
        error: apiError.message || 'Failed to clone repository'
      };
    }
  }

  /**
   * Get dependency graph for a repository
   */
  async getGraph(
    owner: string,
    name: string,
    folder?: string
  ): Promise<GraphResponse> {

    try {

      const response = await apiClient.get<GraphResponse>(
        '/api/graph',
        {
          params: {
            owner,
            name,
            ...(folder && { folder })
          }
        }
      );

      const graph = this.normalizeGraph(response.data.graph);

      return {
        ...response.data,
        graph
      };

    } catch (error) {

      const apiError = error as ApiError;

      throw new Error(
        apiError.message || 'Failed to load dependency graph'
      );
    }
  }

  /**
   * Parse GitHub URL to extract owner and repo name
   */
  parseGitHubUrl(
    url: string
  ): { owner: string; name: string } | null {

    const regex =
      /github\.com\/([^\/]+)\/([^\/\.]+)(\.git)?$/;

    const match = url.match(regex);

    if (!match) return null;

    return {
      owner: match[1],
      name: match[2]
    };
  }

  /**
   * Validate GitHub URL format
   */
  isValidGitHubUrl(url: string): boolean {
    return this.parseGitHubUrl(url) !== null;
  }
}

export default new GraphService();