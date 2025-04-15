import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckIcon } from "lucide-react";

interface SuccessModalProps {
  open: boolean;
  onClose: () => void;
}

export function SuccessModal({ open, onClose }: SuccessModalProps) {
  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-primary-800/80 text-white backdrop-blur-md border border-white/10 p-6 rounded-xl max-w-md">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto bg-green-500 rounded-full flex items-center justify-center mb-4">
            <CheckIcon className="h-8 w-8 text-white" />
          </div>
          <h3 className="text-xl font-bold mb-2">Notification Sent!</h3>
          <p className="mb-6">Your notification has been successfully sent to all your subscribers.</p>
          <Button 
            onClick={onClose}
            className="bg-white text-primary-700 hover:bg-gray-100"
          >
            Accept
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
