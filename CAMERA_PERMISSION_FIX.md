# Camera & Microphone Permission Fix

## What Was Fixed

The video call feature now has a complete permission request and error handling system that properly guides users through granting camera and microphone access.

## Changes Made

### 1. Enhanced Permission Screen (`components/video-permission-screen.tsx`)

**Improved Features:**
- Better error detection with specific error types (NotAllowedError, NotFoundError, etc.)
- Clear, actionable error messages telling users exactly what went wrong
- Retry button when permission is denied
- Step-by-step instructions for fixing permission issues
- Loading state with visual feedback during permission request
- Safe stream cleanup after getting permission

**Error Messages Include:**
- "You denied camera or microphone access. Please allow access in your browser settings and try again."
- "No camera or microphone found. Please check your device."
- "Camera or microphone is being used by another application. Please close other apps and try again."
- "Your browser blocked access for security reasons. Ensure you're using HTTPS."

### 2. Retry Mechanism

When permission is denied, users now see:
- Clear explanation of what went wrong
- Step-by-step instructions:
  1. Click the camera/microphone icon in address bar
  2. Change permissions to "Allow"
  3. Refresh page or click "Try Again"
- A "Try Again" button to retry without page refresh

### 3. Improved Video Page Initialization (`app/interview/video/page.tsx`)

**Features:**
- Retry logic with up to 3 attempts to initialize media
- 500ms delay between retry attempts
- Better error handling and reporting
- Proper stream cleanup

**Flow:**
1. Request permission → user clicks "Allow"
2. Initialize media (with retries on transient failures)
3. Initialize peer connection
4. Create WebRTC offer
5. Display video interface

### 4. Better Error Information

The permission screen now provides:
- Specific error type identification
- User-friendly error messages
- Instructions to fix the issue
- Option to retry without page refresh

## How to Use

### For Users

1. Go to `/interview/setup`
2. Select a role (Frontend, Backend, etc.)
3. Select a level (Junior, Mid, Senior)
4. **Select "Video Call" mode**
5. Click "Allow Camera & Microphone" when browser requests
6. Video interview starts automatically

### If Permission Denied

1. Look at the error message to understand why
2. Follow the instructions provided:
   - Open browser settings (click camera icon in address bar)
   - Change permissions to "Allow"
3. Click "Try Again" button
4. Repeat step 5 above

### Browser-Specific Instructions

**Chrome/Edge:**
- Click the camera 🎥 or microphone 🎤 icon in the URL bar
- Select "Always allow"
- Or: Settings → Privacy and security → Camera/Microphone

**Firefox:**
- Click the camera 🎥 or microphone 🎤 icon in the URL bar
- Select "Remember this decision"
- Or: Settings → Privacy & Security → Permissions

**Safari:**
- Settings → Websites → Camera/Microphone
- Set to "Allow"

## Technical Details

### Permission Request Flow

```
User clicks "Allow Camera & Microphone"
    ↓
handleRequestPermission() called
    ↓
getUserMedia() with constraints:
  - Video: 1280x720 ideal
  - Audio: echo cancellation, noise suppression
    ↓
Permission granted?
    ↓ Yes: Stop preview stream, call onPermissionGranted
    ↓ No: Show detailed error message
```

### Error Handling

| Error Type | Cause | Solution |
|-----------|-------|----------|
| `NotAllowedError` | User denied permission | Allow in browser settings |
| `NotFoundError` | No device available | Check physical camera/mic |
| `NotReadableError` | Device in use elsewhere | Close other apps using camera |
| `SecurityError` | HTTPS required | Use HTTPS protocol |

### Retry Logic

- Automatic retry up to 3 times
- 500ms delay between attempts
- Handles transient connection issues
- Falls back to permission screen if all retries fail

## Testing the Fix

### Scenario 1: First Time Permission
1. Navigate to video interview setup
2. Select "Video Call" mode
3. Click "Allow Camera & Microphone"
4. Should see video interface loading

### Scenario 2: Permission Already Granted
1. If you previously allowed, permission screen appears briefly
2. Automatically proceeds to video interface
3. No user action needed

### Scenario 3: Permission Denied
1. Click "Allow Camera & Microphone"
2. Deny the browser request
3. See error message with instructions
4. Click "Try Again" after changing permissions
5. Should now work

### Scenario 4: No Camera Device
1. Click "Allow Camera & Microphone"
2. See error: "No camera or microphone found"
3. Follow instructions to add device or use different browser

## Files Modified

- `components/video-permission-screen.tsx` - Enhanced permission UI
- `app/interview/video/page.tsx` - Improved initialization with retries
- `lib/webrtc.ts` - Detailed error handling in getUserMedia

## Next Steps

Once users successfully grant permissions:
1. Local video stream initializes
2. Peer connection creates
3. WebRTC offer generated
4. Ready to connect to interviewer (via backend signaling)

The permission system is now production-ready and handles all common edge cases!
