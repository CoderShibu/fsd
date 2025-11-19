# 🌐 Make Your App Accessible from Different Networks

## Quick Start (3 Steps)

### 1️⃣ Install Ngrok
- Download: https://ngrok.com/download
- Extract `ngrok.exe` to this folder (Windows)
- Or install via: `brew install ngrok` (Mac)

### 2️⃣ Run the Script
```bash
start-internet.bat
```

### 3️⃣ Update .env File
1. Check the "Ngrok Backend" window for the URL
2. Open `.env` file
3. Add: `VITE_API_BASE_URL=https://YOUR_NGROK_URL/api`
4. Save - frontend will auto-reload

### 4️⃣ Share the Frontend URL
- Check "Ngrok Frontend" window
- Copy the HTTPS URL
- Share with anyone, anywhere! 🎉

---

## ⚠️ Important: Use MongoDB Atlas

For internet access, you **must** use MongoDB Atlas (cloud database), not local MongoDB:

1. Sign up: https://www.mongodb.com/cloud/atlas (free)
2. Create cluster
3. Get connection string
4. Update `.env`:
   ```env
   MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/smart-splitter
   ```

---

## 📋 What the Script Does

The `start-internet.bat` script:
1. ✅ Starts backend server (port 5000)
2. ✅ Starts frontend server (port 8080)
3. ✅ Creates ngrok tunnel for backend
4. ✅ Creates ngrok tunnel for frontend
5. ✅ Opens all windows for you to see URLs

---

## 🔄 Each Time You Start

1. Run `start-internet.bat`
2. Copy new ngrok URLs (they change each time)
3. Update `.env` with new backend URL
4. Share new frontend URL

**Tip:** Upgrade ngrok for permanent URLs!

---

## 📱 Test It

1. Open frontend ngrok URL on your phone
2. Use different Wi-Fi network
3. It should work! ✅

---

## 🆘 Need Help?

See `QUICK_INTERNET_SETUP.md` for detailed instructions.

