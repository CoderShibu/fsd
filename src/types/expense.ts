export type SplitType = "equal" | "exact" | "percentage" | "itemized";

export interface Participant {
  userId: string;
  share: number;
  paid: number;
}

export interface ExpenseItem {
  name: string;
  amount: number;
  assignedTo: string[];
}

export interface SplitDetails {
  amounts?: Record<string, number>;
  percentages?: Record<string, number>;
  items?: ExpenseItem[];
}

export interface Expense {
  _id: string;
  groupId: string;
  description: string;
  amount: number;
  currency: string;
  paidBy: {
    _id: string;
    name: string;
    email: string;
  };
  category: string;
  splitType: SplitType;
  participants: Participant[];
  splitDetails?: SplitDetails;
  createdAt: string;
  updatedAt: string;
}

export interface Balance {
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  totalPaid: number;
  totalShare: number;
  netBalance: number;
}

export interface Settlement {
  from: {
    _id: string;
    name: string;
    email: string;
  };
  to: {
    _id: string;
    name: string;
    email: string;
  };
  amount: number;
}

// Validation utilities
const roundToTwo = (num: number): number => Math.round(num * 100) / 100;

/**
 * Validates split details based on split type
 * @throws Error if validation fails
 */
export const validateSplitDetails = (
  splitType: SplitType,
  amount: number,
  splitDetails?: SplitDetails
): boolean => {
  if (amount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  switch (splitType) {
    case "equal":
      return true;

    case "exact":
      if (!splitDetails?.amounts) {
        throw new Error("Exact split requires amounts in splitDetails");
      }
      const totalExact = Object.values(splitDetails.amounts).reduce((sum, amt) => sum + (amt || 0), 0);
      const roundedExact = roundToTwo(totalExact);
      if (Math.abs(roundedExact - amount) > 0.01) {
        throw new Error(`Exact amounts must sum to ${amount}, got ${roundedExact}`);
      }
      return true;

    case "percentage":
      if (!splitDetails?.percentages) {
        throw new Error("Percentage split requires percentages in splitDetails");
      }
      const totalPercentage = Object.values(splitDetails.percentages).reduce((sum, p) => sum + (p || 0), 0);
      if (Math.abs(totalPercentage - 100) > 0.01) {
        throw new Error(`Percentages must sum to 100%, got ${totalPercentage}`);
      }
      return true;

    case "itemized":
      if (!splitDetails?.items || splitDetails.items.length === 0) {
        throw new Error("Itemized split requires items in splitDetails");
      }
      const totalItemized = splitDetails.items.reduce((sum, item) => sum + (item.amount || 0), 0);
      const roundedItemized = roundToTwo(totalItemized);
      if (Math.abs(roundedItemized - amount) > 0.01) {
        throw new Error(`Item amounts must sum to ${amount}, got ${roundedItemized}`);
      }
      return true;

    default:
      throw new Error("Invalid split type");
  }
};

/**
 * Validates that all participants are valid user IDs
 */
export const validateParticipants = (participants: string[]): boolean => {
  if (!Array.isArray(participants) || participants.length === 0) {
    throw new Error("At least one participant is required");
  }

  const validIdPattern = /^[0-9a-f]{24}$/i; // MongoDB ObjectId pattern
  const invalidIds = participants.filter((id) => !validIdPattern.test(id));

  if (invalidIds.length > 0) {
    throw new Error("Invalid participant IDs");
  }

  return true;
};

/**
 * Calculates share for a participant based on split type
 */
export const calculateParticipantShare = (
  amount: number,
  splitType: SplitType,
  participantId: string,
  splitDetails?: SplitDetails
): number => {
  switch (splitType) {
    case "equal":
      // Will be divided by participant count
      return amount;

    case "exact":
      return roundToTwo(splitDetails?.amounts?.[participantId] || 0);

    case "percentage":
      const percentage = splitDetails?.percentages?.[participantId] || 0;
      return roundToTwo((amount * percentage) / 100);

    case "itemized":
      if (!splitDetails?.items) return 0;
      let share = 0;
      splitDetails.items.forEach((item) => {
        if (item.assignedTo.includes(participantId)) {
          share += item.amount / item.assignedTo.length;
        }
      });
      return roundToTwo(share);

    default:
      return 0;
  }
};
