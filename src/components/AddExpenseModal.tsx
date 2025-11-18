import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import api from "@/services/api";
import { validateSplitDetails, validateParticipants, type SplitType } from "@/types/expense";

interface Member {
  id: string;
  name: string;
}

interface AddExpenseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  members: Member[];
  onExpenseAdded: () => void;
}

export function AddExpenseModal({ open, onOpenChange, groupId, members, onExpenseAdded }: AddExpenseModalProps) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food");
  const [paidBy, setPaidBy] = useState("");
  const [splitType, setSplitType] = useState("equal");
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>({});
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const handleParticipantToggle = (memberId: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(memberId) ? prev.filter((id) => id !== memberId) : [...prev, memberId]
    );
  };

  const handleSubmit = async () => {
    try {
      if (!description || !amount || !paidBy || selectedParticipants.length === 0) {
        toast.error("Please fill all required fields");
        return;
      }

      const numAmount = parseFloat(amount);
      if (isNaN(numAmount) || numAmount <= 0) {
        toast.error("Amount must be a positive number");
        return;
      }

      setLoading(true);

      // Validate participants
      validateParticipants(selectedParticipants);

      let splitDetails: any = {};

      if (splitType === "exact") {
        const amounts: Record<string, number> = {};
        selectedParticipants.forEach((id) => {
          const amt = parseFloat(exactAmounts[id] || "0");
          amounts[id] = amt;
        });
        splitDetails.amounts = amounts;
        validateSplitDetails(splitType as SplitType, numAmount, splitDetails);
      } else if (splitType === "percentage") {
        const percs: Record<string, number> = {};
        selectedParticipants.forEach((id) => {
          const perc = parseFloat(percentages[id] || "0");
          percs[id] = perc;
        });
        splitDetails.percentages = percs;
        validateSplitDetails(splitType as SplitType, numAmount, splitDetails);
      } else {
        // Equal split validation
        validateSplitDetails(splitType as SplitType, numAmount, splitDetails);
      }

      await api.addExpenseWithSplit(
        groupId,
        description,
        numAmount,
        category,
        paidBy,
        selectedParticipants,
        splitType,
        splitDetails
      );

      toast.success("Expense added successfully!");
      setDescription("");
      setAmount("");
      setCategory("Food");
      setPaidBy("");
      setSplitType("equal");
      setSelectedParticipants([]);
      setExactAmounts({});
      setPercentages({});
      onOpenChange(false);
      onExpenseAdded();
    } catch (error: any) {
      toast.error(error.message || "Failed to add expense");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Expense</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Description */}
          <div>
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              placeholder="e.g., Dinner at restaurant"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {/* Amount */}
          <div>
            <Label htmlFor="amount">Amount (₹)</Label>
            <Input
              id="amount"
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              step="0.01"
            />
          </div>

          {/* Category */}
          <div>
            <Label htmlFor="category">Category</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger id="category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Food">Food</SelectItem>
                <SelectItem value="Transport">Transport</SelectItem>
                <SelectItem value="Accommodation">Accommodation</SelectItem>
                <SelectItem value="Entertainment">Entertainment</SelectItem>
                <SelectItem value="Shopping">Shopping</SelectItem>
                <SelectItem value="Utilities">Utilities</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Paid By */}
          <div>
            <Label htmlFor="paidBy">Paid By</Label>
            <Select value={paidBy} onValueChange={setPaidBy}>
              <SelectTrigger id="paidBy">
                <SelectValue placeholder="Select member" />
              </SelectTrigger>
              <SelectContent>
                {members.map((member) => (
                  <SelectItem key={member.id} value={member.id}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Split Type */}
          <div>
            <Label>Split Type</Label>
            <RadioGroup value={splitType} onValueChange={setSplitType}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="equal" id="equal" />
                <Label htmlFor="equal" className="cursor-pointer">
                  Equal Split
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="exact" id="exact" />
                <Label htmlFor="exact" className="cursor-pointer">
                  Exact Amounts
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="percentage" id="percentage" />
                <Label htmlFor="percentage" className="cursor-pointer">
                  Percentage
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Participants */}
          <div>
            <Label>Participants</Label>
            <div className="space-y-2 mt-2">
              {members.map((member) => (
                <div key={member.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={member.id}
                    checked={selectedParticipants.includes(member.id)}
                    onCheckedChange={() => handleParticipantToggle(member.id)}
                  />
                  <Label htmlFor={member.id} className="cursor-pointer">
                    {member.name}
                  </Label>

                  {/* Exact Amount Input */}
                  {splitType === "exact" && selectedParticipants.includes(member.id) && (
                    <Input
                      type="number"
                      placeholder="Amount"
                      value={exactAmounts[member.id] || ""}
                      onChange={(e) =>
                        setExactAmounts((prev) => ({
                          ...prev,
                          [member.id]: e.target.value,
                        }))
                      }
                      className="w-24"
                      step="0.01"
                    />
                  )}

                  {/* Percentage Input */}
                  {splitType === "percentage" && selectedParticipants.includes(member.id) && (
                    <Input
                      type="number"
                      placeholder="%"
                      value={percentages[member.id] || ""}
                      onChange={(e) =>
                        setPercentages((prev) => ({
                          ...prev,
                          [member.id]: e.target.value,
                        }))
                      }
                      className="w-20"
                      min="0"
                      max="100"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-2 justify-end pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? "Adding..." : "Add Expense"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
