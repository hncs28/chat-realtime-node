import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    isGroup: {
      type: Boolean,
      default: false,
    },
    groupName: {
      type: String,
      trim: true,
    },
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    lastMessage: {
      text: String,
      senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
      createdAt: Date,
    },

    seenStatus: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        messageId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Message",
        },
        seenAt: Date,
      },
    ],
  },
  { timestamps: true }
);

// index for faster query
conversationSchema.index({ participants: 1 });

export default mongoose.model("Conversation", conversationSchema);