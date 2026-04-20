const mongoose = require("mongoose")



async function connectToDB() {

    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing in environment variables.")
        }

        mongoose.set("bufferCommands", false)

        await mongoose.connect(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 5000,
        })

        console.log("Connected to Database")
    }
    catch (err) {
        console.error("Database connection failed:", err?.message || err)
        throw err
    }
}

module.exports = connectToDB