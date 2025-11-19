# 🚀 Quick Internet Access Setup

Make your FSD app accessible from **anywhere on the internet** (different networks).

## ⚡ Fastest Method: Use the Automated Script

### Step 1: Install Ngrok

**Windows:**
1. Download: https://ngrok.com/download
2. Extract `ngrok.exe` to this project folder, OR add to PATH

**Mac/Linux:**
```bash
brew install ngrok
# or download from ngrok.com
```

### Step 2: Get Free Ngrok Account (Optional but Recommended)

1. Sign up: https://dashboard.ngrok.com/signup (free)
2. Get authtoken: https://dashboard.ngrok.com/get-started/your-authtoken
3. Configure:
   ```bash
   ngrok config add-authtoken YOUR_TOKEN
   ```

### Step 3: Run the Script

**Windows:**
```bash
start-internet.bat
```

**Mac/Linux:**
```bash
chmod +x start-with-ngrok.sh
./start-with-ngrok.sh
```

### Step 4: Get Your URLs

The script opens 4 windows:
1. **FSD Backend** - Your backend server
2. **FSD Frontend** - Your frontend server  
3. **Ngrok Backend** - Shows backend public URL
4. **Ngrok Frontend** - Shows frontend public URL

**Copy the URLs from ngrok windows:**
- Backend: `https://abc123.ngrok-free.app`
- Frontend: `https://xyz789.ngrok-free.app`

### Step 5: Update Frontend Configuration

1. Open `.env` file in project root
2. Add this line:
   ```env
   VITE_API_BASE_URL=https://YOUR_BACKEND_NGROK_URL/api
   ```
   Replace `YOUR_BACKEND_NGROK_URL` with the backend URL from ngrok (without `/api`)

   Example:
   ```env
   VITE_API_BASE_URL=https://abc123.ngrok-free.app/api
   ```

3. Save the file
4. The frontend will auto-reload (or restart: `npm run dev`)

### Step 6: Share the Frontend URL!

Share `https://xyz789.ngrok-free.app` with anyone, anywhere!

---

## 📱 Test It

1. Open the frontend ngrok URL on your phone (different Wi-Fi)
2. It should work! 🎉

---

## ⚠️ Important Notes

### MongoDB Setup
For internet access, **use MongoDB Atlas** (cloud), not local MongoDB:

1. Create account: https://www.mongodb.com/cloud/atlas
2. Create free cluster
3. Get connection string
4. Update `.env`:
   ```env
   MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/smart-splitter
   ```

### URL Changes
- **Free ngrok**: URLs change every time you restart ngrok
- **Paid ngrok**: Get permanent URLs
- **Solution**: Use the script each time, or upgrade ngrok

### Security
- ✅ HTTPS is automatic with ngrok
- ✅ Your app has login authentication
- ✅ Don't share your `.env` file

---

## 🔧 Manual Setup (If Script Doesn't Work)

### Terminal 1 - Backend:
```bash
npm run server
```

### Terminal 2 - Frontend:
```bash
npm run dev
```

### Terminal 3 - Backend Tunnel:
```bash
ngrok http 5000
```

### Terminal 4 - Frontend Tunnel:
```bash
ngrok http 8080
```

Then follow Step 4-6 above.

---

## 🐛 Troubleshooting

### "Ngrok not found"
- Make sure ngrok.exe is in the project folder, OR
- Add ngrok to your system PATH

### "Connection refused"
- Make sure both servers are running
- Check ngrok windows show "Forwarding" status

### CORS Errors
- Make sure `.env` has correct `VITE_API_BASE_URL`
- Restart frontend after updating `.env`

### MongoDB Connection Failed
- Switch to MongoDB Atlas (cloud database)
- Update `MONGO_URI` in `.env`

---

## 🎯 Alternative: Cloud Deployment

For permanent access without keeping your computer on:

1. **Backend**: Deploy to Railway/Render/Heroku
2. **Frontend**: Deploy to Vercel/Netlify
3. **Database**: Use MongoDB Atlas

See `INTERNET_ACCESS.md` for details.

---

## ✅ Quick Checklist

- [ ] Ngrok installed
- [ ] Ngrok account created (optional)
- [ ] MongoDB Atlas setup (for internet access)
- [ ] Run `start-internet.bat`
- [ ] Copy backend ngrok URL
- [ ] Update `.env` with `VITE_API_BASE_URL`
- [ ] Copy frontend ngrok URL
- [ ] Share frontend URL with others!

---

**That's it! Your app is now accessible from anywhere! 🌐**

