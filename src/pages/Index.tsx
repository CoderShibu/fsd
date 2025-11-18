import { useState, useMemo, useEffect, useCallback } from "react";
import { Plus, Users, Activity, PieChart, User as UserIcon, X, TrendingUp, CreditCard, CheckCircle, LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GroupCard } from "@/components/GroupCard";
import { ExpenseCard } from "@/components/ExpenseCard";
import { toast } from "sonner";
import api from "@/services/api";
import { getCurrencySymbol, formatCurrency, formatCurrencySimple } from "@/lib/currency";

interface Group {
  id: number;
  name: string;
  members: string[];
  createdAt: string;
  currency: string;
}

const formatIndianPhoneDisplay = (value: string) => {
  if (!value) return "";
  const digits = value.replace(/\D/g, "").slice(-10);
  if (!digits) return "";
  const first = digits.slice(0, 5);
  const second = digits.slice(5);
  return second ? `+91 ${first} ${second}` : `+91 ${first}`;
};

const formatIndianPhoneInput = (value: string) => {
  if (!value) return "";
  const digits = value.replace(/\D/g, "").slice(0, 10);
  if (!digits) return "";
  const first = digits.slice(0, 5);
  const second = digits.slice(5);
  return second ? `+91 ${first} ${second}` : `+91 ${first}`;
};

const normalizeIndianPhone = (value: string) => {
  if (value === undefined || value === null) return "";
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  const trimmed = digits.slice(-10);
  if (trimmed.length !== 10) {
    return null;
  }
  return `+91${trimmed}`;
};

interface Expense {
  id: number;
  groupId: number;
  description: string;
  amount: number;
  paidBy: string | { _id?: string; name?: string; email?: string };
  splits: Record<string, number>;
  date: string;
  category: string;
}

interface Settlement {
  id: number;
  groupId: number;
  from: string;
  to: string;
  amount: number;
  status: "pending" | "settled";
  date: string;
}

interface UserDebt {
  person: string;
  personId?: string;
  owes: Record<string, number | { amount: number; userId: string }>;
  owed: Record<string, number>;
}

