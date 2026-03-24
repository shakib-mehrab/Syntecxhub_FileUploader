const { Readable } = require("stream");
const mongoose = require("mongoose");
const { getGridFSBucket } = require("../config/gridfs");
const { AppError, isValidObjectId, parsePagination } = require("../utils/validators");

const getFilesCollection = () => mongoose.connection.db.collection("uploads.files");

const streamBufferToGridFS = (buffer, uploadStream, fileName) =>
  new Promise((resolve, reject) => {
    const totalBytes = buffer.length;
    const chunkSize = 256 * 1024;
    let uploadedBytes = 0;

    const source = new Readable({
      read() {
        for (let i = 0; i < totalBytes; i += chunkSize) {
          const end = Math.min(i + chunkSize, totalBytes);
          const chunk = buffer.subarray(i, end);
          uploadedBytes += chunk.length;

          this.push(chunk);

          const progress = ((uploadedBytes / totalBytes) * 100).toFixed(2);
          console.log(`[Upload Progress] ${fileName}: ${uploadedBytes}/${totalBytes} bytes (${progress}%)`);
        }

        this.push(null);
      },
    });

    source.pipe(uploadStream);

    uploadStream.on("error", reject);
    uploadStream.on("finish", resolve);
  });

const uploadSingleFile = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError("No file uploaded. Use field name 'file'.", 400);
    }

    const bucket = getGridFSBucket();
    const fileName = `${Date.now()}-${req.file.originalname.replace(/\s+/g, "_")}`;

    const uploadStream = bucket.openUploadStream(fileName, {
      contentType: req.file.mimetype,
      metadata: {
        originalName: req.file.originalname,
      },
    });

    console.log(`[Upload] Started: ${fileName}`);
    await streamBufferToGridFS(req.file.buffer, uploadStream, fileName);
    console.log(`[Upload] Completed: ${fileName} (${uploadStream.length} bytes)`);

    return res.status(201).json({
      success: true,
      message: "File uploaded successfully.",
      data: {
        id: uploadStream.id,
        filename: uploadStream.filename,
        size: uploadStream.length,
        contentType: req.file.mimetype,
      },
    });
  } catch (error) {
    return next(error);
  }
};

const listFiles = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const filesCollection = getFilesCollection();

    const [files, total] = await Promise.all([
      filesCollection
        .find({}, { projection: { filename: 1, length: 1, uploadDate: 1, contentType: 1, metadata: 1 } })
        .sort({ uploadDate: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
      filesCollection.countDocuments(),
    ]);

    const mappedFiles = files.map((file) => ({
      id: file._id,
      filename: file.filename,
      size: file.length,
      uploadDate: file.uploadDate,
      contentType: file.contentType,
      metadata: file.metadata,
    }));

    return res.status(200).json({
      success: true,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: mappedFiles,
    });
  } catch (error) {
    return next(error);
  }
};

const streamById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new AppError("Invalid file id format.", 400);
    }

    const objectId = new mongoose.Types.ObjectId(id);
    const filesCollection = getFilesCollection();
    const file = await filesCollection.findOne({ _id: objectId });

    if (!file) {
      throw new AppError("File not found.", 404);
    }

    res.setHeader("Content-Type", file.contentType || "application/octet-stream");
    res.setHeader("Content-Disposition", `inline; filename=\"${file.filename}\"`);

    const bucket = getGridFSBucket();
    const downloadStream = bucket.openDownloadStream(objectId);

    downloadStream.on("error", (error) => next(error));
    downloadStream.pipe(res);
  } catch (error) {
    return next(error);
  }
};

const streamByFilename = async (req, res, next) => {
  try {
    const { filename } = req.params;

    const filesCollection = getFilesCollection();
    const file = await filesCollection.findOne({ filename });

    if (!file) {
      throw new AppError("File not found.", 404);
    }

    res.setHeader("Content-Type", file.contentType || "application/octet-stream");
    res.setHeader("Content-Disposition", `inline; filename=\"${file.filename}\"`);

    const bucket = getGridFSBucket();
    const downloadStream = bucket.openDownloadStreamByName(filename);

    downloadStream.on("error", (error) => next(error));
    downloadStream.pipe(res);
  } catch (error) {
    return next(error);
  }
};

const deleteFile = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      throw new AppError("Invalid file id format.", 400);
    }

    const objectId = new mongoose.Types.ObjectId(id);
    const filesCollection = getFilesCollection();
    const file = await filesCollection.findOne({ _id: objectId });

    if (!file) {
      throw new AppError("File not found.", 404);
    }

    const bucket = getGridFSBucket();
    await bucket.delete(objectId);

    console.log(`[Delete] File removed: ${file.filename} (${id})`);

    return res.status(200).json({
      success: true,
      message: "File deleted successfully.",
      data: {
        id,
        filename: file.filename,
      },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  uploadSingleFile,
  listFiles,
  streamById,
  streamByFilename,
  deleteFile,
};
