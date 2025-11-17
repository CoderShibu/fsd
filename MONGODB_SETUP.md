# MongoDB Compass Setup Guide

## Prerequisites
1. **Install MongoDB**: Download and install MongoDB Community Server from [mongodb.com](https://www.mongodb.com/try/download/community)
2. **Install MongoDB Compass**: Download from [mongodb.com/try/download/compass](https://www.mongodb.com/try/download/compass)

## Setup Steps

### 1. Start MongoDB Service

**Windows:**
- MongoDB should start automatically as a Windows service after installation
- If not running, open Services (services.msc) and start "MongoDB Server"
- Or run: `net start MongoDB` in Command Prompt (as Administrator)

**Alternative - Manual Start:**
```bash
# Navigate to MongoDB bin directory (usually)
cd "C:\Program Files\MongoDB\Server\<version>\bin"
mongod.exe
```

### 2. Connect MongoDB Compass

1. Open MongoDB Compass
2. Use the connection string: `mongodb://localhost:27017`
3. Click "Connect"
4. You should see the `smart-splitter` database appear after the first API call

### 3. Start Your Application

**Terminal 1 - Start Backend:**
```bash
cd kindred-coins-main
npm run server:dev
```

**Terminal 2 - Start Frontend:**
```bash
cd kindred-coins-main
npm run dev
```

Or use the combined command:
```bash
npm start
```

### 4. Verify Connection

1. The backend console should show: `MongoDB connected successfully`
2. In MongoDB Compass, you should see:
   - Database: `smart-splitter`
   - Collections: `users`, `groups`, `expenses`, `settlements`

### 5. Test Data Storage

1. Register a new user from the frontend
2. Create a group
3. Add an expense
4. Check MongoDB Compass - you should see the data appear in real-time!

## Connection String Options

### Local MongoDB (Default)
```
mongodb://localhost:27017/smart-splitter
```

### MongoDB Atlas (Cloud)
If using MongoDB Atlas, update `.env`:
```
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/smart-splitter
```

## Troubleshooting

### MongoDB Not Connecting
- Check if MongoDB service is running
- Verify connection string in `.env` file
- Check MongoDB logs for errors

### Data Not Appearing
- Ensure backend server is running
- Check backend console for errors
- Verify API calls are successful (check browser Network tab)
- Refresh MongoDB Compass (click refresh icon)

### Port Already in Use
- Change `PORT` in `.env` file
- Or stop the process using port 5000

## Collections Overview

- **users**: Stores user accounts and authentication data
- **groups**: Stores expense groups with members
- **expenses**: Stores individual expenses with splits
- **settlements**: Stores payment settlements between users

All data from the frontend will automatically be saved to these collections!


