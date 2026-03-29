import express from "express";
import { getLocalGraph } from "../controllers/localGraphController";

const router = express.Router();

router.post("/", getLocalGraph);

export default router;