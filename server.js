// server.js
const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");

// ========== Setup ==========
const app = express();
const server = http.createServer(app);
const io = require("socket.io")(server, {
  cors: {
    origin: "*", // or "http://localhost:19006" for Expo
    methods: ["GET", "POST"],
  },
  transports: ["websocket", "polling"], // helps RN
});

app.use(cors());
app.use(express.json());

// ========== MongoDB ==========
mongoose.connect("mongodb://127.0.0.1:27017/chatApp", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const MessageSchema = new mongoose.Schema({
  username: String,
  message: String,
  createdAt: { type: Date, default: Date.now },
});

const Message = mongoose.model("Message", MessageSchema);

// ========== API ==========
app.get("/", (req, res) => {
  res.send("🚀 Chat server running...");
});

// Fetch old messages
app.get("/messages", async (req, res) => {
  const messages = await Message.find().sort({ createdAt: 1 }).limit(50);
  res.json(messages);
});

// ========== Socket.IO ==========
io.on("connection", (socket) => {
  console.log("🟢 A user connected: " + socket.id);

  // Join Room
  socket.on("join", (userId) => {
    socket.userId = userId;
    console.log(`👤 ${userId} joined the chat`);
  });

  // When frontend sends message
  socket.on("sendMessage", async (data) => {
    const { senderId, receiverId, text } = data;

    // Save in DB
    const newMessage = new Message({ username: senderId, message: text });
    await newMessage.save();

    // Send to all connected clients
    io.emit("receiveMessage", {
      senderId,
      receiverId,
      text,
      createdAt: newMessage.createdAt,
    });
  });

  socket.on("disconnect", () => {
    console.log("🔴 A user disconnected: " + socket.id);
  });
});

// ========== Start Server ==========
const PORT = 5000;
server.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
