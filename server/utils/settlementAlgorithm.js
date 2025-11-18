/**
 * Settlement Algorithm - Minimizes number of transactions
 * Uses greedy algorithm to match creditors and debtors
 * Handles floating-point precision and negligible balances
 */

// Helper: Round to 2 decimal places for currency
const roundToTwo = (num) => Math.round(num * 100) / 100;

// Helper: Check if balance is negligible (less than ₹1)
const isNegligible = (balance) => Math.abs(balance) < 1;

const calculateSettlements = (balances) => {
  if (!balances || balances.length === 0) return [];

  // Create working copies with rounded balances
  const workingBalances = balances.map((b) => ({
    ...b,
    netBalance: roundToTwo(b.netBalance),
  }));

  // Separate creditors and debtors, filtering out negligible balances
  const creditors = workingBalances.filter((b) => b.netBalance >= 1);
  const debtors = workingBalances.filter((b) => b.netBalance <= -1);

  const transactions = [];

  let i = 0;
  let j = 0;

  while (i < creditors.length && j < debtors.length) {
    const creditor = creditors[i];
    const debtor = debtors[j];

    const creditAmount = roundToTwo(creditor.netBalance);
    const debtAmount = roundToTwo(Math.abs(debtor.netBalance));
    const amount = roundToTwo(Math.min(creditAmount, debtAmount));

    if (amount > 0) {
      transactions.push({
        from: debtor.userId,
        to: creditor.userId,
        amount: amount,
      });

      creditor.netBalance = roundToTwo(creditor.netBalance - amount);
      debtor.netBalance = roundToTwo(debtor.netBalance + amount);
    }

    if (isNegligible(creditor.netBalance)) i++;
    if (isNegligible(debtor.netBalance)) j++;
  }

  return transactions;
};

module.exports = { calculateSettlements };
