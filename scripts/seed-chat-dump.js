import dotenv from "dotenv";
import mongoose from "mongoose";

import User from "../src/modules/user/user.model.js";
import Conversation from "../src/modules/conversation/conversation.model.js";
import Message from "../src/modules/message/message.model.js";

dotenv.config();

const CONVERSATIONS_PER_USER = 4;

const CHAT_LINES = [
  "Hey, are you online?",
  "Yes, I'm here. What's up?",
  "I want to test our real-time chat flow.",
  "Perfect, let's send some messages back and forth.",
  "Do you receive this message instantly?",
  "Yes, arrived in less than a second.",
  "Great. I will mark your last message as seen.",
  "Cool. Then we can test unread count later.",
  "Looks good from my side too.",
  "Nice. This seed data should help frontend testing.",
];

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("Missing MONGO_URI in .env");
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");
};

const shuffleInPlace = (arr) => {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

const parseListArg = (prefix) => {
  const entry = process.argv.find((arg) => arg.startsWith(prefix));
  if (!entry) return [];
  return entry
    .slice(prefix.length)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const getRealUsers = async () => {
  const emails = parseListArg("--emails=");
  const userIds = parseListArg("--userIds=");

  if (emails.length > 0 && userIds.length > 0) {
    throw new Error("Use only one filter: --emails=... or --userIds=...");
  }

  if (emails.length > 0) {
    if (emails.length < 2) {
      throw new Error("Provide at least 2 emails in --emails=");
    }

    const users = await User.find({ email: { $in: emails } });
    if (users.length !== emails.length) {
      throw new Error("Some emails were not found in the database");
    }

    return users;
  }

  if (userIds.length > 0) {
    if (userIds.length < 2) {
      throw new Error("Provide at least 2 user ids in --userIds=");
    }

    const users = await User.find({ _id: { $in: userIds } });
    if (users.length !== userIds.length) {
      throw new Error("Some user ids were not found in the database");
    }

    return users;
  }

  const users = await User.find().sort({ createdAt: -1 });
  if (users.length < 2) {
    throw new Error("Need at least 2 existing users in DB before running this seeder");
  }

  return users;
};

const pairKey = (idA, idB) => {
  const a = idA.toString();
  const b = idB.toString();
  return a < b ? `${a}|${b}` : `${b}|${a}`;
};

const buildRandomPairs = (users) => {
  const pairKeySet = new Set();

  for (const user of users) {
    const others = users.filter((u) => !u._id.equals(user._id));
    shuffleInPlace(others);
    const maxPartners = Math.min(CONVERSATIONS_PER_USER, others.length);
    for (let i = 0; i < maxPartners; i += 1) {
      pairKeySet.add(pairKey(user._id, others[i]._id));
    }
  }

  const pairs = [];
  for (const key of pairKeySet) {
    const [left, right] = key.split("|");
    const userA = users.find((u) => u._id.toString() === left);
    const userB = users.find((u) => u._id.toString() === right);
    if (userA && userB) pairs.push([userA, userB]);
  }

  shuffleInPlace(pairs);
  return pairs;
};

const seedOneConversation = async (userA, userB) => {
  await Conversation.deleteMany({
    participants: { $all: [userA._id, userB._id], $size: 2 },
  });

  const conversation = await Conversation.create({
    participants: [userA._id, userB._id],
  });

  const baseTime = Date.now() - CHAT_LINES.length * 60 * 1000;
  let lastMessagePayload = null;

  for (let i = 0; i < CHAT_LINES.length; i += 1) {
    const senderId = i % 2 === 0 ? userA._id : userB._id;
    const otherUserId = i % 2 === 0 ? userB._id : userA._id;
    const createdAt = new Date(baseTime + i * 60 * 1000);

    const seenBy = i === CHAT_LINES.length - 1 ? [senderId] : [senderId, otherUserId];

    const message = await Message.create({
      conversationId: conversation._id,
      senderId,
      text: CHAT_LINES[i],
      seenBy,
      createdAt,
      updatedAt: createdAt,
    });

    lastMessagePayload = {
      text: message.text,
      senderId: message.senderId,
      createdAt: message.createdAt,
    };
  }

  conversation.lastMessage = lastMessagePayload;
  await conversation.save();

  return conversation;
};

const countConversationsPerUser = async (usersList) => {
  const counts = {};
  for (const u of usersList) {
    counts[u._id.toString()] = await Conversation.countDocuments({
      participants: u._id,
    });
  }
  return counts;
};

const main = async () => {
  try {
    await connectDB();

    const users = await getRealUsers();
    const pairs = buildRandomPairs(users);

    if (pairs.length === 0) {
      throw new Error("No conversation pairs to create");
    }

    const created = [];
    for (const [userA, userB] of pairs) {
      const conv = await seedOneConversation(userA, userB);
      created.push(conv);
    }

    const perUser = await countConversationsPerUser(users);

    const minPerUser = Math.min(...Object.values(perUser));
    const maxPerUser = Math.max(...Object.values(perUser));

    console.log("Chat dump inserted successfully");
    console.log(`Users in pool: ${users.length} (${users.map((u) => u.email).join(", ")})`);
    console.log(`Conversations created: ${created.length}`);
    console.log(
      `Per-user conversation count (min ${minPerUser}, max ${maxPerUser}); target ${CONVERSATIONS_PER_USER} each when enough partners exist`
    );
    if (users.length - 1 < CONVERSATIONS_PER_USER) {
      console.log(
        `Note: with only ${users.length} users, each user can have at most ${users.length - 1} distinct 1-to-1 chats.`
      );
    }

    for (const u of users) {
      console.log(`  ${u.email}: ${perUser[u._id.toString()]} conversations`);
    }

    console.log("Tips:");
    console.log("  --emails=a@x.com,b@x.com,c@x.com  subset of users");
    console.log("  --userIds=id1,id2,id3  same");
    console.log("  (no args) uses all users in the database");
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB disconnected");
  }
};

await main();
