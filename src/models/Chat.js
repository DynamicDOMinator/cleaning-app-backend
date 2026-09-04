const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderRole: { type: String },
    content: { type: String, trim: true },
    type: { type: String, enum: ['text', 'image', 'location', 'system'], default: 'text' },
    mediaUrl: { type: String },
    mediaPublicId: { type: String },
    location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    deletedAt: { type: Date, default: null },
    replyTo: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
  },
  { timestamps: true }
);

messageSchema.index({ chat: 1, createdAt: 1 });

const chatSchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    type: { type: String, enum: ['order_chat', 'support'], default: 'order_chat' },
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
    lastMessageAt: { type: Date },
    isActive: { type: Boolean, default: true },
    unreadCount: { type: Map, of: Number, default: {} }, // { userId: count }
  },
  { timestamps: true }
);

chatSchema.index({ participants: 1 });
chatSchema.index({ order: 1 });

const Chat = mongoose.model('Chat', chatSchema);
const Message = mongoose.model('Message', messageSchema);

module.exports = { Chat, Message };
