
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Middleware
app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
  })
);

app.use(express.json());

// Socket.IO configuration
const io = new Server(httpServer, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

// Backend home route
app.get("/", (req, res) => {
  res.send("Mentor-Student Platform Backend is Running!");
});

// Backend health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is working successfully!",
    project: "1-on-1 Mentor-Student Platform",
  });
});

// Socket.IO connection
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Join a particular session room
  socket.on("join-session", (sessionId) => {
    if (
      typeof sessionId !== "string" ||
      sessionId.trim().length === 0
    ) {
      return;
    }

    const roomName = `session-${sessionId}`;

    socket.join(roomName);

    console.log(`Socket ${socket.id} joined ${roomName}`);

    // Notify the other participant
    socket.to(roomName).emit("peer-joined", {
      from: socket.id,
    });
  });

  // Notify the other participant that camera/microphone
  // media is ready
  socket.on("peer-media-ready", (payload) => {
    const sessionId = payload?.sessionId;

    if (
      typeof sessionId !== "string" ||
      sessionId.trim().length === 0
    ) {
      return;
    }

    const roomName = `session-${sessionId}`;

    socket.to(roomName).emit("peer-media-ready", {
      from: socket.id,
    });

    console.log(`Media ready from ${socket.id} in ${roomName}`);
  });

  // Forward WebRTC offer
  socket.on("webrtc-offer", (data) => {
    if (!data?.sessionId || !data?.offer) {
      return;
    }

    const roomName = `session-${data.sessionId}`;

    socket.to(roomName).emit("webrtc-offer", {
      offer: data.offer,
      from: socket.id,
    });

    console.log(`WebRTC offer sent in ${roomName}`);
  });

  // Forward WebRTC answer
  socket.on("webrtc-answer", (data) => {
    if (!data?.sessionId || !data?.answer) {
      return;
    }

    const roomName = `session-${data.sessionId}`;

    socket.to(roomName).emit("webrtc-answer", {
      answer: data.answer,
      from: socket.id,
    });

    console.log(`WebRTC answer sent in ${roomName}`);
  });

  // Forward ICE candidates
  socket.on("webrtc-ice-candidate", (data) => {
    if (!data?.sessionId || !data?.candidate) {
      return;
    }

    const roomName = `session-${data.sessionId}`;

    socket.to(roomName).emit("webrtc-ice-candidate", {
      candidate: data.candidate,
      from: socket.id,
    });
  });

  // Handle disconnection
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// Start backend server
const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});