// Settle Tab Component
const SettleTab = ({ groups, calculateGroupDebts, handleSettleUp, getGroupCurrency, settlements }: {
  groups: any[];
  calculateGroupDebts: (groupId: string | number) => Promise<UserDebt[]>;
  handleSettleUp: (from: string | any, to: string | any, amount: number, groupId: string | number, method: string) => Promise<void>;
  getGroupCurrency: (groupId: string | number | null) => string;
  settlements: any[];
}) => {
  const [groupDebtsMap, setGroupDebtsMap] = useState<Record<string, UserDebt[]>>({});
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadDebts = async () => {
      const debts: Record<string, UserDebt[]> = {};
      for (const group of groups) {
        const groupId = group._id || group.id;
        try {
          const groupDebts = await calculateGroupDebts(groupId);
          debts[groupId] = groupDebts;
        } catch (err) {
          console.error(`Error loading debts for group ${groupId}:`, err);
          debts[groupId] = [];
        }
      }
      setGroupDebtsMap(debts);
    };
    if (groups.length > 0) {
      loadDebts();
    }
  }, [groups, settlements, calculateGroupDebts]); // Reload when settlements change

  // Calculate remaining debt after settlements
  const getRemainingDebt = (groupId: string | number, fromId: string, toId: string, fullAmount: number): { remaining: number; totalPaid: number } => {
    // Get all completed settlements for this group matching from -> to
    const groupSettlements = settlements.filter(s => {
      const sGroupId = s.groupId?._id || s.groupId?.id || s.groupId;
      const status = (s.status || "").toLowerCase();
      const sFromId = String(s.from?._id || s.from?.id || s.from || "");
      const sToId = String(s.to?._id || s.to?.id || s.to || "");
      
      return String(sGroupId) === String(groupId) && 
             status === "completed" &&
             sFromId === String(fromId) &&
             sToId === String(toId);
    });
    
    // Calculate total settled amount
    const totalPaid = groupSettlements.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    
    // Calculate remaining debt
    const remaining = Math.max(0, Number(fullAmount) - totalPaid);
    
    return { remaining, totalPaid };
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-heading font-bold">Settle Debts</h2>

      {groups.map((group) => {
        const groupId = group._id || group.id;
        const groupDebts = groupDebtsMap[groupId] || [];

        // Calculate remaining debts for this group
        const remainingDebts: JSX.Element[] = [];
        
        groupDebts.forEach((debt, idx) => {
          Object.entries(debt.owes).forEach(([creditor, creditorData]) => {
            const fullAmount = typeof creditorData === 'object' ? creditorData.amount : creditorData;
            const creditorId = typeof creditorData === 'object' ? creditorData.userId : null;
            
            // Use personId if available, otherwise we can't match settlements properly
            const fromId = String(debt.personId || "");
            const toId = String(creditorId || "");
            
            // Skip if we don't have proper IDs
            if (!fromId || fromId === "undefined" || !toId || toId === "undefined") {
              // Still show the debt but use full amount
              const debtKey = `${groupId}-${debt.person}-${creditor}`;
              const paymentMethod = selectedPaymentMethod[debtKey] || "cash";
              
              remainingDebts.push(
                <div key={`${debt.person}-${creditor}-${idx}`} className="p-3 bg-card rounded-lg border border-border/50">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex-1">
                      <p className="font-medium">
                        {debt.person} owes {creditor}
                      </p>
                      <p className="text-sm font-semibold text-primary mt-1">
                        Remaining: {formatCurrency(fullAmount, getGroupCurrency(groupId))}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <select
                      value={paymentMethod}
                      onChange={(e) => setSelectedPaymentMethod({ ...selectedPaymentMethod, [debtKey]: e.target.value })}
                      className="flex-1 h-9 px-3 rounded-md border border-input bg-background text-foreground text-sm"
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="upi">UPI</option>
                    </select>
                    <Button
                      size="sm"
                      onClick={() => {
                        handleSettleUp(debt.personId || debt.person, creditorId || creditor, fullAmount, groupId, paymentMethod);
                      }}
                    >
                      Mark Paid
                    </Button>
                  </div>
                </div>
              );
              return;
            }
            
            // Calculate remaining debt amount
            const { remaining, totalPaid } = getRemainingDebt(groupId, fromId, toId, fullAmount);
            
            // Show debt if there's any remaining amount
            if (remaining > 0) {
              const debtKey = `${groupId}-${debt.person}-${creditor}`;
              const paymentMethod = selectedPaymentMethod[debtKey] || "cash";
              
              remainingDebts.push(
                <div key={`${debt.person}-${creditor}-${idx}`} className="p-3 bg-card rounded-lg border border-border/50">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex-1">
                      <p className="font-medium">
                        {debt.person} owes {creditor}
                      </p>
                      <div className="mt-1 space-y-1">
                        <p className="text-sm font-semibold text-primary">
                          Remaining: {formatCurrency(remaining, getGroupCurrency(groupId))}
                        </p>
                        {totalPaid > 0 && (
                          <p className="text-xs text-muted-foreground">
                            Total Paid: {formatCurrency(totalPaid, getGroupCurrency(groupId))} of {formatCurrency(fullAmount, getGroupCurrency(groupId))}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <select
                      value={paymentMethod}
                      onChange={(e) => setSelectedPaymentMethod({ ...selectedPaymentMethod, [debtKey]: e.target.value })}
                      className="flex-1 h-9 px-3 rounded-md border border-input bg-background text-foreground text-sm"
                    >
                      <option value="cash">Cash</option>
                      <option value="card">Card</option>
                      <option value="upi">UPI</option>
                    </select>
                    <Button
                      size="sm"
                      onClick={() => {
                        handleSettleUp(debt.personId || debt.person, creditorId || creditor, remaining, groupId, paymentMethod);
                      }}
                    >
                      Mark Paid
                    </Button>
                  </div>
                </div>
              );
            }
          });
        });

        return (
          <div key={groupId} className="card-glass p-6 rounded-lg">
            <h3 className="font-heading text-lg font-semibold mb-4">{group.name}</h3>

            {remainingDebts.length === 0 ? (
              <p className="text-muted-foreground">All settled! No pending debts.</p>
            ) : (
              <div className="space-y-3">
                {remainingDebts}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const Index = () => {
  const [activeTab, setActiveTab] = useState<"groups" | "settle" | "analytics">("groups");
  const [showCreateGroupModal, setShowCreateGroupModal] = useState(false);
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [showSettleModal, setShowSettleModal] = useState(false);
  const [showGroupDetailsModal, setShowGroupDetailsModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(true);
  const [showSplitBillModal, setShowSplitBillModal] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const currentUserId = currentUser?._id || currentUser?.id || "";
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [profileForm, setProfileForm] = useState({ name: "", email: "", phone: "", currency: "INR" });
  
  // Form states
  const [groupForm, setGroupForm] = useState({ name: "", description: "", currency: "INR", members: "" });
  const [expenseForm, setExpenseForm] = useState({ 
    description: "", 
    amount: "", 
    category: "Food",
    paidBy: "",
    splitMembers: ""
  });
  const [splitBillForm, setSplitBillForm] = useState({
    groupId: "",
    description: "",
    amount: "",
    paidBy: "",
    category: "Food"
  });

  // Data state
  const [groups, setGroups] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [pendingPaymentsCount, setPendingPaymentsCount] = useState<number>(0);
  const [groupMembersMap, setGroupMembersMap] = useState<Record<string, { id: string; name: string }[]>>({});

  // Format phone number to Indian format (+91 XXXXXXXXXX)
  const formatIndianPhone = (value: string): string => {
    if (!value) return "";
    
    // Remove all non-digit characters except +
    let cleaned = value.replace(/[^\d]/g, '');
    
    // Remove +91 if already present
    if (cleaned.startsWith('+91')) {
      cleaned = cleaned.substring(3);
    }
    
    // Remove leading 0 if present
    if (cleaned.startsWith('0')) {
      cleaned = cleaned.substring(1);
    }
    
    // Limit to 10 digits
    cleaned = cleaned.substring(0, 10);
    
    // Format as +91 XXXXXXXXXX
    if (cleaned.length > 0) {
      return `+91 ${cleaned}`;
    }
    
    return cleaned;
  };

  // Handle phone number input change
  const handlePhoneChange = (value: string, formType: 'auth' | 'profile') => {
    const formatted = formatIndianPhone(value);
    if (formType === 'auth') {
      setAuthForm({ ...authForm, phone: formatted });
    } else {
      setProfileForm({ ...profileForm, phone: formatted });
    }
  };

  // Check authentication on mount
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      loadUserData();
    }
  }, []);

  // Load user data
  const loadUserData = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setShowAuthModal(true);
        return;
      }

      console.log("Loading user data...");
      const userResponse = await api.getCurrentUser();
      console.log("User response:", userResponse);
      
      if (userResponse.user) {
        setCurrentUser(userResponse.user);
        setIsAuthenticated(true);
        setShowAuthModal(false);
        // Format phone number if it exists
        const userPhone = userResponse.user.phone || "";
        const formattedPhone = userPhone ? formatIndianPhone(userPhone) : "";
        
        setProfileForm({
          name: userResponse.user.name || "",
          email: userResponse.user.email || "",
          phone: formattedPhone,
          currency: userResponse.user.currency || "INR",
        });

        // Load groups
        console.log("Loading groups...");
        const groupsResponse = await api.getUserGroups();
        console.log("Groups response:", groupsResponse);
        
        if (groupsResponse.groups) {
          setGroups(groupsResponse.groups);
          setGroupMembersMap(buildMemberMap(groupsResponse.groups));
          
          // Load expenses for all groups
          const allExpenses: any[] = [];
          const allSettlements: any[] = [];
          for (const group of groupsResponse.groups) {
            const groupId = group._id || group.id;
            try {
              const expensesResponse = await api.getGroupExpenses(groupId);
              if (expensesResponse.expenses) {
                allExpenses.push(...expensesResponse.expenses);
              }
            } catch (err) {
              console.error(`Error loading expenses for group ${groupId}:`, err);
            }
            
            // Load settlements for all groups
            try {
              const settlementsResponse = await api.getGroupSettlements(groupId);
              if (settlementsResponse.settlements) {
                allSettlements.push(...settlementsResponse.settlements);
              }
            } catch (err) {
              console.error(`Error loading settlements for group ${groupId}:`, err);
            }
          }
          setExpenses(allExpenses);
          setSettlements(allSettlements);
          // Note: Pending payments will be calculated automatically via useEffect when groups/settlements change
        }
      }
    } catch (error: any) {
      console.error("Error loading user data:", error);
      if (error.message?.includes("401") || error.message?.includes("Invalid token") || error.message?.includes("No token")) {
        localStorage.removeItem("token");
        setShowAuthModal(true);
      } else {
        toast.error("Error", { description: "Failed to load user data. Please check if backend is running." });
      }
    }
  };

  // Handle authentication
  const handleAuth = async () => {
    try {
      setLoading(true);
      console.log("Authenticating:", { isLogin, email: authForm.email });
      
      let response;
      
      if (isLogin) {
        response = await api.login(authForm.email, authForm.password);
      } else {
        const normalizedPhone = normalizeIndianPhone(authForm.phone);
        if (!normalizedPhone) {
          toast.error("Invalid phone", { description: "Enter a valid 10-digit Indian mobile number." });
          return;
        }
        response = await api.register(authForm.name, authForm.email, authForm.password, normalizedPhone);
      }

      console.log("Auth response:", response);

      if (response.token) {
        localStorage.setItem("token", response.token);
        toast.success(isLogin ? "Login successful!" : "Registration successful!");
        await loadUserData();
      } else {
        toast.error("Error", { description: response.message || "Authentication failed" });
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      toast.error("Error", { description: error.message || "Authentication failed. Check if backend is running on port 5000." });
    } finally {
      setLoading(false);
    }
  };

  // Calculate debts for a group
  const calculateGroupDebts = useCallback(async (groupId: string | number): Promise<UserDebt[]> => {
    try {
      const response = await api.calculateDebts(groupId);
      if (response.debts) {
        // Transform backend debt format to frontend format, preserving user IDs
        return response.debts.map((debt: any) => ({
          person: debt.from?.name || debt.from?.email || "Unknown",
          personId: debt.from?._id || debt.from?.id,
          owes: { 
            [debt.to?.name || debt.to?.email || "Unknown"]: {
              amount: debt.amount,
              userId: debt.to?._id || debt.to?.id
            }
          },
          owed: {},
        }));
      }
    } catch (error) {
      console.error("Error calculating debts:", error);
    }
    return [];
  }, []); // No dependencies - it only calls the API

  // Calculate pending payments count - uses same logic as SettleTab
  const calculatePendingPayments = useCallback(async () => {
    if (!isAuthenticated || groups.length === 0 || !currentUser) {
      setPendingPaymentsCount(0);
      return;
    }

    try {
      let pendingCount = 0;
      const userId = String(currentUser._id || currentUser.id);

      // Process each group
      for (const group of groups) {
        const groupId = group._id || group.id;
        try {
          // Get debts for this group
          const debts = await calculateGroupDebts(groupId);
          
          // Get all settlements for this group
          const groupSettlements = settlements.filter(s => {
            const sGroupId = s.groupId?._id || s.groupId?.id || s.groupId;
            return String(sGroupId) === String(groupId);
          });
          
          // Process each debt
          for (const debt of debts) {
            const fromId = String(debt.personId || "");
            
            // Only count debts where current user owes money and has valid ID
            if (!fromId || fromId === "undefined" || fromId !== userId) {
              continue;
            }
            
            // Check each creditor in this debt
            for (const [creditor, creditorData] of Object.entries(debt.owes)) {
              const fullAmount = typeof creditorData === 'object' ? creditorData.amount : creditorData;
              const toId = typeof creditorData === 'object' ? String(creditorData.userId || "") : "";
              
              // Skip if creditor ID is missing
              if (!toId || toId === "undefined") {
                continue;
              }
              
              // Find completed settlements that match this debt
              const matchingSettlements = groupSettlements.filter(s => {
                const status = (s.status || "").toLowerCase();
                const sFromId = String(s.from?._id || s.from?.id || s.from || "");
                const sToId = String(s.to?._id || s.to?.id || s.to || "");
                
                return status === "completed" && 
                       sFromId === fromId &&
                       sToId === toId;
              });
              
              // Calculate total settled amount
              const totalSettled = matchingSettlements.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
              
              // Calculate remaining debt
              const remaining = Math.max(0, Number(fullAmount) - totalSettled);
              
              // Count only if there's remaining debt
              if (remaining > 0) {
                pendingCount++;
              }
            }
          }
        } catch (err) {
          console.error(`Error calculating pending payments for group ${groupId}:`, err);
        }
      }
      
      setPendingPaymentsCount(pendingCount);
    } catch (error) {
      console.error("Error calculating pending payments:", error);
      setPendingPaymentsCount(0);
    }
  }, [groups, settlements, currentUser, isAuthenticated, calculateGroupDebts]);

  // Recalculate pending payments when dependencies change
  useEffect(() => {
    calculatePendingPayments();
  }, [calculatePendingPayments]);

  // Load expenses for a group when selected
  useEffect(() => {
    const loadGroupExpenses = async () => {
      if (selectedGroupId && isAuthenticated) {
        try {
          const response = await api.getGroupExpenses(selectedGroupId);
          if (response.expenses) {
            setExpenses(response.expenses);
          }
        } catch (error) {
          console.error("Error loading expenses:", error);
        }
      }
    };
    loadGroupExpenses();
  }, [selectedGroupId, isAuthenticated]);

  // Get group details
  const getGroupDetails = (groupId: string | number) => {
    return groups.find(g => g._id === groupId || g.id === groupId);
  };

  // Get currency for a group or default to user's currency
  const getGroupCurrency = (groupId: string | number | null): string => {
    if (groupId) {
      const group = getGroupDetails(groupId);
      return group?.currency || currentUser?.currency || "INR";
    }
    return currentUser?.currency || "INR";
  };

  // Get default currency symbol (from user's profile or first group)
  const getDefaultCurrency = (): string => {
    return currentUser?.currency || groups[0]?.currency || "INR";
  };

  // Get primary currency based on expenses (currency of group with most expenses)
  const getPrimaryCurrency = (): string => {
    if (expenses.length === 0) {
      return getDefaultCurrency();
    }
    
    // Count expenses per group
    const groupExpenseCounts: Record<string, { count: number; currency: string }> = {};
    
    expenses.forEach(expense => {
      const groupId = expense.groupId?._id || expense.groupId || expense.groupId;
      if (groupId) {
        const group = getGroupDetails(groupId);
        const currency = group?.currency || getDefaultCurrency();
        
        if (!groupExpenseCounts[String(groupId)]) {
          groupExpenseCounts[String(groupId)] = { count: 0, currency };
        }
        groupExpenseCounts[String(groupId)].count++;
      }
    });
    
    // Find group with most expenses
    let maxCount = 0;
    let primaryCurrency = getDefaultCurrency();
    
    Object.values(groupExpenseCounts).forEach(({ count, currency }) => {
      if (count > maxCount) {
        maxCount = count;
        primaryCurrency = currency;
      }
    });
    
    return primaryCurrency;
  };

  // Calculate equal split amount for a bill
  const calculateEqualSplit = (totalAmount: number, memberCount: number): number => {
    if (memberCount === 0) return totalAmount;
    return totalAmount / memberCount;
  };

  const getMembersForGroup = (groupId: string | number | null | undefined) => {
    const key = normalizeGroupKey(groupId);
    if (!key) return [];
    return groupMembersMap[key] || [];
  };

  const extractMemberUser = (member: any) => {
    if (!member) return null;
    if (typeof member === "object") {
      if ("user" in member && member.user !== undefined) {
        return member.user;
      }
      return member;
    }
    return member;
  };

  const getMemberId = (member: any) => {
    const value = extractMemberUser(member);
    if (!value) return "";
    if (typeof value === "string") return value;
    if (typeof value === "object") {
      return value._id || value.id || (typeof value.toString === "function" ? value.toString() : "");
    }
    return "";
  };

const getMemberName = (member: any) => {
  const value = extractMemberUser(member);
  if (!value) return "Unknown member";
  if (typeof value === "string") return value;
  if (typeof value === "object") {
    return value.name || value.email || (typeof value.toString === "function" ? value.toString() : "Unknown member");
  }
  return "Unknown member";
};

const normalizeMembers = (members: any[] = []) =>
  members
    .map((member) => {
      const id = getMemberId(member);
      if (!id) return null;
      return {
        id,
        name: getMemberName(member),
      };
    })
    .filter(Boolean) as { id: string; name: string }[];

const normalizeGroupKey = (groupId: any) => {
  if (!groupId) return "";
  if (typeof groupId === "string" || typeof groupId === "number") {
    return String(groupId);
  }
  if (typeof groupId === "object") {
    return (
      groupId._id ||
      groupId.id ||
      (typeof groupId.toString === "function" ? groupId.toString() : "")
    );
  }
  return "";
};

const buildMemberMap = (groupList: any[] = []) => {
  const map: Record<string, { id: string; name: string }[]> = {};
  groupList.forEach((group) => {
    const key = normalizeGroupKey(group?._id || group?.id);
    if (key) {
      map[key] = normalizeMembers(group?.members);
    }
  });
  return map;
};

  useEffect(() => {
    if (!currentUserId) return;
    setExpenseForm((prev) => {
      if (prev.paidBy) {
        return prev;
      }
      return { ...prev, paidBy: currentUserId };
    });
  }, [currentUserId]);

  useEffect(() => {
    if (!selectedGroupId) return;
    const memberIds = getMembersForGroup(selectedGroupId).map((member) => member.id);
    if (memberIds.length === 0) return;
    setExpenseForm((prev) => {
      if (prev.paidBy && memberIds.includes(prev.paidBy)) {
        return prev;
      }
      return { ...prev, paidBy: memberIds[0] };
    });
  }, [selectedGroupId, groupMembersMap]);

  useEffect(() => {
    if (!selectedGroupId) return;
    if (getMembersForGroup(selectedGroupId).length > 0) return;

    let isMounted = true;

    const loadGroupMembers = async () => {
      try {
        const response = await api.getGroupDetails(selectedGroupId);
        if (!isMounted) return;
        if (response.group?.members) {
          const key = normalizeGroupKey(selectedGroupId);
          if (key) {
            setGroupMembersMap((prev) => ({
              ...prev,
              [key]: normalizeMembers(response.group.members),
            }));
          }
        }
      } catch (error) {
        if (isMounted) {
          console.error("Error loading group members:", error);
        }
      }
    };

    loadGroupMembers();

    return () => {
      isMounted = false;
    };
  }, [selectedGroupId]);

  // Calculate group totals
  const getGroupTotals = (groupId: string | number) => {
    const groupExpenses = expenses.filter(e => {
      const eGroupId = e.groupId?._id || e.groupId || e.groupId;
      return String(eGroupId) === String(groupId);
    });
    const totalAmount = groupExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const userId = currentUser?._id || currentUser?.id;
    const userTotal = groupExpenses.reduce((sum, e) => {
      if (e.splits && Array.isArray(e.splits)) {
        const userSplit = e.splits.find((s: any) => 
          (s.userId?._id || s.userId) === userId
        );
        return sum + (userSplit?.amount || 0);
      }
      return sum;
    }, 0);
    return { totalAmount, userTotal, count: groupExpenses.length };
  };

  // Handlers
  const handleCreateGroup = async () => {
    if (!groupForm.name.trim()) {
      toast.error("Error", { description: "Please enter a group name" });
      return;
    }

    try {
      setLoading(true);
      
      // Parse comma-separated member names/emails
      let memberList: string[] = [];
      if (groupForm.members && groupForm.members.trim()) {
        memberList = groupForm.members
          .split(',')
          .map(m => m.trim())
          .filter(m => m.length > 0);
      }
      
      console.log("Creating group:", { 
        name: groupForm.name, 
        description: groupForm.description, 
        currency: groupForm.currency,
        members: memberList 
      });
      
      const response = await api.createGroup(
        groupForm.name,
        groupForm.description || "",
        memberList, // Send comma-separated names/emails
        groupForm.currency
      );

      console.log("Create group response:", response);

      if (response.group) {
        // Reload groups to get the latest data
        const groupsResponse = await api.getUserGroups();
        if (groupsResponse.groups) {
          setGroups(groupsResponse.groups);
          setGroupMembersMap(buildMemberMap(groupsResponse.groups));
        }
        
        setGroupForm({ name: "", description: "", currency: "INR", members: "" });
        setShowCreateGroupModal(false);
        toast.success("Group Created!", {
          description: `"${response.group.name}" has been created successfully.`,
        });
      } else {
        toast.error("Error", { description: response.message || "Failed to create group" });
      }
    } catch (error: any) {
      console.error("Error creating group:", error);
      toast.error("Error", { description: error.message || "Failed to create group. Check console for details." });
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async () => {
    if (!expenseForm.description.trim() || !expenseForm.amount || !selectedGroupId) {
      toast.error("Error", { description: "Please fill all required fields" });
      return;
    }

    if (!expenseForm.paidBy) {
      toast.error("Error", { description: "Please select who paid for this expense" });
      return;
    }

    const group = getGroupDetails(selectedGroupId);
    if (!group) {
      toast.error("Error", { description: "Group not found" });
      return;
    }

    const payerId = expenseForm.paidBy || currentUserId;
    if (!payerId) {
      toast.error("Error", { description: "Select who paid for this expense" });
      return;
    }

    const amount = Number(expenseForm.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Error", { description: "Please enter a valid amount" });
      return;
    }

    const splitCount = group.members?.length || 1;
    const splitAmount = calculateEqualSplit(amount, splitCount);

    // Create splits array with user IDs from group members
    const splits = group.members?.map((member: any) => {
      // Handle populated member structure
      const userId = typeof member === 'object' 
        ? (member.user?._id || member.user?.id || member.user || member._id || member.id)
        : member;
      return {
        userId: userId,
        amount: splitAmount,
      };
    }) || [{ userId: currentUser?._id || currentUser?.id, amount }];

    try {
      setLoading(true);
      console.log("Adding expense:", { selectedGroupId, description: expenseForm.description, amount, category: expenseForm.category, splits });
      
      const response = await api.addExpense(
        selectedGroupId,
        expenseForm.description,
        amount,
        expenseForm.category,
        splits,
        expenseForm.paidBy // Pass the paidBy user ID
      );

      console.log("Expense response:", response);

      if (response.expense || response.message) {
        // Reload expenses for this group
        const expensesResponse = await api.getGroupExpenses(selectedGroupId);
        if (expensesResponse.expenses) {
          setExpenses(expensesResponse.expenses);
        }
        // Reload groups to update totals
        const groupsResponse = await api.getUserGroups();
        if (groupsResponse.groups) {
          setGroups(groupsResponse.groups);
        }
        
        // Reload settlements to ensure pending payments calculation is accurate
        try {
          const allSettlements: any[] = [];
          for (const group of groupsResponse.groups || []) {
            const groupId = group._id || group.id;
            try {
              const settlementsResponse = await api.getGroupSettlements(groupId);
              if (settlementsResponse.settlements) {
                allSettlements.push(...settlementsResponse.settlements);
              }
            } catch (err) {
              console.error(`Error loading settlements for group ${groupId}:`, err);
            }
          }
          setSettlements(allSettlements);
        } catch (err) {
          console.error("Error reloading settlements:", err);
        }
        
        // Recalculate pending payments after adding expense
        // Use a longer delay to ensure all state updates and API calls complete
        setTimeout(async () => {
          console.log("Recalculating pending payments after expense added");
          await calculatePendingPayments();
        }, 1000); // Increased delay to ensure state updates are complete
        
        setExpenseForm({ description: "", amount: "", category: "Food", paidBy: "", splitMembers: "" });
        setShowAddExpenseModal(false);
        toast.success("Expense Added!", {
          description: `${formatCurrencySimple(amount, getGroupCurrency(selectedGroupId))} split equally among ${splitCount} members.`,
        });
      } else {
        toast.error("Error", { description: response.message || "Failed to add expense" });
      }
    } catch (error: any) {
      console.error("Error adding expense:", error);
      toast.error("Error", { description: error.message || "Failed to add expense. Check console for details." });
    } finally {
      setLoading(false);
    }
  };

  const handleSettleUp = async (from: string | any, to: string | any, amount: number, groupId: string | number, method: string = "cash") => {
    try {
      setLoading(true);
      
      // Get user IDs - if they're already IDs, use them; otherwise find by name
      let fromId = from;
      let toId = to;
      
      // If from/to are names (strings), find their IDs from the group
      const group = getGroupDetails(groupId);
      if (group && group.members) {
        if (typeof from === 'string' && !from.match(/^[0-9a-fA-F]{24}$/)) {
          // It's a name, find the ID
          const fromMember = group.members.find((m: any) => 
            (m.user?.name === from || m.name === from)
          );
          fromId = fromMember?.user?._id || fromMember?.user?.id || fromMember?.user || fromMember?._id || from;
        }
        
        if (typeof to === 'string' && !to.match(/^[0-9a-fA-F]{24}$/)) {
          // It's a name, find the ID
          const toMember = group.members.find((m: any) => 
            (m.user?.name === to || m.name === to)
          );
          toId = toMember?.user?._id || toMember?.user?.id || toMember?.user || toMember?._id || to;
        }
      }

      // Ensure amount is a number
      const settlementAmount = typeof amount === 'number' ? amount : Number(amount);
      
      if (isNaN(settlementAmount) || settlementAmount <= 0) {
        toast.error("Error", { description: "Invalid settlement amount" });
        return;
      }

      const paymentMethod = method || "cash";
      console.log("Creating settlement:", { groupId, from: fromId, to: toId, amount: settlementAmount, method: paymentMethod });
      
      // Call backend API to create settlement
      const response = await api.createSettlement(
        groupId,
        fromId,
        toId,
        settlementAmount,
        paymentMethod, // payment method
        "" // no notes
      );

      console.log("Settlement response:", response);

      if (response.settlement || response.message) {
        const settlementId = response.settlement?._id || response.settlement?.id;
        
        // Mark settlement as completed since user clicked "Mark Paid"
        if (settlementId) {
          try {
            await api.completeSettlement(settlementId);
            console.log("Settlement marked as completed");
          } catch (err) {
            console.error("Error marking settlement as completed:", err);
            // Continue anyway - settlement was created
          }
        }

        // Reload settlements for all groups to update pending payments count
        try {
          const allSettlements: any[] = [];
          const groupsResponse = await api.getUserGroups();
          const updatedGroups = groupsResponse.groups || groups;
          
          for (const group of updatedGroups) {
            const gId = group._id || group.id;
            try {
              const settlementsResponse = await api.getGroupSettlements(gId);
              if (settlementsResponse.settlements) {
                allSettlements.push(...settlementsResponse.settlements);
              }
            } catch (err) {
              console.error(`Error reloading settlements for group ${gId}:`, err);
            }
          }
          console.log("Reloaded settlements:", allSettlements.length, "settlements");
          setSettlements(allSettlements);
          
          // Update groups if needed
          if (groupsResponse.groups) {
            setGroups(groupsResponse.groups);
          }
          
          // Explicitly recalculate pending payments after settlement
          setTimeout(async () => {
            console.log("Recalculating pending payments after settlement");
            await calculatePendingPayments();
          }, 1000); // Increased delay to ensure state updates are complete
        } catch (err) {
          console.error("Error reloading settlements:", err);
        }

        toast.success("Settlement Recorded!", {
          description: `Settlement of ${formatCurrency(settlementAmount, getGroupCurrency(groupId))} has been recorded and marked as paid. Pending payments updated.`,
        });
      } else {
        toast.error("Error", { description: response.message || "Failed to record settlement" });
      }
    } catch (error: any) {
      console.error("Error creating settlement:", error);
      toast.error("Error", { description: error.message || "Failed to record settlement. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profileForm.name.trim() || !profileForm.email.trim()) {
      toast.error("Error", { description: "Please fill all fields" });
      return;
    }

    try {
      setLoading(true);
      const normalizedPhone = normalizeIndianPhone(profileForm.phone);
      if (normalizedPhone === null) {
        toast.error("Invalid phone", { description: "Enter a valid 10-digit Indian mobile number." });
        return;
      }

      const response = await api.updateProfile(
        profileForm.name,
        normalizedPhone,
        "",
        profileForm.currency
      );

      if (response.user) {
        setCurrentUser(response.user);
        toast.success("Profile Updated!", {
          description: "Your profile has been updated successfully.",
        });
        setShowProfileModal(false);
      } else {
        toast.error("Error", { description: response.message || "Failed to update profile" });
      }
    } catch (error: any) {
      toast.error("Error", { description: error.message || "Failed to update profile" });
    } finally {
      setLoading(false);
    }
  };

  // Handle split bill - creates expense with equal splits
  const handleSplitBill = async () => {
    if (!splitBillForm.groupId || !splitBillForm.description.trim() || !splitBillForm.amount || !splitBillForm.paidBy) {
      toast.error("Error", { description: "Please fill all required fields" });
      return;
    }

    const group = getGroupDetails(splitBillForm.groupId);
    if (!group) {
      toast.error("Error", { description: "Group not found" });
      return;
    }

    const amount = Number(splitBillForm.amount);
    if (isNaN(amount) || amount <= 0) {
      toast.error("Error", { description: "Please enter a valid amount" });
      return;
    }

    const memberCount = group.members?.length || 1;
    const splitAmount = calculateEqualSplit(amount, memberCount);

    // Create splits array with user IDs from group members
    const splits = group.members?.map((member: any) => {
      const userId = typeof member === 'object' 
        ? (member.user?._id || member.user?.id || member.user || member._id || member.id)
        : member;
      return {
        userId: userId,
        amount: splitAmount,
      };
    }) || [{ userId: currentUser?._id || currentUser?.id, amount }];

    try {
      setLoading(true);
      
      const response = await api.addExpense(
        splitBillForm.groupId,
        splitBillForm.description,
        amount,
        splitBillForm.category,
        splits,
        splitBillForm.paidBy
      );

      if (response.expense || response.message) {
        // Reload expenses for this group
        const expensesResponse = await api.getGroupExpenses(splitBillForm.groupId);
        if (expensesResponse.expenses) {
          setExpenses(expensesResponse.expenses);
        }
        
        // Reload groups to update totals
        const groupsResponse = await api.getUserGroups();
        if (groupsResponse.groups) {
          setGroups(groupsResponse.groups);
        }
        
        // Reload settlements
        try {
          const allSettlements: any[] = [];
          for (const group of groupsResponse.groups || []) {
            const groupId = group._id || group.id;
            try {
              const settlementsResponse = await api.getGroupSettlements(groupId);
              if (settlementsResponse.settlements) {
                allSettlements.push(...settlementsResponse.settlements);
              }
            } catch (err) {
              console.error(`Error loading settlements for group ${groupId}:`, err);
            }
          }
          setSettlements(allSettlements);
        } catch (err) {
          console.error("Error reloading settlements:", err);
        }
        
        // Recalculate pending payments
        setTimeout(async () => {
          await calculatePendingPayments();
        }, 1000);
        
        setSplitBillForm({ groupId: "", description: "", amount: "", paidBy: "", category: "Food" });
        setShowSplitBillModal(false);
        
        toast.success("Bill Split!", {
          description: `${formatCurrencySimple(amount, getGroupCurrency(splitBillForm.groupId))} split equally among ${memberCount} members (${formatCurrencySimple(splitAmount, getGroupCurrency(splitBillForm.groupId))} each).`,
        });
      } else {
        toast.error("Error", { description: response.message || "Failed to split bill" });
      }
    } catch (error: any) {
      console.error("Error splitting bill:", error);
      toast.error("Error", { description: error.message || "Failed to split bill. Check console for details." });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    // Clear authentication token
    localStorage.removeItem("token");
    
    // Reset all state
    setIsAuthenticated(false);
    setCurrentUser(null);
    setGroups([]);
    setExpenses([]);
    setSettlements([]);
    setSelectedGroupId(null);
    
    // Reset forms
    setAuthForm({ name: "", email: "", password: "", phone: "" });
    setProfileForm({ name: "", email: "", phone: "", currency: "INR" });
    setGroupForm({ name: "", description: "", currency: "INR", members: "" });
    setExpenseForm({ description: "", amount: "", category: "Food", paidBy: "", splitMembers: "" });
    
    // Close profile modal and show auth modal
    setShowProfileModal(false);
    setShowAuthModal(true);
    setIsLogin(true);
    
    toast.success("Logged Out", {
      description: "You have been successfully logged out.",
    });
  };

  // Memoized calculations for analytics
  const analyticsData = useMemo(() => {
    const categoryTotals: Record<string, number> = {};
    const monthlyTotals: Record<string, number> = {};

    expenses.forEach(expense => {
      const category = expense.category || "Other";
      const amount = expense.amount || 0;
      categoryTotals[category] = (categoryTotals[category] || 0) + amount;
      
      const date = expense.createdAt || expense.date;
      if (date) {
        const month = new Date(date).toLocaleString('default', { month: 'long' });
        monthlyTotals[month] = (monthlyTotals[month] || 0) + amount;
      } else {
        monthlyTotals["All Time"] = (monthlyTotals["All Time"] || 0) + amount;
      }
    });

    return { categoryTotals, monthlyTotals };
  }, [expenses]);

  const groupTotals = useMemo(() => {
    const totals: Record<string, any> = {};
    groups.forEach(group => {
      const groupId = group._id || group.id;
      totals[groupId] = getGroupTotals(groupId);
    });
    return totals;
  }, [groups, expenses, currentUser]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="glass sticky top-0 z-40 border-b border-border/50 backdrop-blur-lg">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center">
              <CreditCard className="w-6 h-6 text-primary-foreground" />
            </div>
            <h1 className="font-heading text-2xl font-bold bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
              Smart Splitter
            </h1>
          </div>

          <Button variant="ghost" size="icon" className="rounded-full" onClick={() => setShowProfileModal(true)}>
            <UserIcon className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 pb-24">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 animate-fade-in">
          <div className="card-glass">
            <p className="text-sm text-muted-foreground mb-1">Total Spent</p>
            <p className="text-3xl font-heading font-bold text-primary">
              {formatCurrencySimple(expenses.reduce((sum, e) => sum + (e.amount || 0), 0), getPrimaryCurrency())}
            </p>
          </div>
          <div className="card-glass">
            <p className="text-sm text-muted-foreground mb-1">Your Share</p>
            <p className="text-3xl font-heading font-bold text-success">
              {formatCurrencySimple(groupTotals ? Object.values(groupTotals).reduce((sum: number, totals: any) => sum + (totals?.userTotal || 0), 0) : 0, getPrimaryCurrency())}
            </p>
          </div>
          <div className="card-glass">
            <p className="text-sm text-muted-foreground mb-1">Active Groups</p>
            <p className="text-3xl font-heading font-bold text-foreground">
              {groups.length}
            </p>
          </div>
          <div className="card-glass">
            <p className="text-sm text-muted-foreground mb-1">Pending Payments</p>
            <p className="text-3xl font-heading font-bold text-destructive">
              {pendingPaymentsCount}
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          <Button
            variant={activeTab === "groups" ? "default" : "glass"}
            onClick={() => setActiveTab("groups")}
            className="flex-shrink-0"
          >
            <Users className="w-4 h-4 mr-2" />
            Groups
          </Button>
          <Button
            variant={activeTab === "settle" ? "default" : "glass"}
            onClick={() => setActiveTab("settle")}
            className="flex-shrink-0"
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            Settle
          </Button>
          <Button
            variant={activeTab === "analytics" ? "default" : "glass"}
            onClick={() => setActiveTab("analytics")}
            className="flex-shrink-0"
          >
            <PieChart className="w-4 h-4 mr-2" />
            Analytics
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowSplitBillModal(true)}
            className="flex-shrink-0 ml-auto"
          >
            <Plus className="w-4 h-4 mr-2" />
            Split Bill
          </Button>
        </div>

        {/* Groups Tab */}
        {activeTab === "groups" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-heading font-bold">Your Groups</h2>
              <Button onClick={() => setShowCreateGroupModal(true)}>
                <Plus className="w-4 h-4 mr-2" />
                New Group
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.map((group) => {
                const groupId = group._id || group.id;
                const memberCount = group.members?.length || 0;
                return (
                  <div
                    key={groupId}
                    className="card-glass hover-lift cursor-pointer p-6 rounded-lg"
                    onClick={() => {
                      setSelectedGroupId(groupId);
                      setShowGroupDetailsModal(true);
                    }}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="font-heading text-xl font-semibold">{group.name}</h3>
                        <p className="text-sm text-muted-foreground">{memberCount} members</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm">
                        {group.currency || "INR"}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Total Expenses</p>
                        <p className="text-2xl font-bold">{formatCurrencySimple(groupTotals[groupId]?.totalAmount || 0, group.currency || "INR")}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Your Share</p>
                        <p className="text-lg font-semibold text-success">{formatCurrencySimple(groupTotals[groupId]?.userTotal || 0, group.currency || "INR")}</p>
                      </div>
                    </div>

                    <Button 
                      className="w-full mt-4"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedGroupId(groupId);
                        setShowAddExpenseModal(true);
                      }}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Add Expense
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Settle Tab */}
        {activeTab === "settle" && (
          <SettleTab 
            groups={groups} 
            calculateGroupDebts={calculateGroupDebts}
            handleSettleUp={handleSettleUp}
            getGroupCurrency={getGroupCurrency}
            settlements={settlements}
          />
        )}

        {/* Analytics Tab */}
        {activeTab === "analytics" && (
          <div className="space-y-6">
            <h2 className="text-2xl font-heading font-bold">Spending Analytics</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Category Breakdown */}
              <div className="card-glass p-6 rounded-lg">
                <h3 className="font-heading font-semibold mb-4">Spending by Category</h3>
                <div className="space-y-3">
                  {Object.entries(analyticsData.categoryTotals).map(([category, amount]) => (
                    <div key={category} className="flex items-center justify-between">
                      <span className="text-sm">{category}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-border rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full"
                            style={{
                              width: `${(amount / Object.values(analyticsData.categoryTotals).reduce((a, b) => a + b, 0)) * 100}%`,
                            }}
                          ></div>
                        </div>
                        <span className="font-semibold text-sm min-w-16">{formatCurrencySimple(amount, getGroupCurrency(selectedGroupId))}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Monthly Summary */}
              <div className="card-glass p-6 rounded-lg">
                <h3 className="font-heading font-semibold mb-4">Monthly Summary</h3>
                <div className="space-y-3">
                  {Object.entries(analyticsData.monthlyTotals).map(([month, amount]) => (
                    <div key={month} className="flex items-center justify-between p-3 bg-card rounded-lg">
                      <span className="font-medium">{month}</span>
                      <span className="text-lg font-bold text-primary">{formatCurrencySimple(amount, getGroupCurrency(selectedGroupId))}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Floating Action Button */}
      {isAuthenticated && (
        <button 
          className="fab hover-glow" 
          onClick={() => {
            if (groups.length === 0) {
              toast.error("No groups", { description: "Create a group first" });
              return;
            }
            const firstGroup = groups[0];
            setSelectedGroupId(firstGroup._id || firstGroup.id);
            setShowAddExpenseModal(true);
          }}
          type="button"
          aria-label="Add expense"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Authentication Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => {}}></div>
          <div className="relative bg-card rounded-lg p-6 w-full max-w-md shadow-xl border border-border/50">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-heading font-bold">
                {isLogin ? "Login" : "Register"}
              </h2>
              <button 
                onClick={() => {
                  if (!isAuthenticated) {
                    toast.error("Please login to continue");
                    return;
                  }
                  setShowAuthModal(false);
                }} 
                className="text-muted-foreground hover:text-foreground"
                disabled={!isAuthenticated}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="text-sm font-medium mb-2 block">Name</label>
                  <Input
                    placeholder="John Doe"
                    value={authForm.name}
                    onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                  />
                </div>
              )}
              <div>
                <label className="text-sm font-medium mb-2 block">Email</label>
                <Input
                  type="email"
                  placeholder="john@example.com"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Password</label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                />
              </div>
              {!isLogin && (
                <div>
                  <label className="text-sm font-medium mb-2 block">Phone (optional)</label>
                  <Input
                    type="tel"
                    placeholder="+91 9876543210"
                    value={authForm.phone}
                    onChange={(e) => handlePhoneChange(e.target.value, 'auth')}
                    maxLength={14}
                  />
                  <p className="text-xs text-muted-foreground mt-1">Format: +91 XXXXXXXXXX (10 digits)</p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <Button 
                  variant="outline" 
                  className="flex-1" 
                  onClick={() => setIsLogin(!isLogin)}
                >
                  {isLogin ? "Register" : "Login"}
                </Button>
                <Button 
                  className="flex-1" 
                  onClick={handleAuth}
                  disabled={loading || !authForm.email || !authForm.password || (!isLogin && !authForm.name)}
                >
                  {loading ? "Loading..." : (isLogin ? "Login" : "Register")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}

      {/* Create Group Modal */}
      {showCreateGroupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowCreateGroupModal(false)}></div>
          <div className="relative bg-card rounded-lg p-6 w-full max-w-md shadow-xl border border-border/50 max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-heading font-bold">Create Group</h2>
              <button onClick={() => setShowCreateGroupModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Group Name</label>
                <Input
                  placeholder="e.g., Weekend Trip"
                  value={groupForm.name}
                  onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Currency</label>
                <select
                  value={groupForm.currency}
                  onChange={(e) => setGroupForm({ ...groupForm, currency: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option>INR</option>
                  <option>USD</option>
                  <option>EUR</option>
                  <option>GBP</option>
                  <option>JPY</option>
                  <option>AUD</option>
                  <option>CAD</option>
                  <option>CHF</option>
                  <option>CNY</option>
                  <option>SGD</option>
                </select>
                <p className="text-xs text-muted-foreground mt-1">Currency symbol: {getCurrencySymbol(groupForm.currency)}</p>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Members (comma-separated)</label>
                <Input
                  placeholder="Sarah, Mike, Emma"
                  value={groupForm.members}
                  onChange={(e) => setGroupForm({ ...groupForm, members: e.target.value })}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button variant="outline" className="flex-1" onClick={() => setShowCreateGroupModal(false)}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleCreateGroup}>
                  Create
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      {showAddExpenseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAddExpenseModal(false)}></div>
          <div className="relative bg-card rounded-lg p-6 w-full max-w-md shadow-xl border border-border/50 max-h-96 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-heading font-bold">Add Expense</h2>
              <button onClick={() => setShowAddExpenseModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Description</label>
                <Input
                  placeholder="e.g., Dinner"
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Amount</label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Paid By</label>
                <select
                  value={expenseForm.paidBy}
                  onChange={(e) => setExpenseForm({ ...expenseForm, paidBy: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option value="">Select a member</option>
                  {selectedGroupId && getGroupDetails(selectedGroupId)?.members?.map((member: any, index: number) => {
                    // Handle populated member structure from backend
                    const userId = typeof member === 'object' 
                      ? (member.user?._id || member.user?.id || member.user || member._id || member.id)
                      : member;
                    const memberName = typeof member === 'object' 
                      ? (member.user?.name || member.name || "Unknown")
                      : (member || "Unknown");
                    return (
                      <option key={userId || index} value={userId}>
                        {memberName}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Category</label>
                <select
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option>Food</option>
                  <option>Transport</option>
                  <option>Accommodation</option>
                  <option>Entertainment</option>
                  <option>Shopping</option>
                  <option>Utilities</option>
                  <option>Other</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <Button variant="outline" className="flex-1" onClick={() => setShowAddExpenseModal(false)}>
                  Cancel
                </Button>
                <Button className="flex-1" onClick={handleAddExpense}>
                  Add Expense
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowProfileModal(false)}></div>
          <div className="relative bg-card rounded-lg p-6 w-full max-w-md shadow-xl border border-border/50 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 sticky top-0 bg-card pb-2">
              <h2 className="text-2xl font-heading font-bold">Profile</h2>
              <button onClick={() => setShowProfileModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Name</label>
                <Input
                  value={profileForm.name}
                  onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Email</label>
                <Input
                  type="email"
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Phone</label>
                <Input
                  type="tel"
                  placeholder="+91 9876543210"
                  value={profileForm.phone}
                  onChange={(e) => handlePhoneChange(e.target.value, 'profile')}
                  maxLength={14}
                />
                <p className="text-xs text-muted-foreground mt-1">Format: +91 XXXXXXXXXX (10 digits)</p>
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Currency</label>
                <select
                  value={profileForm.currency}
                  onChange={(e) => setProfileForm({ ...profileForm, currency: e.target.value })}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option>INR</option>
                  <option>USD</option>
                  <option>EUR</option>
                  <option>GBP</option>
                  <option>JPY</option>
                  <option>AUD</option>
                  <option>CAD</option>
                </select>
                <p className="text-xs text-muted-foreground mt-1">Default currency: {getCurrencySymbol(profileForm.currency)}</p>
              </div>

              <div className="pt-4 border-t border-border">
                <Button 
                  variant="destructive" 
                  className="w-full" 
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </div>

              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1" onClick={() => setShowProfileModal(false)}>
                  Cancel
                </Button>
                <Button variant="ghost" className="flex-1 text-destructive" onClick={handleLogout}>
                  Logout
                </Button>
                <Button className="flex-1" onClick={handleSaveProfile}>
                  Save
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Split Bill Modal */}
      {showSplitBillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowSplitBillModal(false)}></div>
          <div className="relative bg-card rounded-lg p-6 w-full max-w-md shadow-xl border border-border/50 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-heading font-bold">Split Bill Equally</h2>
              <button onClick={() => setShowSplitBillModal(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Select Group</label>
                <select
                  value={splitBillForm.groupId}
                  onChange={(e) => {
                    const groupId = e.target.value;
                    setSplitBillForm({ ...splitBillForm, groupId });
                    const group = getGroupDetails(groupId);
                    if (group && group.members && group.members.length > 0) {
                      // Auto-select first member as paidBy if available
                      const firstMember = group.members[0];
                      const firstMemberId = typeof firstMember === 'object' 
                        ? (firstMember.user?._id || firstMember.user?.id || firstMember.user || firstMember._id || firstMember.id)
                        : firstMember;
                      setSplitBillForm({ ...splitBillForm, groupId, paidBy: String(firstMemberId) });
                    }
                  }}
                  className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                >
                  <option value="">Select a group</option>
                  {groups.map((group) => {
                    const groupId = group._id || group.id;
                    const memberCount = group.members?.length || 0;
                    return (
                      <option key={groupId} value={groupId}>
                        {group.name} ({memberCount} {memberCount === 1 ? 'member' : 'members'})
                      </option>
                    );
                  })}
                </select>
              </div>

              {splitBillForm.groupId && (
                <>
                  <div>
                    <label className="text-sm font-medium mb-2 block">Description</label>
                    <Input
                      placeholder="e.g., Restaurant Bill, Groceries"
                      value={splitBillForm.description}
                      onChange={(e) => setSplitBillForm({ ...splitBillForm, description: e.target.value })}
                    />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium mb-2 block">Total Amount</label>
                    <Input
                      type="number"
                      placeholder="0.00"
                      value={splitBillForm.amount}
                      onChange={(e) => setSplitBillForm({ ...splitBillForm, amount: e.target.value })}
                    />
                    {splitBillForm.groupId && splitBillForm.amount && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {(() => {
                          const group = getGroupDetails(splitBillForm.groupId);
                          const memberCount = group?.members?.length || 1;
                          const amount = Number(splitBillForm.amount) || 0;
                          const splitAmount = calculateEqualSplit(amount, memberCount);
                          return `Will be split equally: ${formatCurrencySimple(splitAmount, getGroupCurrency(splitBillForm.groupId))} per person (${memberCount} ${memberCount === 1 ? 'person' : 'people'})`;
                        })()}
                      </p>
                    )}
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium mb-2 block">Paid By</label>
                    <select
                      value={splitBillForm.paidBy}
                      onChange={(e) => setSplitBillForm({ ...splitBillForm, paidBy: e.target.value })}
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                    >
                      <option value="">Select who paid</option>
                      {splitBillForm.groupId && getGroupDetails(splitBillForm.groupId)?.members?.map((member: any, index: number) => {
                        const userId = typeof member === 'object' 
                          ? (member.user?._id || member.user?.id || member.user || member._id || member.id)
                          : member;
                        const memberName = typeof member === 'object' 
                          ? (member.user?.name || member.name || "Unknown")
                          : (member || "Unknown");
                        return (
                          <option key={userId || index} value={userId}>
                            {memberName}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium mb-2 block">Category</label>
                    <select
                      value={splitBillForm.category}
                      onChange={(e) => setSplitBillForm({ ...splitBillForm, category: e.target.value })}
                      className="w-full h-10 px-3 rounded-md border border-input bg-background text-foreground"
                    >
                      <option>Food</option>
                      <option>Transport</option>
                      <option>Accommodation</option>
                      <option>Entertainment</option>
                      <option>Shopping</option>
                      <option>Utilities</option>
                      <option>Other</option>
                    </select>
                  </div>
                </>
              )}

              <div className="flex gap-3 pt-4">
                <Button variant="outline" className="flex-1" onClick={() => setShowSplitBillModal(false)}>
                  Cancel
                </Button>
                <Button 
                  className="flex-1" 
                  onClick={handleSplitBill}
                  disabled={loading || !splitBillForm.groupId || !splitBillForm.description.trim() || !splitBillForm.amount || !splitBillForm.paidBy}
                >
                  {loading ? "Splitting..." : "Split Bill"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Index;
