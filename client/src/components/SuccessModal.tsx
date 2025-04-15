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
      <DialogContent className="bg-primary-800/80 backdrop-blur-md border border-white/20 p-6 rounded-xl max-w-md shadow-2xl">
        <div className="text-center">
          <div className={`w-20 h-20 mx-auto ${isScheduled ? 'bg-blue-500' : 'bg-green-500'} rounded-full flex items-center justify-center mb-6 shadow-lg`}>
            {isScheduled ? (
              <Clock className="h-10 w-10 text-white" />
            ) : (
              <CheckIcon className="h-10 w-10 text-white" />
            )}
          </div>
          
          {isScheduled ? (
            <>
              <h3 className="text-2xl font-bold mb-3 text-blue-200">¡Notificación Programada!</h3>
              <p className="mb-6 text-white text-lg">
                Tu notificación ha sido programada exitosamente
                {scheduledFor ? ` para ${formatDate(scheduledFor)}` : ''}.
              </p>
            </>
          ) : (
            <>
              <h3 className="text-2xl font-bold mb-3 text-green-200">¡Notificación Enviada!</h3>
              <p className="mb-6 text-white text-lg">Tu notificación ha sido enviada exitosamente a todos tus suscriptores.</p>
            </>
          )}
          
          <Button 
            onClick={onClose}
            className="bg-white hover:bg-gray-200 text-primary-800 font-bold py-3 px-8 rounded-lg shadow-md border-none min-w-32 text-base"
          >
            Aceptar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
