import { Router } from "express";
import {
  create,
  history,
  index,
  send,
} from "../controllers/conversation.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";

const router = Router();

router.use(authenticate);
router.post("/", create);
router.get("/", index);
router.get("/:id/messages", history);
router.post("/:id/messages", send);

export default router;
