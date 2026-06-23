const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// ---------- ENSURE uploads FOLDER EXISTS ----------
const uploadDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

// ---------- STATIC FILES ----------
app.use(express.static("public"));
app.use("/uploads", express.static(uploadDir));

// ---------- MULTER CONFIG ----------
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads");
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({ storage });

// ---------- CREATE ROOM ----------
app.get("/create-room", (req, res) => {
  const roomId = Math.floor(100 + Math.random() * 900).toString();
  res.json({ roomId });
});

// ---------- FILE UPLOAD ----------
app.post("/upload", upload.single("file"), (req, res) => {
  const { roomId, senderId } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: "File not received" });
  }

  const fileUrl = `/uploads/${req.file.filename}`;

  io.to(roomId).emit("chat-message", {
    type: "file",
    url: fileUrl,
    filename: req.file.originalname,
    sender: "Anonymous",
    senderId
  });

  res.json({ success: true });
});

// ---------- SOCKET ----------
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

// ---------- START SERVER ----------
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log("✅ Server running on port", PORT);
});
