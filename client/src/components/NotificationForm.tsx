import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { sendNotification } from "@/lib/api";
import { BellIcon, SendIcon } from "lucide-react";
import { notificationSchema } from "@shared/schema";
import { SuccessModal } from "./SuccessModal";

export function NotificationForm() {
  const [showModal, setShowModal] = useState(false);
  const MAX_CHARS = 120;

  const form = useForm({
    resolver: zodResolver(notificationSchema),
    defaultValues: {
      message: "",
    },
  });

  const message = form.watch("message");
  const charCount = message.length;
  const isWarning = charCount > 100;

  const mutation = useMutation({
    mutationFn: sendNotification,
    onSuccess: () => {
      setShowModal(true);
    },
  });

  function onSubmit(data: { message: string }) {
    mutation.mutate(data);
  }

  function closeModal() {
    setShowModal(false);
    form.reset();
  }

  return (
    <>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="text-left">
          <FormField
            control={form.control}
            name="message"
            render={({ field }) => (
              <FormItem className="mb-6">
                <FormLabel>Notification Message</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Textarea
                      placeholder="Type your notification message here..."
                      rows={4}
                      maxLength={MAX_CHARS}
                      className="block w-full p-4 border border-gray-300 rounded-lg bg-white/90 text-gray-900 text-sm focus:ring-primary focus:border-primary resize-none"
                      {...field}
                    />
                    <div className={`absolute bottom-3 right-3 text-xs ${isWarning ? 'text-red-500 font-bold' : 'text-gray-500'}`}>
                      <span>{charCount}</span>/<span>{MAX_CHARS}</span>
                    </div>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Card className="flex items-center justify-between p-4 rounded-xl mb-6 bg-white/25 backdrop-blur-md border border-white/30">
            <div className="flex items-center">
              <BellIcon className="text-primary mr-3 h-5 w-5" />
              <div>
                <h3 className="text-sm font-medium text-gray-900">Preview</h3>
                <p className="text-sm text-gray-600 italic">
                  {message ? message : "Your message will appear here..."}
                </p>
              </div>
            </div>
            <div>
              <span className="text-xs bg-gray-200 px-2 py-1 rounded-full text-gray-700">Mobile</span>
            </div>
          </Card>

          <div className="text-center">
            <Button 
              type="submit" 
              className="w-full md:w-auto bg-gradient-to-r from-primary to-indigo-600 hover:from-primary/90 hover:to-indigo-700 text-white font-medium py-6 px-8 rounded-xl shadow-lg transition-all duration-300"
              disabled={mutation.isPending}
            >
              <SendIcon className="h-4 w-4 mr-2" />
              {mutation.isPending ? "Sending..." : "Send Notification"}
            </Button>
          </div>
        </form>
      </Form>

      <SuccessModal open={showModal} onClose={closeModal} />
    </>
  );
}
