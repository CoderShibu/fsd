# Setup Guide - Smart Expense Splitter

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Create Environment File
Create a `.env` file in the root directory with the following content:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/smart-splitter
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
NODE_ENV=development
```

**For MongoDB Atlas (Cloud):**
```env
PORT=5000
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/smart-splitter?retryWrites=true&w=majority
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
NODE_ENV=development
```

### 3. Start MongoDB

**Local MongoDB:**
- **Windows**: Start MongoDB service from Services or run `mongod`
- **Mac/Linux**: Run `mongod` or `sudo systemctl start mongod`

**MongoDB Atlas (Cloud):**
- No local setup needed, just use the connection string from Atlas

### 4. Run the Application

**Development Mode (with auto-reload):**
```bash
npm run server:dev    # Backend only
npm run dev           # Frontend only
npm start             # Both frontend and backend
```

**Production Mode:**
```bash
npm run server        # Backend only
npm run build         # Build frontend
npm run preview       # Preview built frontend
```

## Fixed Issues

✅ **Route Conflict**: Fixed route ordering in `expenses.js` - `/debts` route now comes before `/:groupId`
✅ **Express Version**: Downgraded from Express 5.1.0 to stable Express 4.21.2
✅ **Error Handling**: Added proper null checks and validation in all controllers
✅ **Missing Validations**: Added input validation for required fields
✅ **404 Errors**: Added proper 404 responses for missing resources

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running locally or use MongoDB Atlas
- Check `MONGO_URI` in `.env` file
- Verify network connectivity

### Port Already in Use
- Change `PORT` in `.env` file
- Or kill the process using the port:
  - Windows: `netstat -ano | findstr :5000` then `taskkill /PID <pid> /F`
  - Mac/Linux: `lsof -ti:5000 | xargs kill`

### Module Not Found Errors
- Run `npm install` again
- Delete `node_modules` and `package-lock.json`, then run `npm install`

### JWT Token Errors
- Ensure `JWT_SECRET` is set in `.env`
- Clear browser localStorage and login again

## API Endpoints

- **Health Check**: `GET http://localhost:5000/api/health`
- **Auth**: `/api/auth/register`, `/api/auth/login`, `/api/auth/me`
- **Groups**: `/api/groups`
- **Expenses**: `/api/expenses`
- **Settlements**: `/api/settlements`

## Deployment

### Backend Deployment (Heroku/Railway/Render)
1. Set environment variables in your hosting platform
2. Ensure MongoDB Atlas connection string is set
3. Deploy the code

### Frontend Deployment (Vercel/Netlify)
1. Build: `npm run build`
2. Deploy the `dist` folder
3. Update `API_BASE_URL` in `src/services/api.js` to your backend URL

