import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckIcon, Clock } from "lucide-react";

interface SuccessModalProps {
  open: boolean;
  onClose: () => void;
  isScheduled?: boolean;
  scheduledFor?: Date;
}

export function SuccessModal({ 
  open, 
  onClose, 
  isScheduled = false,
  scheduledFor
}: SuccessModalProps) {
  // Format the date and time if provided
  const formatDate = (date?: Date) => {
    if (!date) return "";
    
    const formattedDate = new Intl.DateTimeFormat('es', { 
      dateStyle: 'long',
      timeStyle: 'short' 
    }).format(date);
    
    return formattedDate;
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-primary-800/80 text-white backdrop-blur-md border border-white/10 p-6 rounded-xl max-w-md">
        <div className="text-center">
          <div className={`w-16 h-16 mx-auto ${isScheduled ? 'bg-blue-500' : 'bg-green-500'} rounded-full flex items-center justify-center mb-4`}>
            {isScheduled ? (
              <Clock className="h-8 w-8 text-white" />
            ) : (
              <CheckIcon className="h-8 w-8 text-white" />
            )}
          </div>
          
          {isScheduled ? (
            <>
              <h3 className="text-xl font-bold mb-2">¡Notificación Programada!</h3>
              <p className="mb-6">
                Tu notificación ha sido programada exitosamente
                {scheduledFor ? ` para ${formatDate(scheduledFor)}` : ''}.
              </p>
            </>
          ) : (
            <>
              <h3 className="text-xl font-bold mb-2">¡Notificación Enviada!</h3>
              <p className="mb-6">Tu notificación ha sido enviada exitosamente a todos tus suscriptores.</p>
            </>
          )}
          
          <Button 
            onClick={onClose}
            className="bg-white text-primary-700 hover:bg-gray-100"
          >
            Aceptar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
