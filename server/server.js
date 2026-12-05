import express from "express";
import "dotenv/config";
import cors from "cors";
import http from "http";
import {connectDB} from "./lib/db.js";
import userRouter from "./routes/userRoutes.js"
import messageRouter from "./routes/messageRoutes.js";
import { Server } from "socket.io";

//create express app and http server
const app = express();
const server = http.createServer(app);

//initialize the socket.io
export const io = new Server(server, {
    cors: {
        origin: "https://quick-chat-beta-six.vercel.app"
    }
});


//store online users
export const userSocketMap={}; //{userid : socketId}

//socket.io connection handler
io.on("connection",(socket)=>{
    const userId = socket.handshake.query.userId;
    console.log("User connection ", userId);

    if(userId) userSocketMap[userId] = socket.id;

    //emit online users to all connected clients
    io.emit("getOnlineUsers",Object.keys(userSocketMap));

    socket.on("disconnect", ()=>{
        console.log("user Disconnected",userId);
        delete userSocketMap[userId];
        io.emit("getOnlineUsers", Object.keys(userSocketMap))
        
    })
})

//middleware setup

app.use(express.json({ limit: "4mb" }));
app.use(cors());




//Router setup
app.use("/api/status", (req, res) => res.send("server is running"));
app.use("/api/auth",userRouter);
app.use("/api/messages",messageRouter);

//connect to mongodb

await connectDB();

//define port number
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log("server is running on port " + PORT));