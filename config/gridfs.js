const { GridFSBucket } = require("mongodb");
const mongoose = require("mongoose");

let gridFSBucket;

const createGridFSBucket = () => {
  if (gridFSBucket) {
    return gridFSBucket;
  }

  if (!mongoose.connection?.db) {
    return null;
  }

  gridFSBucket = new GridFSBucket(mongoose.connection.db, {
    bucketName: "uploads",
  });

  console.log("[GridFS] Bucket initialized: uploads");
  return gridFSBucket;
};

const initGridFS = () => {
  // Initialize immediately when already connected, otherwise on first open.
  if (mongoose.connection.readyState === 1) {
    createGridFSBucket();
    return;
  }

  mongoose.connection.once("open", () => {
    createGridFSBucket();
  });
};

const getGridFSBucket = () => {
  if (!gridFSBucket) {
    createGridFSBucket();
  }

  if (!gridFSBucket) {
    const error = new Error("GridFS bucket is not initialized yet.");
    error.statusCode = 503;
    error.isOperational = true;
    throw error;
  }

  return gridFSBucket;
};

module.exports = {
  initGridFS,
  getGridFSBucket,
};
