import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Loader2, ArrowRight } from "lucide-react";
import api from "@/services/api";

interface Settlement {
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

interface SettlementsCardProps {
  groupId: string;
  refreshTrigger?: number;
}

export function SettlementsCard({ groupId, refreshTrigger }: SettlementsCardProps) {
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSettlements = async () => {
      try {
        setLoading(true);
        const response = await api.getGroupSettlements(groupId);
        if (response.settlements) {
          setSettlements(response.settlements);
        }
      } catch (error) {
        console.error("Error loading settlements:", error);
      } finally {
        setLoading(false);
      }
    };

    loadSettlements();
  }, [groupId, refreshTrigger]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Settlement Recommendations</CardTitle>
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
        <CardTitle>Settlement Recommendations</CardTitle>
      </CardHeader>
      <CardContent>
        {settlements.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-center">
              <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-2" />
              <p className="text-muted-foreground">All settled!</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {settlements.map((settlement, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-card rounded-lg border border-border/50">
                <div className="flex items-center gap-3 flex-1">
                  <div>
                    <p className="font-medium">{settlement.from.name}</p>
                    <p className="text-xs text-muted-foreground">{settlement.from.email}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{settlement.to.name}</p>
                    <p className="text-xs text-muted-foreground">{settlement.to.email}</p>
                  </div>
                </div>
                <div className="text-right space-y-2">
                  <Badge variant="outline">₹{settlement.amount.toFixed(2)}</Badge>
                  <Button size="sm" variant="ghost">
                    Mark Paid
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
