import mongoose from "mongoose";
import {
  getNumberUnseenMessagesService,
  markConversationSeenService,
  sendMessageService,
  summarizeConversationService,
} from "./message.service.js";
import { getIO } from "../../socket.js";

const emitUnreadCountForUser = async ({ io, conversationId, userId }) => {
  const unseenCount = await getNumberUnseenMessagesService({ conversationId, viewerId: userId });
  if (typeof unseenCount !== "number") return;

  io.to(`user:${userId}`).emit("unread_messages_count_updated", {
    conversationId,
    unseenCount,
  });
};

export const sendMessage = async (req, res) => {
  try {
    const { conversationId, text } = req.body ?? {};
    const senderId = req.user?.id;

    if (!senderId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!conversationId || !text) {
      return res.status(400).json({ message: "conversationId and text are required" });
    }

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ message: "Invalid conversationId" });
    }

    const normalizedText = String(text).trim();
    if (!normalizedText) {
      return res.status(400).json({ message: "text cannot be empty" });
    }

    const payload = await sendMessageService({
      conversationId,
      senderId,
      text: normalizedText,
    });

    if (payload.error === "conversation_not_found") {
      return res.status(404).json({ message: "conversation not found" });
    }

    if (payload.error === "forbidden_sender") {
      return res.status(403).json({ message: "You are not a participant of this conversation" });
    }

    const io = getIO();
    if (io) {
      io.to(`conversation:${conversationId}`).emit("new_message", payload.message);

      io.to(`conversation:${conversationId}`).emit("last_message_updated", {
        conversationId,
        lastMessage: {
          text: payload.message.text,
          senderId: payload.message.senderId,
          createdAt: payload.message.createdAt,
        },
      });

      payload.participants.forEach((participantId) => {
        io.to(`user:${participantId.toString()}`).emit("conversation_updated", {
          conversationId,
          lastMessage: {
            text: payload.message.text,
            senderId: payload.message.senderId,
            createdAt: payload.message.createdAt,
          },
        });

        if (participantId.toString() !== senderId.toString()) {
          io.to(`user:${participantId.toString()}`).emit("message_notification", {
            conversationId,
            message: payload.message,
            senderId: payload.message.senderId?._id ?? payload.message.senderId,
            text: payload.message.text,
            createdAt: payload.message.createdAt,
          });
        }
      });

      await Promise.all(
        payload.participants.map((participantId) =>
          emitUnreadCountForUser({
            io,
            conversationId,
            userId: participantId.toString(),
          })
        )
      );
    }

    return res.status(201).json(payload.message);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const markConversationSeen = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const viewerId = req.user?.id;

    if (!viewerId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ message: "Invalid conversationId" });
    }

    const payload = await markConversationSeenService({ conversationId, viewerId });

    if (payload.error === "conversation_not_found") {
      return res.status(404).json({ message: "conversation not found" });
    }

    if (payload.error === "forbidden_viewer") {
      return res.status(403).json({ message: "You are not a participant of this conversation" });
    }

    const io = getIO();
    if (io) {
      // Notify only the other participant(s), not the user who marked seen.
      payload.participants.forEach((participantId) => {
        if (participantId.toString() === viewerId.toString()) return;

        io.to(`user:${participantId.toString()}`).emit("messages_seen", {
          conversationId,
          viewerId,
          seenCount: payload.seenCount,
          seenAt: payload.seenAt,
          newestSeenMessageId: payload.newestSeenMessageId,
        });
      });

      await emitUnreadCountForUser({
        io,
        conversationId,
        userId: viewerId.toString(),
      });
    }

    return res.json({
      message: "Messages marked as seen",
      conversationId,
      seenCount: payload.seenCount,
      seenAt: payload.seenAt,
      newestSeenMessageId: payload.newestSeenMessageId,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getNumberUnseenMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const viewerId = req.user?.id;

    if (!viewerId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ message: "Invalid conversationId" });
    }

    const payload = await getNumberUnseenMessagesService({ conversationId, viewerId });

    if (payload?.error === "conversation_not_found") {
      return res.status(404).json({ message: "conversation not found" });
    }

    if (payload?.error === "forbidden_viewer") {
      return res.status(403).json({ message: "You are not a participant of this conversation" });
    }

    return res.json({
      conversationId,
      unseenCount: payload,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const summarizeConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const viewerId = req.user?.id;

    if (!viewerId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ message: "Invalid conversationId" });
    }

    const payload = await summarizeConversationService({ conversationId, viewerId });

    if (payload?.error === "conversation_not_found") {
      return res.status(404).json({ message: "conversation not found" });
    }

    if (payload?.error === "forbidden_viewer") {
      return res.status(403).json({ message: "You are not a participant of this conversation" });
    }

    return res.json(payload);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
