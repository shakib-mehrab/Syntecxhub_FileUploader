# File Uploader API (Express + MongoDB GridFS)

Production-ready REST API for file upload, storage, retrieval, and deletion using:
- Node.js
- Express.js
- MongoDB + Mongoose
- GridFSBucket (native `mongodb` driver)
- Multer

## Project Structure

```txt
Syntecxhub_FileUploader/
├─ app.js
├─ server.js
├─ .env
├─ config/
│  ├─ db.js
│  └─ gridfs.js
├─ controllers/
│  └─ file.controller.js
├─ middleware/
│  ├─ upload.middleware.js
│  └─ error.middleware.js
├─ routes/
│  └─ file.routes.js
├─ utils/
│  └─ validators.js
└─ README.md
```

## Features

- Single file upload (`file` field)
- File type validation (images, pdf, doc, docx)
- File size limit (5MB)
- GridFS bucket: `uploads`
- Stream file by `id` or `filename`
- Delete file by `id`
- Pagination on file list (`page`, `limit`)
- Centralized error handling
- Meaningful request and operational logs

## Prerequisites

- Node.js 18+
- MongoDB running locally or in cloud

## Environment Variables

Create/update `.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/fileUploaderDB
```

## Install and Run

```bash
npm install
npm run dev
```

You should see logs similar to:
- `[DB] MongoDB connected: ...`
- `[GridFS] Bucket initialized: uploads`
- `[Server] Listening on port 5000`

## API Base URL

`http://localhost:5000`

## Health Check

```powershell
curl.exe "http://localhost:5000/health"
```

Expected:
- `200 OK`
- JSON with `success: true`

## API Endpoints

### 1) Upload File

- **Method:** `POST`
- **URL:** `/api/files/upload`
- **Content-Type:** `multipart/form-data`
- **Field name:** `file`

```powershell
curl.exe -X POST "http://localhost:5000/api/files/upload" -H "Accept: application/json" -F "file=@D:\path\to\your\sample.pdf"
```

Success response (example):

```json
{
  "success": true,
  "message": "File uploaded successfully.",
  "data": {
    "id": "65f...",
    "filename": "1711-sample.pdf",
    "size": 12345,
    "contentType": "application/pdf"
  }
}
```

### 2) List Files (Paginated)

- **Method:** `GET`
- **URL:** `/api/files?page=1&limit=10`

```powershell
curl.exe "http://localhost:5000/api/files?page=1&limit=10"
```

Success response includes:
- `page`, `limit`, `total`, `totalPages`
- `data` array of file metadata

### 3) Get/Stream File by ID

- **Method:** `GET`
- **URL:** `/api/files/:id`

Stream to disk:

```powershell
curl.exe -L "http://localhost:5000/api/files/<FILE_ID>" --output downloaded-file
```

### 4) Get/Stream File by Filename

- **Method:** `GET`
- **URL:** `/api/files/name/:filename`

```powershell
curl.exe -L "http://localhost:5000/api/files/name/<FILENAME>" --output downloaded-by-name
```

### 5) Delete File by ID

- **Method:** `DELETE`
- **URL:** `/api/files/:id`

```powershell
curl.exe -X DELETE "http://localhost:5000/api/files/<FILE_ID>"
```

Expected:
- `200 OK`
- confirmation payload

## Error Responses

### Invalid file type
- `400 Bad Request`
- Message: `Invalid file type. Allowed: images, PDF, DOC, DOCX.`

### File too large
- `413 Payload Too Large`
- Message: `File too large. Maximum allowed size is 5MB.`

### Invalid ObjectId
- `400 Bad Request`
- Message: `Invalid file id format.`

### File not found
- `404 Not Found`
- Message: `File not found.`

### Database/internal errors
- `500 Internal Server Error`

## Quick Test Flow

1. Start MongoDB.
2. Run `npm run dev`.
3. Call health endpoint.
4. Upload a file and copy returned `id` and `filename`.
5. List files.
6. Stream by `id`.
7. Stream by `filename`.
8. Delete by `id`.

## Notes

- Bucket name is fixed as `uploads`.
- Uploads are stored in:
  - `uploads.files`
  - `uploads.chunks`
- If you get `503 GridFS bucket is not initialized yet`, restart API and ensure DB connection is successful before requests.
