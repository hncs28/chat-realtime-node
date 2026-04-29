import express from "express";
import { requireAuth } from "../../middleware/auth.js";
import {
  getNumberUnseenMessages,
  markConversationSeen,
  sendMessage,
  summarizeConversation,
} from "./message.controller.js";

const router = express.Router();

router.post("/", requireAuth, sendMessage);
router.patch("/:conversationId/seen", requireAuth, markConversationSeen);
router.get("/:conversationId/unseen", requireAuth, getNumberUnseenMessages);
router.get("/:conversationId/summary", requireAuth, summarizeConversation);

export default router;
