import * as vscode from 'vscode';
import axios from 'axios';

let graphUpdateTimeout: NodeJS.Timeout | null = null;
let frontendOpened = false;

/*
========================================
Webview UI Provider (NEW)
========================================
*/
class CodeGraphWebviewProvider implements vscode.WebviewViewProvider {

	constructor(private readonly context: vscode.ExtensionContext) {}

	resolveWebviewView(webviewView: vscode.WebviewView) {

		webviewView.webview.options = {
			enableScripts: true
		};

		webviewView.webview.html = this.getHtml();

		webviewView.webview.onDidReceiveMessage(async (message) => {

			if (message.command === "generateGraph") {
				await vscode.commands.executeCommand("code-graph.generateGraph");
			}

			if (message.command === "generateTree") {
				await vscode.commands.executeCommand("code-graph.generateTree");
			}

		});
	}

	getHtml(): string {
		return `
		<!DOCTYPE html>
		<html lang="en">
		<head>
			<meta charset="UTF-8">
			<style>
				body {
					background: #0d1117;
					color: white;
					font-family: sans-serif;
					padding: 10px;
				}

				.title {
					font-size: 16px;
					margin-bottom: 10px;
					color: #00c3ff;
				}

				.btn {
					width: 100%;
					padding: 12px;
					margin: 10px 0;
					border-radius: 10px;
					border: 1px solid #00c3ff;
					background: transparent;
					color: white;
					font-size: 14px;
					cursor: pointer;
					transition: 0.3s;
				}

				.btn:hover {
					background: #00c3ff;
					color: black;
					transform: scale(1.03);
				}
			</style>
		</head>
		<body>

			<div class="title">⚡ Code Graph Tools</div>

			<button class="btn" onclick="generateGraph()">Generate Code Graph</button>
			<button class="btn" onclick="generateTree()">Generate Folder Tree</button>

			<script>
				const vscode = acquireVsCodeApi();

				function generateGraph() {
					vscode.postMessage({ command: "generateGraph" });
				}

				function generateTree() {
					vscode.postMessage({ command: "generateTree" });
				}
			</script>

		</body>
		</html>
		`;
	}
}

/*
========================================
Debounce updates to avoid backend spam
========================================
*/
function scheduleGraphUpdate() {

	if (graphUpdateTimeout) {
		clearTimeout(graphUpdateTimeout);
	}

	graphUpdateTimeout = setTimeout(() => {
		generateGraph(false);
	}, 1000);

}

/*
========================================
API Helpers
========================================
*/
async function callGraphApi(projectPath: string): Promise<{ nodes: any[]; edges: any[] }> {
	const response = await axios.post(
		"http://localhost:5000/api/graph/local",
		{ projectPath }
	);
	const graph = response.data.graph;
	if (!graph) {
		throw new Error("Invalid graph response from backend");
	}
	return graph;
}

async function callTreeApi(projectPath: string): Promise<{ nodes: any[]; edges: any[] }> {
	const response = await axios.post(
		"http://localhost:5000/api/tree/local",
		{ projectPath }
	);
	let graph;
	if (response.data.graph) {
		graph = response.data.graph;
	} else if (response.data.nodes && response.data.edges) {
		graph = response.data;
	}
	if (!graph) {
		throw new Error("Invalid tree response from backend");
	}
	return graph;
}

/*
========================================
Generate Dependency Graph
========================================
*/
async function generateGraph(openFrontend: boolean = true) {

	const workspaceFolders = vscode.workspace.workspaceFolders;

	console.log("Sending dependency graph request to backend...");

	if (!workspaceFolders) {
		vscode.window.showErrorMessage("Open a project first");
		return;
	}

	const projectPath = workspaceFolders[0].uri.fsPath;

	try {

		// Generate both graph and tree so switching views works without re-running the extension
		const [graph] = await Promise.all([
			callGraphApi(projectPath),
			callTreeApi(projectPath).catch((e) =>
				console.warn("Tree generation in background failed:", e.message)
			),
		]);

		console.log("Nodes:", graph.nodes.length);
		console.log("Edges:", graph.edges.length);
		console.log(`Graph updated with ${graph.nodes.length} nodes`);

		if (openFrontend && !frontendOpened) {

			vscode.window.showInformationMessage(
				`Graph created: ${graph.nodes.length} files`
			);

			vscode.env.openExternal(
				vscode.Uri.parse("http://localhost:5173/app")
			);

			frontendOpened = true;

		}

	} catch (error: any) {

		vscode.window.showErrorMessage(
			"Graph generation failed: " + error.message
		);

	}

}

/*
========================================
Generate Folder Tree Graph
========================================
*/
async function generateTree() {

	const workspaceFolders = vscode.workspace.workspaceFolders;

	console.log("Sending folder tree request to backend...");

	if (!workspaceFolders) {
		vscode.window.showErrorMessage("Open a project first");
		return;
	}

	const projectPath = workspaceFolders[0].uri.fsPath;

	try {

		// Generate both tree and graph so switching views works without re-running the extension
		const [tree] = await Promise.all([
			callTreeApi(projectPath),
			callGraphApi(projectPath).catch((e) =>
				console.warn("Graph generation in background failed:", e.message)
			),
		]);

		console.log("Tree Nodes:", tree.nodes.length);
		console.log("Tree Edges:", tree.edges.length);

		vscode.window.showInformationMessage(
			`Folder tree created: ${tree.nodes.length} folders/files`
		);

		vscode.env.openExternal(
			vscode.Uri.parse("http://localhost:5173/folder")
		);

	} catch (error: any) {

		console.error("Tree error:", error);

		vscode.window.showErrorMessage(
			"Tree generation failed: " + error.message
		);

	}

}

/*
========================================
Extension Activation
========================================
*/
export function activate(context: vscode.ExtensionContext) {

	console.log("Code Graph Extension Activated");

	/*
	----------------------------------------
	Register Webview Sidebar (NEW)
	----------------------------------------
	*/
	const provider = new CodeGraphWebviewProvider(context);

	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(
			"codeGraphView",
			provider
		)
	);

	/*
	----------------------------------------
	Command 1
	----------------------------------------
	*/
	const generateGraphCommand = vscode.commands.registerCommand(
		'code-graph.generateGraph',
		async () => {

			console.log("DEPENDENCY GRAPH COMMAND TRIGGERED");

			vscode.window.showInformationMessage(
				"Generating dependency graph..."
			);

			await generateGraph(true);

		}
	);

	context.subscriptions.push(generateGraphCommand);

	/*
	----------------------------------------
	Command 2
	----------------------------------------
	*/
	const generateTreeCommand = vscode.commands.registerCommand(
		'code-graph.generateTree',
		async () => {

			console.log("TREE GRAPH COMMAND TRIGGERED");

			vscode.window.showInformationMessage(
				"Generating folder tree..."
			);

			await generateTree();

		}
	);

	context.subscriptions.push(generateTreeCommand);

	/*
	----------------------------------------
	File Watchers
	----------------------------------------
	*/
	vscode.workspace.onDidSaveTextDocument(() => {
		console.log("File saved → scheduling graph update");
		scheduleGraphUpdate();
	});

	vscode.workspace.onDidCreateFiles(() => {
		console.log("File created → scheduling graph update");
		scheduleGraphUpdate();
	});

	vscode.workspace.onDidDeleteFiles(() => {
		console.log("File deleted → scheduling graph update");
		scheduleGraphUpdate();
	});
}

/*
========================================
Deactivate
========================================
*/
export function deactivate() {}