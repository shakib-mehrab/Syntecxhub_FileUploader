require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const { initGridFS } = require("./config/gridfs");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();
  initGridFS();

  app.listen(PORT, () => {
    console.log(`[Server] Listening on port ${PORT}`);
  });
};

startServer();
