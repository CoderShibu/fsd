# db-seed

JSON files for importing sample data into MongoDB Compass.

Files:
- `users.json` — sample users
- `groups.json` — sample groups (references users by email)
- `expenses.json` — sample expenses (references users by email)
- `settlements.json` — sample settlements

How to import using MongoDB Compass:

1. Open MongoDB Compass and connect to your Atlas cluster.
2. Select the `smart-splitter` database (create it if it doesn't exist).
3. For each file above: create a collection (e.g., `users`) then click `IMPORT DATA` → select the corresponding JSON file and import.

How to import using `mongoimport` (optional):

Replace `<CLUSTER_URI>` with your Atlas connection string (without the database suffix):

```powershell
mongoimport --uri "mongodb+srv://<username>:<password>@<cluster-host>/smart-splitter" --collection users --file db-seed/users.json --jsonArray
mongoimport --uri "mongodb+srv://<username>:<password>@<cluster-host>/smart-splitter" --collection groups --file db-seed/groups.json --jsonArray
mongoimport --uri "mongodb+srv://<username>:<password>@<cluster-host>/smart-splitter" --collection expenses --file db-seed/expenses.json --jsonArray
mongoimport --uri "mongodb+srv://<username>:<password>@<cluster-host>/smart-splitter" --collection settlements --file db-seed/settlements.json --jsonArray
```

Notes:
- The sample documents reference users by email for simplicity. After import, you can use the `_id` values Compass generates if you want to link by ObjectId.
- Do not commit credentials to git.
