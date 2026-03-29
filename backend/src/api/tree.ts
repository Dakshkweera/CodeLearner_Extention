import express from "express";
import { generateLocalTree, getLatestTree } from "../controllers/treeController";

const router = express.Router();

router.post("/local", generateLocalTree);

router.get("/latest", getLatestTree);

export default router;