
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";

dotenv.config();

const app = express();
const httpServer = createServer(app);

const allowedOrigins = [
  "http://localhost:3000",
  process.env.FRONTEND_URL,
].filter(Boolean);

// Middleware
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  })
);

app.use(express.json());

// Socket.IO configuration
const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
  },
});

// Backend home route
app.get("/", (req, res) => {
  res.send("Mentor-Student Platform Backend is Running!");
});


// Code execution API - JDoodle
app.post("/api/execute", async (req, res) => {
  try {
    const { source_code, language_id, stdin = "" } = req.body;

    if (
      typeof source_code !== "string" ||
      !Number.isInteger(language_id)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid code or language.",
      });
    }

    const clientId = process.env.JDOODLE_CLIENT_ID;
    const clientSecret = process.env.JDOODLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return res.status(500).json({
        success: false,
        message: "JDoodle credentials are not configured.",
      });
    }

    // Map existing frontend language IDs to JDoodle
    const languages = {
      63: { language: "nodejs", versionIndex: "7" },
      74: { language: "typescript", versionIndex: "1" },
      71: { language: "python3", versionIndex: "6" },
      62: { language: "java", versionIndex: "6" },
      50: { language: "c", versionIndex: "7" },
      54: { language: "cpp", versionIndex: "7" },
    };

    const selectedLanguage = languages[language_id];

    if (!selectedLanguage) {
      return res.status(400).json({
        success: false,
        message: "Unsupported programming language.",
      });
    }

    const response = await fetch(
      "https://api.jdoodle.com/v1/execute",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          clientId,
          clientSecret,
          script: source_code,
          stdin,
          language: selectedLanguage.language,
          versionIndex: selectedLanguage.versionIndex,
        }),
        signal: AbortSignal.timeout(30000),
      }
    );

    const responseText = await response.text();

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      console.error(
        "JDoodle returned non-JSON response:",
        response.status,
        responseText.slice(0, 300)
      );

      return res.status(502).json({
        success: false,
        message: "JDoodle service returned an invalid response.",
      });
    }

    if (!response.ok || result.statusCode !== 200) {
      console.error("JDoodle API error:", response.status, result);

      return res.status(502).json({
        success: false,
        message: result.error || "Code execution failed.",
      });
    }

    return res.status(200).json({
      success: true,
      output: result.output || result.error || "",
      error: "",
      status: "Executed",
    });

  } catch (error) {
    console.error("JDoodle execution error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to connect to JDoodle.",
    });
  }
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
