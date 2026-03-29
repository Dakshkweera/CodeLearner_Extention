import express from "express";
import { generateGraph, getLatestGraph } from "./controllers/graphController";

const router = express.Router();

router.post("/graph/local", generateGraph);
router.get("/graph/latest", getLatestGraph);

export default router;