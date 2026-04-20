const multer = require("multer")


const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB
    },
    fileFilter: (req, file, cb) => {
        // Only allow PDFs because we parse using pdf-parse.
        if (file.mimetype === "application/pdf") {
            return cb(null, true)
        }
        const err = new Error("Only PDF files are supported for resume upload.")
        err.code = "UNSUPPORTED_FILE_TYPE"
        return cb(err)
    },
})


module.exports = upload