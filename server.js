const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const multer = require("multer");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));
app.use("/uploads", express.static("uploads"));

/* =========================
   MULTER CONFIG
========================= */
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueName + ext);
  }
});

const upload = multer({ storage });

/* =========================
   CREATE ROOM
========================= */
app.get("/create-room", (req, res) => {
  const roomId = Math.floor(100 + Math.random() * 900).toString();
  res.json({ roomId });
});

/* =========================
   FILE UPLOAD
========================= */
app.post("/upload", upload.single("file"), (req, res) => {
  const { roomId, senderId } = req.body;

  io.to(roomId).emit("chat-message", {
    type: "file",
    url: "/uploads/" + req.file.filename,
    sender: "Anonymous",
    senderId
  });

  res.sendStatus(200);
});

/* =========================
   SOCKET
========================= */
io.on("connection", socket => {

  socket.on("join-room", ({ roomId }) => {
    socket.join(roomId);
  });

  socket.on("send-message", ({ roomId, text }) => {
    io.to(roomId).emit("chat-message", {
      type: "text",
      sender: "Anonymous",
      text,
      senderId: socket.id
    });
  });

});

/* =========================
   SERVER (PORT FIX ✅)
========================= */
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log("✅ Server running on port", PORT);
});
