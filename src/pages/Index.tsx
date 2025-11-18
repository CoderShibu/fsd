import { useState, useMemo, useEffect } from "react";
import { Plus, Users, Activity, PieChart, User as UserIcon, X, TrendingUp, CreditCard, CheckCircle, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GroupCard } from "@/components/GroupCard";
import { ExpenseCard } from "@/components/ExpenseCard";
import { toast } from "sonner";
import api from "@/services/api";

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
  owes: Record<string, number>;
  owed: Record<string, number>;
}

// Settle Tab Component
const SettleTab = ({ groups, calculateGroupDebts, handleSettleUp }: {
  groups: any[];
  calculateGroupDebts: (groupId: string | number) => Promise<UserDebt[]>;
  handleSettleUp: (from: string, to: string, amount: number, groupId: string | number) => void;
}) => {
  const [groupDebtsMap, setGroupDebtsMap] = useState<Record<string, UserDebt[]>>({});

  useEffect(() => {
    const loadDebts = async () => {
      const debts: Record<string, UserDebt[]> = {};
      for (const group of groups) {
        const groupId = group._id || group.id;
        debts[groupId] = await calculateGroupDebts(groupId);
      }
      setGroupDebtsMap(debts);
    };
    if (groups.length > 0) {
      loadDebts();
    }
  }, [groups, calculateGroupDebts]);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-heading font-bold">Settle Debts</h2>

      {groups.map((group) => {
        const groupId = group._id || group.id;
        const groupDebts = groupDebtsMap[groupId] || [];

        return (
          <div key={groupId} className="card-glass p-6 rounded-lg">
            <h3 className="font-heading text-lg font-semibold mb-4">{group.name}</h3>

            {groupDebts.length === 0 ? (
              <p className="text-muted-foreground">All settled!</p>
            ) : (
              <div className="space-y-3">
                {groupDebts.map((debt, idx) =>
                  Object.entries(debt.owes).map(([creditor, amount]) => (
                    <div key={`${debt.person}-${creditor}-${idx}`} className="flex items-center justify-between p-3 bg-card rounded-lg border border-border/50">
                      <div>
                        <p className="font-medium">
                          {debt.person} owes {creditor}
                        </p>
                        <p className="text-sm text-muted-foreground">₹{amount.toFixed(2)}</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => {
                          handleSettleUp(debt.person, creditor, amount, groupId);
                        }}
                      >
                        Mark Paid
                      </Button>
                    </div>
                  ))
                )}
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

  // Data state
  const [groups, setGroups] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [settlements, setSettlements] = useState<any[]>([]);
  const [groupMembersMap, setGroupMembersMap] = useState<Record<string, { id: string; name: string }[]>>({});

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
        setProfileForm({
          name: userResponse.user.name || "",
          email: userResponse.user.email || "",
          phone: formatIndianPhoneDisplay(userResponse.user.phone || ""),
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
          }
          setExpenses(allExpenses);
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
  const calculateGroupDebts = async (groupId: string | number): Promise<UserDebt[]> => {
    try {
      const response = await api.calculateDebts(groupId);
      if (response.debts) {
        // Transform backend debt format to frontend format
        return response.debts.map((debt: any) => ({
          person: debt.from?.name || debt.from?.email || "Unknown",
          owes: { [debt.to?.name || debt.to?.email || "Unknown"]: debt.amount },
          owed: {},
        }));
      }
    } catch (error) {
      console.error("Error calculating debts:", error);
    }
    return [];
  };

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
    const groupExpenses = expenses.filter(e => e.groupId === groupId || e.groupId?._id === groupId);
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

    // For now, we'll create groups without additional members
    // Members can be added later via email
    try {
      setLoading(true);
      console.log("Creating group:", { name: groupForm.name, description: groupForm.description, currency: groupForm.currency });
      
      const response = await api.createGroup(
        groupForm.name,
        groupForm.description || "",
        [], // Empty members array for now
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

    const memberIds = getMembersForGroup(selectedGroupId).map((member) => member.id);
    const splitMembers = memberIds.length > 0 ? memberIds : [payerId];
    const splitCount = splitMembers.length;
    const splitAmount = amount / splitCount;

    // Create splits array with user IDs from group members
    const splits = splitMembers.map((userId: string) => ({
      userId,
      amount: splitAmount,
    }));

    try {
      setLoading(true);
      console.log("Adding expense:", { selectedGroupId, description: expenseForm.description, amount, category: expenseForm.category, splits });
      
      const response = await api.addExpense(
        selectedGroupId,
        expenseForm.description,
        amount,
        expenseForm.category,
        splits,
        payerId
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
        
        setExpenseForm({ description: "", amount: "", category: "Food", paidBy: payerId, splitMembers: "" });
        setShowAddExpenseModal(false);
        toast.success("Expense Added!", {
          description: `₹${amount} split equally among ${splitCount} members.`,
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

  const handleLogout = () => {
    localStorage.removeItem("token");
    setIsAuthenticated(false);
    setCurrentUser(null);
    setGroups([]);
    setExpenses([]);
    setSettlements([]);
    setGroupMembersMap({});
    setSelectedGroupId(null);
    setShowProfileModal(false);
    setShowAuthModal(true);
    setActiveTab("groups");
    toast.success("Logged out", { description: "See you soon!" });
  };

  const handleSettleUp = (from: string, to: string, amount: number, groupId: number) => {
    const settlement: Settlement = {
      id: Math.max(0, ...settlements.map(s => s.id)) + 1,
      groupId,
      from,
      to,
      amount,
      status: "settled",
      date: new Date().toISOString().split("T")[0],
    };

    setSettlements([...settlements, settlement]);
    toast.success("Settlement Recorded!", {
      description: `${from} paid ₹${amount} to ${to}.`,
    });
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
              ₹{expenses.reduce((sum, e) => sum + (e.amount || 0), 0).toLocaleString()}
            </p>
          </div>
          <div className="card-glass">
            <p className="text-sm text-muted-foreground mb-1">Your Share</p>
            <p className="text-3xl font-heading font-bold text-success">
              ₹{groupTotals ? Object.values(groupTotals).reduce((sum: number, totals: any) => sum + (totals?.userTotal || 0), 0).toLocaleString() : "0"}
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
              {settlements.filter(s => s.status === "pending").length}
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
                        <p className="text-2xl font-bold">₹{groupTotals[groupId]?.totalAmount || 0}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Your Share</p>
                        <p className="text-lg font-semibold text-success">₹{groupTotals[groupId]?.userTotal || 0}</p>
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
                        <span className="font-semibold text-sm min-w-16">₹{amount}</span>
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
                      <span className="text-lg font-bold text-primary">₹{amount}</span>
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
                  placeholder="+91 XXXXX XXXXX"
                  value={authForm.phone}
                  onChange={(e) => setAuthForm({ ...authForm, phone: formatIndianPhoneInput(e.target.value) })}
                />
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
                </select>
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
                    {selectedGroupId && getMembersForGroup(selectedGroupId).length > 0 ? (
                      getMembersForGroup(selectedGroupId).map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.name}
                        </option>
                      ))
                    ) : (
                      currentUserId && (
                        <option value={currentUserId}>{currentUser?.name || "You"}</option>
                      )
                    )}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowProfileModal(false)}></div>
          <div className="relative bg-card rounded-lg p-6 w-full max-w-md shadow-xl border border-border/50">
            <div className="flex items-center justify-between mb-4">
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
                  placeholder="+91 XXXXX XXXXX"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: formatIndianPhoneInput(e.target.value) })}
                />
              </div>

              <div className="flex gap-3 pt-4">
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
    </div>
  );
};

export default Index;
