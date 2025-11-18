# Step-by-Step Guide to Run the Website

## Prerequisites Check

Before starting, ensure you have:
- ✅ Node.js installed (v14 or higher)
- ✅ MongoDB installed and running (local or Atlas)
- ✅ npm or yarn package manager

## Step 1: Navigate to Project Directory

Open your terminal/command prompt and navigate to the project folder:

```bash
cd c:\Users\vasud\Downloads\fsd-1
```

## Step 2: Verify Environment File

Check if `.env` file exists in the root directory. If not, create it:

**Windows (Command Prompt):**
```cmd
type .env
```

**If file doesn't exist, create it:**
```cmd
echo PORT=5000 > .env
echo MONGO_URI=mongodb://localhost:27017/smart-splitter >> .env
echo JWT_SECRET=your-super-secret-jwt-key-change-this-in-production >> .env
echo NODE_ENV=development >> .env
```

**For MongoDB Atlas (Cloud):**
Edit `.env` and update `MONGO_URI`:
```
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/smart-splitter
```

## Step 3: Install Dependencies (If Not Already Done)

```bash
npm install
```

This installs all required packages. Wait for it to complete (may take 2-5 minutes).

## Step 4: Start MongoDB

### Option A: Local MongoDB

**Windows:**
1. Open Services (Win + R, type `services.msc`)
2. Find "MongoDB Server" service
3. Right-click → Start (if not running)

**OR** Open MongoDB Compass - it will start MongoDB automatically

**Mac/Linux:**
```bash
sudo systemctl start mongod
# OR
mongod
```

### Option B: MongoDB Atlas (Cloud)
- No local setup needed
- Just ensure your connection string in `.env` is correct

## Step 5: Start the Application

### Option 1: Run Both Frontend & Backend Together (Recommended)

**Windows:**
```bash
npm start
```

**OR** Double-click `start.bat` file

This will start:
- Backend server on `http://localhost:5000`
- Frontend server on `http://localhost:8080`

### Option 2: Run Separately

**Terminal 1 - Backend:**
```bash
npm run server
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

### Option 3: Development Mode (with auto-reload)

**Backend with auto-reload:**
```bash
npm run server:dev
```

**Frontend (already has auto-reload):**
```bash
npm run dev
```

## Step 6: Access the Application

1. **Open your web browser**
2. **Navigate to:** `http://localhost:8080`
3. You should see the login/register modal

## Step 7: Verify Everything is Working

### Check Backend Health:
Open: `http://localhost:5000/api/health`
- Should show: `{"message":"Server is running","status":"ok"}`

### Check Frontend:
- Open: `http://localhost:8080`
- Should see the application interface

### Check Console Output:
You should see:
```
Server is running on port 5000
MongoDB connected successfully
VITE server running on port 8080
```

## Step 8: Test the Application

### 1. Register/Login
- Click "Register" to create an account
- Fill in: Name, Email, Password, Phone (optional)
- Click "Register"
- You'll be automatically logged in

### 2. Create a Group
- Click "New Group" button
- Enter group name
- Select currency
- Click "Create"

### 3. Add Members to Group
- Click on a group card
- Add members (if needed)

### 4. Add an Expense
- Click on a group
- Click "Add Expense"
- Fill in: Description, Amount, Category
- Select "Paid By" (should show all group members)
- Click "Add Expense"

### 5. Test Settlements
- Go to "Settle" tab
- See list of debts
- Click "Mark Paid" on any debt
- Check "Pending Payments" count updates

### 6. Test Logout
- Click profile icon (top right)
- Scroll down in profile modal
- Click red "Logout" button
- Should return to login screen

## Troubleshooting

### Port Already in Use

**Backend (5000):**
```bash
# Windows - Find and kill process
netstat -ano | findstr :5000
taskkill /PID <pid> /F

# Mac/Linux
lsof -ti:5000 | xargs kill
```

**Frontend (8080):**
```bash
# Windows
netstat -ano | findstr :8080
taskkill /PID <pid> /F

# Mac/Linux
lsof -ti:8080 | xargs kill
```

### MongoDB Connection Error

**Check MongoDB is running:**
- Windows: Check Services
- Mac/Linux: `sudo systemctl status mongod`

**Check connection string in `.env`:**
- Local: `mongodb://localhost:27017/smart-splitter`
- Atlas: Your Atlas connection string

### Module Not Found Errors

```bash
# Delete node_modules and reinstall
rm -rf node_modules
npm install
```

**Windows:**
```cmd
rmdir /s /q node_modules
npm install
```

### Changes Not Reflecting

1. **Hard refresh browser:** `Ctrl + Shift + R` (Windows) or `Cmd + Shift + R` (Mac)
2. **Clear browser cache**
3. **Restart dev server:** Stop (Ctrl+C) and run `npm start` again

## Quick Reference

| Service | URL | Port |
|---------|-----|------|
| Frontend | http://localhost:8080 | 8080 |
| Backend API | http://localhost:5000 | 5000 |
| Health Check | http://localhost:5000/api/health | 5000 |

## Expected Output

When everything is running correctly, you should see:

**Terminal Output:**
```
> vite_react_shadcn_ts@0.0.0 start
> concurrently "npm run server" "npm run dev"

[0] Server is running on port 5000
[0] MongoDB connected successfully
[1] VITE v5.x.x  ready in xxx ms
[1] ➜  Local:   http://localhost:8080/
```

**Browser:**
- Login/Register modal appears
- After login, dashboard shows:
  - Total Spent
  - Your Share
  - Active Groups
  - Pending Payments

## Next Steps After Running

1. ✅ Register a new account
2. ✅ Create a group
3. ✅ Add expenses
4. ✅ Test settlements (Mark as Paid)
5. ✅ Check pending payments update
6. ✅ Test logout functionality
7. ✅ Verify data persists in MongoDB

## Stopping the Application

Press `Ctrl + C` in the terminal where the servers are running.

---

**Need Help?** Check `TROUBLESHOOTING.md` for detailed solutions to common issues.

