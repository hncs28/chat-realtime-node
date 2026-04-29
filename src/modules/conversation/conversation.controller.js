import {
  getMyConversationsService,
  getConversationBetweenUsersService,
  getMessagesByConversationService,
  getOrCreateConversationBetweenUsersService,
  createGroupConversationService,
} from "./conversation.service.js";

export const getMyConversations = async (req, res) => {
  try {
    const conversations = await getMyConversationsService(req.user.id);
    return res.json(conversations);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getConversationBetweenUsers = async (req, res) => {
  try {
    const { userId, otherUserId } = req.query ?? {};

    if (!userId || !otherUserId) {
      return res.status(400).json({ message: "userId and otherUserId are required" });
    }

    const conversation = await getConversationBetweenUsersService(userId, otherUserId);
    if (!conversation) {
      return res.status(404).json({ message: "conversation not found" });
    }

    return res.json(conversation);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getOrCreateConversationBetweenUsers = async (req, res) => {
  try {
    const { userId, otherUserId } = req.body ?? {};

    if (!userId || !otherUserId) {
      return res.status(400).json({ message: "userId and otherUserId are required" });
    }

    if (`${userId}` === `${otherUserId}`) {
      return res.status(400).json({ message: "userId and otherUserId must be different" });
    }

    const { conversation, created } = await getOrCreateConversationBetweenUsersService(
      userId,
      otherUserId
    );

    if (created) {
      return res.status(201).json(conversation);
    }

    return res.json(conversation);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getConversationMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const page = Number.parseInt(req.query.page ?? "1", 10);
    const limit = Number.parseInt(req.query.limit ?? "20", 10);

    if (!conversationId) {
      return res.status(400).json({ message: "conversationId is required" });
    }

    if (Number.isNaN(page) || page < 1 || Number.isNaN(limit) || limit < 1 || limit > 100) {
      return res
        .status(400)
        .json({ message: "page must be >= 1 and limit must be between 1 and 100" });
    }

    const payload = await getMessagesByConversationService(conversationId, { page, limit });
    return res.json(payload);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const createGroupConversation = async (req, res) => {
  try {
    const groupName = `${req.body?.groupName ?? ""}`.trim();
    const participantIds = Array.isArray(req.body?.participantIds) ? req.body.participantIds : [];
    const uniqueParticipantIds = [...new Set(participantIds.map((id) => `${id}`.trim()).filter(Boolean))];

    if (!groupName) {
      return res.status(400).json({ message: "groupName is required" });
    }

    if (uniqueParticipantIds.length < 3) {
      return res
        .status(400)
        .json({ message: "participantIds must include at least 3 unique user ids" });
    }

    const conversation = await createGroupConversationService({
      participantIds: uniqueParticipantIds,
      groupName,
    });
    return res.status(201).json(conversation);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
