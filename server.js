const path = require("path")
require("dotenv").config({
    path: path.join(__dirname, ".env"),
    override: true,
})
const app = require("./src/app")
const connectToDB = require("./src/config/database")

const secret = process.env.JWT_SECRET
console.log(
    "[startup] JWT_SECRET loaded:",
    secret ? `${String(secret).slice(0, 6)}... (len=${String(secret).length})` : "MISSING"
)

;(async () => {
    await connectToDB()

    app.listen(3000, () => {
        console.log("Server is running on port 3000")
    })
})().catch((err) => {
    console.error("Failed to start server:", err?.message || err)
    process.exit(1)
})