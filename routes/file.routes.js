const express = require("express");
const {
  uploadSingleFile,
  listFiles,
  streamById,
  streamByFilename,
  deleteFile,
} = require("../controllers/file.controller");
const { upload } = require("../middleware/upload.middleware");

const router = express.Router();

router.post("/upload", upload.single("file"), uploadSingleFile);
router.get("/", listFiles);
router.get("/:id", streamById);
router.get("/name/:filename", streamByFilename);
router.delete("/:id", deleteFile);

module.exports = router;
