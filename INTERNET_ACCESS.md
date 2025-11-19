# Internet Access Guide - Access from Different Networks

This guide shows you how to make your local application accessible from anywhere on the internet, even from different networks.

## 🚀 Method 1: Using Ngrok (Easiest - Recommended)

Ngrok creates a secure tunnel to your local server, making it accessible from anywhere.

### Step 1: Install Ngrok

**Windows:**
1. Download from: https://ngrok.com/download
2. Extract `ngrok.exe` to a folder (e.g., `C:\ngrok\`)
3. Or use Chocolatey: `choco install ngrok`

**Mac:**
```bash
brew install ngrok
```

**Linux:**
```bash
# Download and extract
wget https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-linux-amd64.tgz
tar -xzf ngrok-v3-stable-linux-amd64.tgz
sudo mv ngrok /usr/local/bin/
```

### Step 2: Get Free Ngrok Account (Optional but Recommended)

1. Sign up at: https://dashboard.ngrok.com/signup
2. Get your authtoken from: https://dashboard.ngrok.com/get-started/your-authtoken
3. Configure ngrok:
   ```bash
   ngrok config add-authtoken YOUR_AUTH_TOKEN
   ```

### Step 3: Start Your Application

```bash
npm start
```

Wait for both servers to start (backend on port 5000, frontend on port 8080).

### Step 4: Create Tunnels

**Option A: Two Separate Tunnels (Recommended)**

Open **two terminal windows**:

**Terminal 1 - Backend Tunnel:**
```bash
ngrok http 5000
```

**Terminal 2 - Frontend Tunnel:**
```bash
ngrok http 8080
```

You'll get URLs like:
- Backend: `https://abc123.ngrok-free.app`
- Frontend: `https://xyz789.ngrok-free.app`

**Option B: Single Tunnel with Multiple Ports (Requires Paid Plan)**

```bash
ngrok http 8080 --host-header=rewrite
```

### Step 5: Update Frontend API URL

1. Copy the backend ngrok URL (e.g., `https://abc123.ngrok-free.app`)
2. Create or update `.env` file in the root directory:
   ```env
   VITE_API_BASE_URL=https://abc123.ngrok-free.app/api
   ```
3. Restart the frontend server:
   ```bash
   # Stop current server (Ctrl+C)
   npm run dev
   ```

### Step 6: Share the Frontend URL

Share the frontend ngrok URL (e.g., `https://xyz789.ngrok-free.app`) with anyone who needs access!

**Note:** Free ngrok URLs change every time you restart ngrok. For permanent URLs, upgrade to a paid plan.

---

## 🔧 Method 2: Port Forwarding (Advanced)

If you have access to your router, you can set up port forwarding.

### Step 1: Find Your Router's IP

```cmd
ipconfig
```
Look for "Default Gateway" (usually `192.168.1.1` or `192.168.0.1`)

### Step 2: Access Router Admin Panel

1. Open browser and go to: `http://YOUR_ROUTER_IP`
2. Login (check router label for default username/password)
3. Find "Port Forwarding" or "Virtual Server" section

### Step 3: Forward Ports

Forward these ports to your computer's local IP:
- **Port 5000** → Backend
- **Port 8080** → Frontend

**Example:**
- External Port: 5000 → Internal IP: 192.168.1.100, Internal Port: 5000
- External Port: 8080 → Internal IP: 192.168.1.100, Internal Port: 8080

### Step 4: Find Your Public IP

Visit: https://whatismyipaddress.com/

### Step 5: Access from Internet

- Backend: `http://YOUR_PUBLIC_IP:5000/api`
- Frontend: `http://YOUR_PUBLIC_IP:8080`

**Note:** Your public IP may change. Consider using a dynamic DNS service.

---

## 🌐 Method 3: Cloudflare Tunnel (Free & Permanent)

Cloudflare Tunnel provides free, permanent URLs.

### Step 1: Install Cloudflared

**Windows:**
Download from: https://github.com/cloudflare/cloudflared/releases

**Mac:**
```bash
brew install cloudflared
```

### Step 2: Create Tunnel

```bash
cloudflared tunnel create fsd-app
```

### Step 3: Configure Tunnel

Create `config.yml`:
```yaml
tunnel: fsd-app
credentials-file: C:\Users\vasud\.cloudflared\<tunnel-id>.json

ingress:
  - hostname: fsd-backend.yourdomain.com
    service: http://localhost:5000
  - hostname: fsd-frontend.yourdomain.com
    service: http://localhost:8080
  - service: http_status:404
```

### Step 4: Run Tunnel

```bash
cloudflared tunnel run fsd-app
```

---

## 📝 Quick Setup Script

I've created helper scripts to make this easier. See `start-with-ngrok.bat` (Windows) or create similar for Mac/Linux.

---

## ⚠️ Important Security Notes

1. **HTTPS Only**: Use ngrok or Cloudflare (both provide HTTPS)
2. **Authentication**: Your app already has login, but consider adding rate limiting
3. **Environment Variables**: Don't expose `.env` file
4. **MongoDB**: Use MongoDB Atlas (cloud) instead of local MongoDB for internet access

---

## 🔄 Updating MongoDB for Internet Access

For internet access, use MongoDB Atlas instead of local MongoDB:

1. Create account: https://www.mongodb.com/cloud/atlas
2. Create free cluster
3. Get connection string
4. Update `.env`:
   ```env
   MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/smart-splitter
   ```

---

## 🐛 Troubleshooting

### Ngrok URL Not Working
- Make sure your local server is running
- Check ngrok status: `ngrok http 5000` should show "Forwarding"
- Restart ngrok if needed

### CORS Errors
- The server already has CORS enabled
- Make sure frontend uses the correct backend URL

### Connection Timeout
- Check firewall settings
- Verify ngrok is running
- Try restarting ngrok

---

## ✅ Quick Test

1. Start your app: `npm start`
2. Start ngrok: `ngrok http 5000` (backend) and `ngrok http 8080` (frontend)
3. Copy frontend URL from ngrok
4. Open on your phone (different network) - it should work!

---

## 🎯 Recommended Setup for Production

For permanent internet access:
1. **Backend**: Deploy to Railway, Render, or Heroku
2. **Frontend**: Deploy to Vercel or Netlify
3. **Database**: Use MongoDB Atlas
4. **Domain**: Get a custom domain (optional)

This gives you:
- ✅ Permanent URLs
- ✅ Better performance
- ✅ Automatic HTTPS
- ✅ No need to keep your computer on

