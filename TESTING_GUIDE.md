# Testing Guide - Bill Splitting System

## Prerequisites
- Both servers running: `npm run dev` and `npm run server:dev`
- MongoDB connected
- User authenticated

---

## Test Case 1: Equal Split (Basic)

**Scenario**: Three friends split a ₹300 restaurant bill equally

**Steps**:
1. Create a group with 3 members (Alice, Bob, Charlie)
2. Click "Add Expense"
3. Fill form:
   - Description: "Restaurant Bill"
   - Amount: 300
   - Paid By: Alice
   - Split Type: Equal Split
   - Participants: Select all 3
4. Submit

**Expected Results**:
- Expense created successfully
- Alice's balance: Paid ₹300, Share ₹100, Net +₹200
- Bob's balance: Paid ₹0, Share ₹100, Net -₹100
- Charlie's balance: Paid ₹0, Share ₹100, Net -₹100
- Settlement: Bob pays Alice ₹100, Charlie pays Alice ₹100

---

## Test Case 2: Exact Split (Custom Amounts)

**Scenario**: Three friends split a ₹300 bill with different amounts

**Steps**:
1. Create expense with same group
2. Fill form:
   - Description: "Dinner with different orders"
   - Amount: 300
   - Paid By: Alice
   - Split Type: Exact Amounts
   - Participants: All 3
   - Alice's amount: 100
   - Bob's amount: 120
   - Charlie's amount: 80
3. Submit

**Expected Results**:
- Validation passes (100 + 120 + 80 = 300)
- Balances updated with exact amounts
- Settlement calculated correctly

**Validation Test**:
- Try amounts that don't sum to 300 (e.g., 100, 100, 100)
- Expected: Error message "Exact amounts must sum to 300"

---

## Test Case 3: Percentage Split

**Scenario**: Split ₹200 by percentage (50%, 30%, 20%)

**Steps**:
1. Create expense:
   - Description: "Project expenses"
   - Amount: 200
   - Paid By: Alice
   - Split Type: Percentage
   - Participants: All 3
   - Alice: 50%
   - Bob: 30%
   - Charlie: 20%
2. Submit

**Expected Results**:
- Shares calculated: Alice ₹100, Bob ₹60, Charlie ₹40
- All balances updated correctly

**Validation Test**:
- Try percentages that don't sum to 100 (e.g., 50%, 30%, 10%)
- Expected: Error message "Percentages must sum to 100%, got 90"

---

## Test Case 4: Floating-Point Precision

**Scenario**: Test precision with odd amounts

**Steps**:
1. Create multiple expenses with amounts like:
   - ₹33.33
   - ₹66.67
   - ₹123.45
2. View group balance

**Expected Results**:
- All amounts displayed with exactly 2 decimal places
- No rounding errors in balance calculations
- Total of all expenses matches sum of individual shares

---

## Test Case 5: Transaction Consistency

**Scenario**: Verify transaction rollback on error

**Steps**:
1. Create expense normally
2. Check balances are updated
3. Simulate error (optional: add console.log to verify transaction flow)

**Expected Results**:
- If error occurs during creation, expense not saved
- If error occurs during balance update, both rolled back
- No orphaned records in database

---

## Test Case 6: Negligible Balance Filtering

**Scenario**: Test settlement with small balances

**Steps**:
1. Create expenses that result in balances like:
   - Alice: +₹0.50
   - Bob: -₹0.50
   - Charlie: +₹100
   - Diana: -₹100
2. View settlements

**Expected Results**:
- Settlement only shows: Charlie pays Diana ₹100
- ₹0.50 balances ignored (< ₹1 threshold)

---

## Test Case 7: Multiple Expenses

**Scenario**: Track cumulative balances across multiple expenses

**Steps**:
1. Create Expense 1: ₹300 split equally (3 people)
2. Create Expense 2: ₹200 split equally (3 people)
3. Create Expense 3: ₹150 split equally (3 people)
4. View group balance

**Expected Results**:
- Payer's total paid: ₹650
- Each participant's total share: ₹650/3 = ₹216.67
- Balances cumulative and accurate

---

## Test Case 8: Participant Validation

**Scenario**: Verify only group members can be participants

**Steps**:
1. Try to add expense with non-group member (if possible)
2. Expected: Error message

**Expected Results**:
- Error: "Some participants are not members of this group"

---

## Test Case 9: Amount Validation

**Scenario**: Test invalid amounts

**Steps**:
1. Try to create expense with amount: 0
2. Try to create expense with amount: -100
3. Try to create expense with amount: "abc"

**Expected Results**:
- All rejected with appropriate error messages
- Amount must be > 0
- Amount must be a valid number

---

## Test Case 10: Settlement Optimization

**Scenario**: Verify greedy algorithm minimizes transactions

**Steps**:
1. Create 4 people group
2. Create expenses such that:
   - Alice paid ₹300, owes ₹100
   - Bob paid ₹0, owes ₹100
   - Charlie paid ₹0, owes ₹100
   - Diana paid ₹0, owes ₹100
3. View settlements

**Expected Results**:
- Settlement shows: 3 transactions (not 6)
- Each debtor pays Alice directly
- Minimal number of transactions

---

## Debugging Tips

### Check Backend Logs
```bash
# Terminal running npm run server:dev
# Look for:
# - "Expense added successfully"
# - "MongoDB transaction committed"
# - Any error messages
```

### Check Frontend Console
```javascript
// Browser DevTools Console
// Look for:
// - API response logs
// - Validation errors
// - Balance calculations
```

### Verify Database
```bash
# MongoDB Compass or mongosh
db.expenses.findOne()
db.groups.findOne({}, {balances: 1})
```

---

## Common Issues & Solutions

### Issue: "Percentages must sum to 100%"
**Solution**: Ensure all percentages add up to exactly 100%

### Issue: "Exact amounts must sum to 300"
**Solution**: Verify exact amounts total equals expense amount

### Issue: Balances not updating
**Solution**: 
- Check MongoDB connection
- Verify transaction is committing
- Check browser console for errors

### Issue: Settlement not showing
**Solution**:
- Ensure balances are > ₹1
- Check if all expenses are created
- Verify group balance endpoint

---

## Performance Benchmarks

| Operation | Time | Notes |
|-----------|------|-------|
| Create expense | <100ms | Includes transaction |
| Calculate balance | <50ms | Database query |
| Calculate settlements | <10ms | Algorithm |
| Validation | <1ms | Frontend |

---

## Success Criteria

✅ All test cases pass
✅ No floating-point errors
✅ Transactions atomic
✅ Balances accurate
✅ Settlements optimized
✅ Error messages clear
✅ Type safety enforced
