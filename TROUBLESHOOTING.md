# Troubleshooting Guide

## Issue: Logout Button Not Showing

### Solution 1: Hard Refresh Browser
1. Press `Ctrl + Shift + R` (Windows/Linux) or `Cmd + Shift + R` (Mac)
2. Or press `Ctrl + F5` to force reload
3. This clears browser cache and reloads the page

### Solution 2: Clear Browser Cache
1. Open browser DevTools (F12)
2. Right-click the refresh button
3. Select "Empty Cache and Hard Reload"

### Solution 3: Restart Development Server
1. Stop the current server (Ctrl+C in terminal)
2. Run `npm start` again
3. Wait for the build to complete
4. Refresh the browser

### Solution 4: Check Browser Console
1. Open DevTools (F12)
2. Go to Console tab
3. Look for any errors related to:
   - `LogOut` icon import
   - `handleLogout` function
   - Button component

## Issue: Database Not Updating (Settlements)

### Check 1: Verify MongoDB Connection
1. Check if MongoDB is running
2. Check `.env` file has correct `MONGO_URI`
3. Look at server console for MongoDB connection messages

### Check 2: Check Browser Console
1. Open DevTools (F12)
2. Go to Console tab
3. Look for:
   - "Creating settlement:" log message
   - "Settlement response:" log message
   - Any error messages

### Check 3: Check Network Tab
1. Open DevTools (F12)
2. Go to Network tab
3. Click "Mark Paid" button
4. Look for:
   - POST request to `/api/settlements`
   - PUT request to `/api/settlements/:id/complete`
   - Check response status (should be 200 or 201)
   - Check response body for errors

### Check 4: Verify Server Logs
1. Check the terminal where server is running
2. Look for:
   - "Creating settlement" log
   - Any error messages
   - MongoDB save confirmations

### Check 5: Verify Database Directly
1. Open MongoDB Compass or MongoDB shell
2. Connect to your database
3. Check `settlements` collection
4. Look for new documents with:
   - `status: "completed"`
   - Recent `createdAt` timestamp

## Common Issues and Fixes

### Issue: "LogOut is not defined"
**Fix**: The icon import might be missing. Check line 2 of `src/pages/Index.tsx`:
```typescript
import { ..., LogOut } from "lucide-react";
```

### Issue: "handleLogout is not a function"
**Fix**: Make sure `handleLogout` function is defined before the return statement in the component.

### Issue: Settlement created but status is "pending"
**Fix**: Check if `completeSettlement` API call is succeeding. Look for errors in console.

### Issue: Amount validation error
**Fix**: The amount might be sent as string. The code now converts it to number automatically.

## Still Not Working?

1. **Check file was saved**: Make sure `src/pages/Index.tsx` was saved after changes
2. **Check for syntax errors**: Run `npm run lint` to check for errors
3. **Restart everything**: 
   - Stop both frontend and backend
   - Delete `node_modules/.vite` folder (if exists)
   - Run `npm install` again
   - Run `npm start`

## Verification Steps

### For Logout Button:
1. ✅ Open profile modal (click profile icon)
2. ✅ Scroll down past Phone field
3. ✅ See red "Logout" button with icon
4. ✅ Click logout → Should show login modal

### For Settlement Database Update:
1. ✅ Click "Mark Paid" on a debt
2. ✅ Check browser console for "Creating settlement" log
3. ✅ Check Network tab for successful API calls
4. ✅ Check MongoDB for new settlement document
5. ✅ Verify settlement has `status: "completed"`

