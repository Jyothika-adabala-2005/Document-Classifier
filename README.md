# 📁 Document Classifier Website

A complete Node.js + Express web application that automatically classifies uploaded files using MIME type detection and file extension analysis. Built with simplicity, security, and beginner-friendliness in mind.

## 🌟 Features

- **Automatic File Classification**: Upload any file and get it classified into predefined categories
- **9 File Categories**: Image, PDF, Document, Presentation, Spreadsheet, Audio, Video, Compressed, Others
- **MIME Type Detection**: Primary classification using the `mime-types` package
- **Extension Fallback**: Secondary classification using file extensions when MIME type is unavailable
- **Security Features**: 
  - Filename sanitization to prevent directory traversal attacks
  - File size limits (10MB max)
  - Input validation
- **Modern UI**: Clean, responsive design that works on all devices
- **Drag & Drop Support**: Easy file upload with drag and drop functionality
- **Comprehensive Testing**: Unit tests and property-based tests using Jest and fast-check

## 📋 Table of Contents

- [Installation](#installation)
- [Usage](#usage)
- [Project Structure](#project-structure)
- [API Documentation](#api-documentation)
- [Configuration](#configuration)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## 🚀 Installation

### Prerequisites

- Node.js (v14 or higher)
- npm (v6 or higher)

### Steps

1. **Clone or download the repository**
   ```bash
   cd document-classifier
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Verify installation**
   ```bash
   npm test
   ```

## 💻 Usage

### Starting the Server

**Development mode:**
```bash
npm start
```

**Development mode with auto-reload:**
```bash
npm run dev
```

The server will start at `http://localhost:3000`

### Using the Application

1. **Open your browser** and navigate to `http://localhost:3000`

2. **Upload a file**:
   - Click "Choose a file" or drag and drop a file onto the upload area
   - Click "Classify File" button
   - View the classification results

3. **View results**:
   - File category (Image, PDF, Document, etc.)
   - Original filename
   - MIME type
   - File size
   - Server-generated filename

### Supported File Types

| Category | File Types | Extensions |
|----------|-----------|------------|
| **Image** | PNG, JPEG, GIF, BMP, SVG, WebP | .jpg, .jpeg, .png, .gif, .bmp, .svg, .webp |
| **PDF** | PDF documents | .pdf |
| **Document** | Word, Text, RTF | .doc, .docx, .txt, .rtf, .odt |
| **Presentation** | PowerPoint | .ppt, .pptx, .odp |
| **Spreadsheet** | Excel, CSV | .xls, .xlsx, .csv, .ods |
| **Audio** | MP3, WAV, OGG, FLAC | .mp3, .wav, .ogg, .flac, .aac, .m4a |
| **Video** | MP4, AVI, MKV, MOV | .mp4, .avi, .mkv, .mov, .wmv, .flv, .webm |
| **Compressed** | ZIP, RAR, 7Z, TAR, GZIP | .zip, .rar, .7z, .gz, .tar, .bz2 |
| **Others** | All other file types | Any unrecognized extension |

## 📁 Project Structure

```
document-classifier/
├── .kiro/                      # Project metadata
│   └── metadata.json
├── helpers/                    # Utility modules
│   └── classifier.js          # File classification logic
├── public/                     # Static assets
│   ├── script.js              # Client-side JavaScript
│   └── style.css              # Styles
├── routes/                     # API routes
│   └── upload.js              # Upload endpoint handler
├── tests/                      # Test files
│   ├── unit/                  # Unit tests
│   │   ├── classifier.test.js
│   │   ├── upload.test.js
│   │   └── server.test.js
│   └── property/              # Property-based tests
│       ├── classifier.property.test.js
│       ├── upload.property.test.js
│       ├── security.property.test.js
│       └── error-handling.property.test.js
├── uploads/                    # Uploaded files storage
├── views/                      # HTML templates
│   ├── index.html             # Upload page
│   └── result.html            # Results page
├── .gitignore                 # Git ignore rules
├── jest.config.js             # Jest configuration
├── package.json               # Dependencies and scripts
├── README.md                  # This file
└── server.js                  # Main server file
```

## 🔌 API Documentation

### POST /api/upload

Upload and classify a file.

**Request:**
- Method: `POST`
- Content-Type: `multipart/form-data`
- Body: Form data with `file` field

**Success Response (200):**
```json
{
  "success": true,
  "filename": "document_1234567890.pdf",
  "originalName": "document.pdf",
  "category": "PDF",
  "mimeType": "application/pdf",
  "size": 102400
}
```

**Error Responses:**

- **400 Bad Request** - No file uploaded
```json
{
  "success": false,
  "error": "No file uploaded",
  "code": "NO_FILE"
}
```

- **413 Payload Too Large** - File exceeds size limit
```json
{
  "success": false,
  "error": "File too large. Maximum size is 10MB.",
  "code": "FILE_TOO_LARGE"
}
```

- **500 Internal Server Error** - Server error
```json
{
  "success": false,
  "error": "Failed to process file",
  "code": "PROCESSING_ERROR"
}
```

### GET /health

Health check endpoint.

**Response (200):**
```json
{
  "status": "healthy",
  "timestamp": "2024-12-07T10:30:00.000Z",
  "uptime": 3600.5
}
```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the root directory (optional):

```env
# Server configuration
PORT=3000
HOST=localhost
NODE_ENV=development

# Upload configuration
MAX_FILE_SIZE=10485760  # 10MB in bytes
UPLOAD_DIR=./uploads
```

### Default Configuration

If no environment variables are set, the application uses these defaults:
- **Port**: 3000
- **Host**: localhost
- **Max File Size**: 10MB
- **Upload Directory**: ./uploads

## 🧪 Testing

### Run All Tests

```bash
npm test
```

### Run Tests with Coverage

```bash
npm run test:coverage
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Test Structure

The project includes two types of tests:

1. **Unit Tests**: Test specific functionality with concrete examples
   - Located in `tests/unit/`
   - Test individual functions and components

2. **Property-Based Tests**: Test universal properties across many random inputs
   - Located in `tests/property/`
   - Use fast-check library
   - Run 100+ iterations per test

### Test Coverage

The test suite covers:
- ✅ File classification logic (MIME types and extensions)
- ✅ Upload route handling
- ✅ Filename sanitization
- ✅ File size limit enforcement
- ✅ Error handling
- ✅ Server initialization
- ✅ API endpoints

## 🔧 Troubleshooting

### Port Already in Use

**Error**: `EADDRINUSE: address already in use`

**Solution**: Change the port in your `.env` file or stop the process using port 3000:

```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

### File Upload Fails

**Issue**: Files not uploading

**Checklist**:
1. Check file size (must be under 10MB)
2. Verify `uploads/` directory exists and is writable
3. Check browser console for JavaScript errors
4. Verify server is running

### Tests Failing

**Issue**: Tests fail on first run

**Solution**:
1. Ensure all dependencies are installed: `npm install`
2. Clear Jest cache: `npx jest --clearCache`
3. Run tests again: `npm test`

### MIME Type Not Detected

**Issue**: Files classified as "Others" incorrectly

**Solution**: The system uses extension fallback. Ensure the file has a proper extension (e.g., `.jpg`, `.pdf`).

## 📝 Example Usage

### Using cURL

```bash
# Upload a file
curl -X POST http://localhost:3000/api/upload \
  -F "file=@/path/to/your/file.pdf"

# Health check
curl http://localhost:3000/health
```

### Using JavaScript (Fetch API)

```javascript
const formData = new FormData();
formData.append('file', fileInput.files[0]);

fetch('http://localhost:3000/api/upload', {
  method: 'POST',
  body: formData
})
.then(response => response.json())
.then(result => {
  console.log('Category:', result.category);
  console.log('MIME Type:', result.mimeType);
})
.catch(error => console.error('Error:', error));
```

## 🛡️ Security Features

- **Filename Sanitization**: Removes path traversal sequences (`../`, `..\\`)
- **File Size Limits**: Prevents DoS attacks with 10MB limit
- **Input Validation**: Validates all uploads before processing
- **Error Handling**: Graceful error handling without exposing sensitive information
- **No Execution**: Uploaded files are stored without execution permissions

## 🚀 Deployment

### Production Checklist

1. Set `NODE_ENV=production`
2. Configure appropriate file size limits
3. Set up HTTPS
4. Configure CORS if needed
5. Set up file cleanup cron job
6. Configure logging
7. Set up monitoring

### Example Production Start

```bash
NODE_ENV=production PORT=8080 npm start
```

## 📄 License

MIT License - feel free to use this project for learning and development.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## 📧 Support

For questions or issues, please open an issue on the project repository.

---

**Built with ❤️ using Node.js, Express, and Multer**
