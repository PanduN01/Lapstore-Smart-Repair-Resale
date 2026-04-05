// nosemgrep: javascript.lang.security.audit.unsafe-dynamic-method-exec
const { Server } = require("socket.io"); // Standard top-level require, not lazy loading

let io;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: [
        "http://localhost:3000",
        "http://127.0.0.1:3000"
      ],
      methods: ["GET", "POST"],
      credentials: true
    }
  });

  io.on("connection", (socket) => {
    console.log("🔌 Socket connected:", socket.id);

    // Join user's personal room for notifications
    socket.on("join", (userId) => {
      if (userId) {
        socket.join(userId.toString());
        console.log(`👤 User ${userId} joined their room`);
      }
    });

    // Join a specific inquiry chat room for real-time messages
    socket.on("inquiry:join", (inquiryId) => {
      if (inquiryId) {
        const room = `inquiry:${inquiryId}`;
        socket.join(room);
        console.log(`💬 Socket ${socket.id} joined inquiry room: ${room}`);
      }
    });

    // Leave inquiry chat room
    socket.on("inquiry:leave", (inquiryId) => {
      if (inquiryId) {
        socket.leave(`inquiry:${inquiryId}`);
      }
    });

    socket.on("disconnect", () => {
      console.log("🔌 Socket disconnected:", socket.id);
    });
  });
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized!");
  }
  return io;
};

module.exports = { initSocket, getIO };