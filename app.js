const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.set("view engine", "ejs");

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Socket connection
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Receive location
  socket.on("send-location", (data) => {
    socket.broadcast.emit("receive-location", {
      id: socket.id,
      latitude: data.latitude,
      longitude: data.longitude,
    });
  });

  // Handle disconnect
  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);

    io.emit("user-disconnected", socket.id);
  });
});

app.get("/", (req, res) => {
  res.render("index");
});

server.listen(3000, () => {
  console.log("Server running on port 3000");
});
