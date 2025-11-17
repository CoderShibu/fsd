# Local Deployment Status

## ✅ Application Started Successfully!

Your application is now running locally with the following services:

### Backend Server
- **Status**: ✅ Running
- **URL**: http://localhost:5000
- **API Health Check**: http://localhost:5000/api/health
- **MongoDB Connection**: Configured to connect to `mongodb://localhost:27017/smart-splitter`

### Frontend Server
- **Status**: Starting (Vite takes 20-30 seconds to compile)
- **URL**: http://localhost:5173
- **Framework**: React + Vite + TypeScript

## Access Your Application

1. **Open your browser** and navigate to:
   ```
   http://localhost:5173
   ```

2. **Backend API** is available at:
   ```
   http://localhost:5000/api
   ```

## What's Running

The application is running in the background with:
- ✅ Backend Express server (Port 5000)
- ⏳ Frontend Vite dev server (Port 5173) - compiling...

## MongoDB Connection

Make sure MongoDB is running:
- **Windows**: MongoDB should be running as a service
- **Check**: Open MongoDB Compass and connect to `mongodb://localhost:27017`
- **Database**: `smart-splitter` will be created automatically on first use

## Available Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Groups
- `POST /api/groups` - Create group
- `GET /api/groups` - Get user's groups
- `GET /api/groups/:groupId` - Get group details

### Expenses
- `POST /api/expenses` - Add expense
- `GET /api/expenses/:groupId` - Get group expenses
- `GET /api/expenses/:groupId/debts` - Calculate debts

### Settlements
- `POST /api/settlements` - Create settlement
- `GET /api/settlements/:groupId` - Get settlements

## Testing the Application

1. **Register a new user**:
   - Go to http://localhost:5173
   - Sign up with your email and password

2. **Create a group**:
   - After logging in, create an expense group

3. **Add expenses**:
   - Add expenses to your group
   - Data will be saved to MongoDB automatically!

4. **View in MongoDB Compass**:
   - Open MongoDB Compass
   - Connect to `mongodb://localhost:27017`
   - You'll see the `smart-splitter` database with collections:
     - `users`
     - `groups`
     - `expenses`
     - `settlements`

## Troubleshooting

### Backend not connecting to MongoDB
- Ensure MongoDB service is running
- Check `.env` file has correct `MONGO_URI`
- Restart the application

### Frontend not loading
- Wait 20-30 seconds for Vite to compile
- Check browser console for errors
- Verify port 5173 is not in use

### Port already in use
- Change `PORT` in `.env` for backend
- Or kill the process using the port

## Stopping the Application

Press `Ctrl+C` in the terminal where the application is running, or close the terminal window.

## Restarting

To restart the application:
```bash
cd kindred-coins-main
npm start
```

---

**Your application is ready to use!** 🚀

Open http://localhost:5173 in your browser to get started.


