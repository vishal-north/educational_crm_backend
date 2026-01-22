# Resource Download Debug Guide

## Issue
Frontend is downloading HTML content instead of the actual file when using the download resource API.

## Debugging Steps

### 1. Test the Debug Endpoint
First, test the debug endpoint to see file information:

```bash
curl -X GET "http://localhost:5000/api/resources/{RESOURCE_ID}/debug" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

This will show you:
- File path information
- Whether the file exists
- File stats (size, etc.)
- MIME type

### 2. Test Direct Download
Test the download endpoint directly in browser or curl:

```bash
curl -X GET "http://localhost:5000/api/resources/{RESOURCE_ID}/download" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  --output downloaded_file.pdf
```

### 3. Check Server Logs
Look for these console logs when downloading:
- "Download file info: ..."
- "Absolute file path: ..."
- Any error messages

## Common Issues & Solutions

### Issue 1: Frontend Not Handling Binary Data
**Problem**: Frontend making regular AJAX request instead of handling file download.

**Solution**: Frontend should either:

#### Option A: Use window.open() or location.href
```javascript
// Simple redirect approach
window.open(`/api/resources/${resourceId}/download`, '_blank');

// Or
window.location.href = `/api/resources/${resourceId}/download`;
```

#### Option B: Use fetch with blob handling
```javascript
const downloadResource = async (resourceId) => {
  try {
    const response = await fetch(`/api/resources/${resourceId}/download`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Download failed');
    }

    // Get the blob
    const blob = await response.blob();
    
    // Get filename from Content-Disposition header
    const contentDisposition = response.headers.get('Content-Disposition');
    const filename = contentDisposition 
      ? contentDisposition.split('filename=')[1].replace(/"/g, '')
      : 'download';

    // Create download link
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    
    // Cleanup
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error('Download error:', error);
  }
};
```

#### Option C: Use axios with responseType
```javascript
const downloadResource = async (resourceId) => {
  try {
    const response = await axios({
      method: 'GET',
      url: `/api/resources/${resourceId}/download`,
      responseType: 'blob',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    // Get filename from Content-Disposition header
    const contentDisposition = response.headers['content-disposition'];
    const filename = contentDisposition 
      ? contentDisposition.split('filename=')[1].replace(/"/g, '')
      : 'download';

    // Create download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Download error:', error);
  }
};
```

### Issue 2: CORS Headers
If using fetch/axios, ensure CORS headers allow file downloads:

```javascript
// In your app.js, make sure CORS is configured properly
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Disposition'] // Important for filename
}));
```

### Issue 3: Authentication Issues
Make sure the Authorization header is properly set:

```javascript
// Check if token is valid
const token = localStorage.getItem('token'); // or however you store it
if (!token) {
  console.error('No authentication token');
  return;
}
```

## Testing Commands

### Get a Resource ID
```bash
# List all resources to get an ID
curl -X GET "http://localhost:5000/api/resources" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Test Debug Endpoint
```bash
# Replace RESOURCE_ID with actual ID
curl -X GET "http://localhost:5000/api/resources/RESOURCE_ID/debug" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Test Download
```bash
# Download file directly
curl -X GET "http://localhost:5000/api/resources/RESOURCE_ID/download" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  --output test_download.pdf
```

## Expected Behavior

### Successful Download Response Headers:
```
Content-Type: application/pdf (or appropriate MIME type)
Content-Disposition: attachment; filename="filename.pdf"
Content-Length: 12345
```

### Successful Download:
- File should download with correct filename
- File should open properly in appropriate application
- No HTML content in the downloaded file

## Troubleshooting

1. **Check server logs** for any errors during download
2. **Verify file exists** using the debug endpoint
3. **Test with curl** to isolate frontend vs backend issues
4. **Check network tab** in browser dev tools to see actual response
5. **Verify authentication** token is valid and has proper permissions

## Backend Improvements Made

1. ✅ Added proper error handling
2. ✅ Added file existence checks
3. ✅ Added debug logging
4. ✅ Used file streams for better performance
5. ✅ Added proper headers (Content-Length, Cache-Control)
6. ✅ Added debug endpoint for troubleshooting

The issue is most likely in the frontend implementation. Use the solutions above to properly handle file downloads in your frontend code.