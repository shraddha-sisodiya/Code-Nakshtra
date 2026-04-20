const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")

const app = express()

app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

/* require all the routes here */
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")


/* using all the routes here */
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

/* centralized error handler (multer + generic) */
app.use((err, req, res, next) => {
    if (!err) return next()

    if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
            message: "Resume file too large. Max size is 5MB."
        })
    }

    if (err.code === "UNSUPPORTED_FILE_TYPE") {
        return res.status(415).json({
            message: err.message || "Unsupported file type."
        })
    }

    return res.status(500).json({
        message: "Internal server error."
    })
})



module.exports = app