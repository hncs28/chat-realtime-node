import Conversation from "./conversation.model.js";
import Message from "../message/message.model.js";

export const getMyConversationsService = async (userId) => {
  return await Conversation.find({ participants: userId })
    .populate("participants", "name email")
    .populate({ path: "lastMessage.senderId", select: "name email" })
    .sort({ updatedAt: -1 });
};

export const getConversationBetweenUsersService = async (userId, otherUserId) => {
  return await Conversation.findOne({
    participants: { $all: [userId, otherUserId], $size: 2 },
  }).populate("participants", "name email");
};

export const getOrCreateConversationBetweenUsersService = async (userId, otherUserId) => {
  const existingConversation = await Conversation.findOne({
    participants: { $all: [userId, otherUserId], $size: 2 },
  }).populate("participants", "name email");

  if (existingConversation) {
    return { conversation: existingConversation, created: false };
  }

  const conversation = await Conversation.create({
    participants: [userId, otherUserId],
  });

  const populatedConversation = await Conversation.findById(conversation._id).populate(
    "participants",
    "name email"
  );

  return { conversation: populatedConversation, created: true };
};

export const createGroupConversationService = async ({ participantIds, groupName }) => {
  const conversation = await Conversation.create({
    isGroup: true,
    groupName,
    participants: participantIds,
  });

  return await Conversation.findById(conversation._id).populate("participants", "name email");
};

export const getMessagesByConversationService = async (conversationId, { page, limit }) => {
  const skip = (page - 1) * limit;

  const [messages, total] = await Promise.all([
    Message.find({ conversationId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("senderId", "name email"),
    Message.countDocuments({ conversationId }),
  ]);

  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit) || 1,
    messages: messages.reverse(),
  };
};

