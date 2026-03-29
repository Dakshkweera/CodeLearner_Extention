import express from "express";
import { getLatestGraph } from "../controllers/localGraphController";

const router = express.Router();

router.get("/latest", getLatestGraph);

export default router;