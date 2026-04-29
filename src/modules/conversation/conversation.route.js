import express from "express";
import { requireAuth } from "../../middleware/auth.js";
import {
  getMyConversations,
  getConversationBetweenUsers,
  getOrCreateConversationBetweenUsers,
  getConversationMessages,
  createGroupConversation,
} from "./conversation.controller.js";

const router = express.Router();

router.get("/between", getConversationBetweenUsers);
router.post("/between", getOrCreateConversationBetweenUsers);
router.post("/group", createGroupConversation);
router.get("/my", requireAuth, getMyConversations);
router.get("/:conversationId/messages", getConversationMessages);

export default router;
