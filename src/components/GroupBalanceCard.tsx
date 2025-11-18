import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import api from "@/services/api";

interface Balance {
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  totalPaid: number;
  totalShare: number;
  netBalance: number;
}

interface GroupBalanceCardProps {
  groupId: string;
  refreshTrigger?: number;
}

export function GroupBalanceCard({ groupId, refreshTrigger }: GroupBalanceCardProps) {
  const [balances, setBalances] = useState<Balance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadBalances = async () => {
      try {
        setLoading(true);
        const response = await api.getGroupBalance(groupId);
        if (response.balances) {
          setBalances(response.balances);
        }
      } catch (error) {
        console.error("Error loading balances:", error);
      } finally {
        setLoading(false);
      }
    };

    loadBalances();
  }, [groupId, refreshTrigger]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Group Balances</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Group Balances</CardTitle>
      </CardHeader>
      <CardContent>
        {balances.length === 0 ? (
          <p className="text-muted-foreground">No expenses yet</p>
        ) : (
          <div className="space-y-3">
            {balances.map((balance) => (
              <div key={balance.userId._id} className="flex items-center justify-between p-3 bg-card rounded-lg border border-border/50">
                <div>
                  <p className="font-medium">{balance.userId.name}</p>
                  <p className="text-sm text-muted-foreground">{balance.userId.email}</p>
                </div>
                <div className="text-right space-y-1">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Paid: </span>
                    <span className="font-medium text-green-600">₹{balance.totalPaid.toFixed(2)}</span>
                  </div>
                  <div className="text-sm">
                    <span className="text-muted-foreground">Share: </span>
                    <span className="font-medium text-gray-600">₹{balance.totalShare.toFixed(2)}</span>
                  </div>
                  <div className="text-sm">
                    <Badge
                      variant={balance.netBalance > 0 ? "default" : balance.netBalance < 0 ? "destructive" : "secondary"}
                    >
                      {balance.netBalance > 0 ? "Gets back" : balance.netBalance < 0 ? "Owes" : "Settled"}{" "}
                      ₹{Math.abs(balance.netBalance).toFixed(2)}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
