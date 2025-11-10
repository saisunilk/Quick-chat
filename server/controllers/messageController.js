
//get all user except logged in user

import { error } from "console";
import Message from "../models/Message.js";
import User from "../models/User.js";
import cloudinary from "../lib/cloudinary.js";
import { io, userSocketMap } from "../server.js";

export const getUserForSidebar = async (req, res) => {
    try {
        const userId = req.user._id;
        const filteredUsers = await User.find({ _id: { $ne: userId } }).select("-password");

        // count number of messages not seen
        const unseenMessages = {};
        const promises = filteredUsers.map(async (user) => {
            const messages = await Message.find({ senderId: user._id, receiverId: userId, seen: false });
            if (messages.length > 0) {
                unseenMessages[user._id] = messages.length;
            }
        });
        await Promise.all(promises);

        return res.json({ success: true, users: filteredUsers, unseenMessages });
    } catch (error) {
        console.error(error.message);
        return res.json({ success: false, message: error.message });
    }
};

//get all messages for selected user

export const getMessages = async (req, res) => {
    try {
        const { id: selectedUserId } = req.params;
        const myId = req.user._id;

        const messages = await Message.find({
            $or: [
                { senderId: myId, receiverId: selectedUserId },
                { senderId: selectedUserId, receiverId: myId },
            ],
        }).sort({ createdAt: 1 });

        await Message.updateMany({ senderId: selectedUserId, receiverId: myId, seen: false }, { $set: { seen: true } });

        return res.json({ success: true, messages });
    } catch (error) {
        console.error(error.message);
        return res.json({ success: false, message: error.message });
    }
};

//api to mark message as seen using message id

export const markMessageAsSeen = async(req,res)=>{
    try{
        const {id} = req.params;
        await Message.findByIdAndUpdate (id, {seen: true})
        res.json({success:true})
    }catch(error){
        console.error(error.message);
        return res.json({ success: false, message: error.message });
    }
}

//send message to selected user
export const sendMessage = async(req,res)=>{
    try{
        const {text, image} = req.body;
        const receiverId = req.params.id;
        const senderId=req.user._id;

        let imageUrl;
        if(image){
            const uploadResponse = await cloudinary.uploader.upload(image)
            imageUrl = uploadResponse.secure_url;
        }

        const newMessage = await Message.create({
            senderId,
            receiverId,
            text,
            image:imageUrl

        })

        //emit the new message to receiver's socket 
        const receiverSocketId = userSocketMap[receiverId];
        if(receiverId){
            io.to(receiverSocketId).emit("newMessage", newMessage)
            }
        res.json({success:true, newMessage});

    }catch(error)
    {
        console.error(error.message);
        return res.json({ success: false, message: error.message });
    }
}