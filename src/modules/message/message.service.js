import Conversation from "../conversation/conversation.model.js";
import Message from "./message.model.js";
import { summarizeChat } from "./summary.service.js";

export const sendMessageService = async ({ conversationId, senderId, text }) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return { error: "conversation_not_found" };
  }

  const isParticipant = conversation.participants.some((participantId) =>
    participantId.equals(senderId)
  );

  if (!isParticipant) {
    return { error: "forbidden_sender" };
  }

  const message = await Message.create({
    conversationId,
    senderId,
    text,
    // Keep empty until the receiver explicitly marks conversation as seen.
    seenBy: [],
  });

  conversation.lastMessage = {
    text: message.text,
    senderId: message.senderId,
    createdAt: message.createdAt,
  };

  await conversation.save();

  const populatedMessage = await Message.findById(message._id).populate("senderId", "name email");
  return { message: populatedMessage, participants: conversation.participants };
};

export const markConversationSeenService = async ({ conversationId, viewerId }) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return { error: "conversation_not_found" };
  }

  const isParticipant = conversation.participants.some((participantId) =>
    participantId.equals(viewerId)
  );

  if (!isParticipant) {
    return { error: "forbidden_viewer" };
  }

  const result = await Message.updateMany(
    {
      conversationId,
      senderId: { $ne: viewerId },
      seenBy: { $ne: viewerId },
    },
    {
      $addToSet: { seenBy: viewerId },
    }
  );

  const newestSeenMessage = await Message.findOne({
    conversationId,
    senderId: { $ne: viewerId },
    seenBy: viewerId,
  }).sort({ createdAt: -1 });

  let seenAt = null;
  if (newestSeenMessage) {
    seenAt = new Date();
    const currentSeenStatus = conversation.seenStatus ?? [];
    const existingIndex = currentSeenStatus.findIndex((entry) => entry.userId.equals(viewerId));

    if (existingIndex >= 0) {
      currentSeenStatus[existingIndex].messageId = newestSeenMessage._id;
      currentSeenStatus[existingIndex].seenAt = seenAt;
    } else {
      currentSeenStatus.push({
        userId: viewerId,
        messageId: newestSeenMessage._id,
        seenAt,
      });
    }

    conversation.seenStatus = currentSeenStatus;
    await conversation.save();
  }

  return {
    conversationId,
    seenCount: result.modifiedCount ?? 0,
    viewerId,
    seenAt,
    newestSeenMessageId: newestSeenMessage?._id ?? null,
    participants: conversation.participants,
  };
};

export const getNumberUnseenMessagesService = async ({ conversationId, viewerId }) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return { error: "conversation_not_found" };
  }

  const isParticipant = conversation.participants.some((participantId) =>
    participantId.equals(viewerId)
  );

  if (!isParticipant) {
    return { error: "forbidden_viewer" };
  }

  const unseenMessages = await Message.countDocuments({
    conversationId,
    senderId: { $ne: viewerId },
    seenBy: { $ne: viewerId },
  });

  return unseenMessages;
};

export const summarizeConversationService = async ({ conversationId, viewerId }) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return { error: "conversation_not_found" };
  }

  const isParticipant = conversation.participants.some((participantId) =>
    participantId.equals(viewerId)
  );

  if (!isParticipant) {
    return { error: "forbidden_viewer" };
  }

  const messages = await Message.find({ conversationId })
    .sort({ createdAt: -1 })
    .limit(50)
    .populate("senderId", "name")
    .lean();

  if (!messages.length) {
    return {
      conversationId,
      messageCount: 0,
      summary: "No messages to summarize yet.",
    };
  }

  const summaryResult = await summarizeChat(messages.reverse());

  return {
    conversationId,
    messageCount: messages.length,
    summary: summaryResult.summary,
    source: summaryResult.ok ? "ollama" : "fallback",
    errorCode: summaryResult.ok ? null : summaryResult.errorCode,
    detail: summaryResult.ok ? null : summaryResult.detail,
  };
};