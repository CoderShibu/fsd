# Network Access Guide - Access from Other Machines

## ✅ Server Configuration Updated

The server is now configured to accept connections from other machines on your network.

## 🚀 Quick Start

### 1. Find Your IP Address

**Windows:**
```cmd
ipconfig
```
Look for "IPv4 Address" under your active network adapter (usually starts with 192.168.x.x or 10.x.x.x)

**Mac/Linux:**
```bash
ifconfig
# or
ip addr show
```

### 2. Start the Server

```bash
npm start
```

The server will display your IP address when it starts:
```
Server is running on 0.0.0.0:5000
Network access: http://192.168.1.100:5000/api
```

### 3. Access from Other Machines

**Backend API:**
```
http://YOUR_IP:5000/api
```

**Frontend:**
```
http://YOUR_IP:8080
```

**Example:**
If your IP is `192.168.1.100`:
- Backend: `http://192.168.1.100:5000/api`
- Frontend: `http://192.168.1.100:8080`

## 🔧 Configuration

### Backend Server
- **Host**: `0.0.0.0` (listens on all network interfaces)
- **Port**: `5000` (configurable via `.env`)

### Frontend Server
- **Host**: `::` (IPv6 all interfaces, includes IPv4)
- **Port**: `8080` (configurable in `vite.config.ts`)

## 📱 Access from Mobile Devices

1. Make sure your phone/tablet is on the **same Wi-Fi network**
2. Open browser and go to: `http://YOUR_IP:8080`
3. The app will work just like on desktop!

## 🔒 Firewall Configuration

### Windows Firewall
1. Open Windows Defender Firewall
2. Click "Allow an app or feature through Windows Defender Firewall"
3. Click "Change Settings" → "Allow another app"
4. Add Node.js and allow it for both Private and Public networks
5. Or allow ports 5000 and 8080

**Quick Command (Run as Administrator):**
```cmd
netsh advfirewall firewall add rule name="Node.js Server" dir=in action=allow protocol=TCP localport=5000
netsh advfirewall firewall add rule name="Vite Dev Server" dir=in action=allow protocol=TCP localport=8080
```

### Mac Firewall
1. System Preferences → Security & Privacy → Firewall
2. Click "Firewall Options"
3. Add Node.js to allowed applications

### Linux (UFW)
```bash
sudo ufw allow 5000/tcp
sudo ufw allow 8080/tcp
```

## 🌐 Environment Variables

You can customize the host and port in `.env`:

```env
PORT=5000
HOST=0.0.0.0
```

## 🐛 Troubleshooting

### Can't Access from Other Machines

1. **Check Firewall**: Make sure ports 5000 and 8080 are open
2. **Check IP Address**: Make sure you're using the correct IP
3. **Check Network**: Ensure all devices are on the same network
4. **Check Server Logs**: Look for the IP address in server startup logs

### CORS Errors

The server already has CORS enabled. If you see CORS errors:
- Make sure the frontend is accessing the correct backend URL
- Update `VITE_API_BASE_URL` in `.env` or frontend config

### Connection Refused

- Make sure the server is running
- Check if another application is using ports 5000 or 8080
- Verify firewall settings

## 📝 Example Setup

1. **Your Computer IP**: `192.168.1.100`
2. **Start Server**: `npm start`
3. **Access from Phone**: Open `http://192.168.1.100:8080` in mobile browser
4. **Access from Another Computer**: Open `http://192.168.1.100:8080` in browser

## 🚀 Production Deployment

For production deployment to the internet (not just local network):

1. **Backend**: Deploy to Heroku, Railway, Render, or similar
2. **Frontend**: Deploy to Vercel, Netlify, or similar
3. **Database**: Use MongoDB Atlas (cloud database)
4. **Update API URL**: Set `VITE_API_BASE_URL` to your production backend URL

## ✅ Verification

Test network access:
```bash
# From another machine on the same network
curl http://YOUR_IP:5000/api/health
```

Should return: `{"message":"Server is running","status":"ok"}`

