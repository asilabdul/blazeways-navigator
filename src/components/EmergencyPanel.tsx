import { useState } from 'react';
import { 
  AlertTriangle, X, User, Phone, Users, 
  MessageSquare, Send, MapPin, CheckCircle2,
  Accessibility
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

import { type Coordinates } from '@/utils/mapboxService';
import { fireDataService } from '@/utils/fireDataService';

type EmergencyPanelProps = {
  userLocation: Coordinates;
  onClose: () => void;
};

const EmergencyPanel = ({ userLocation, onClose }: EmergencyPanelProps) => {
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    people: 1,
    needsAssistance: false,
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({
      ...prev,
      [name]: value
    }));
  };
  
  const handleSwitchChange = (checked: boolean) => {
    setFormState(prev => ({
      ...prev,
      needsAssistance: checked
    }));
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      const result = await fireDataService.submitEvacuationRequest(
        userLocation,
        formState
      );
      
      if (result.success) {
        setIsSuccess(true);
        toast.success('Evacuation request submitted', {
          description: result.message,
          duration: 6000,
        });
      } else {
        toast.error('Failed to submit request', {
          description: result.message,
        });
      }
    } catch (error) {
      console.error('Error submitting evacuation request:', error);
      toast.error('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-lg shadow-xl overflow-hidden animate-fade-in">
        {!isSuccess ? (
          <>
            <div className="bg-danger/10 p-4 flex items-start justify-between border-b border-border">
              <div className="flex items-center gap-3">
                <div className="bg-danger/20 p-2 rounded-full">
                  <AlertTriangle className="h-5 w-5 text-danger" />
                </div>
                <div>
                  <h2 className="font-semibold text-lg">Emergency Evacuation</h2>
                  <p className="text-sm text-muted-foreground">Request immediate assistance</p>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} className="mt-1">
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
              </Button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="flex items-center gap-2 p-2 bg-muted rounded-md text-sm mb-4">
                <MapPin className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                <p className="text-muted-foreground overflow-hidden overflow-ellipsis">
                  Location: {userLocation.lat.toFixed(6)}, {userLocation.lng.toFixed(6)}
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">
                  Your Name
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="name"
                    name="name"
                    value={formState.name}
                    onChange={handleChange}
                    className="pl-10"
                    placeholder="Full name"
                    required
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium">
                  Phone Number
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="phone"
                    name="phone"
                    value={formState.phone}
                    onChange={handleChange}
                    className="pl-10"
                    placeholder="Emergency contact number"
                    required
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="people" className="text-sm font-medium">
                  Number of People
                </Label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="people"
                    name="people"
                    type="number"
                    min="1"
                    value={formState.people}
                    onChange={handleChange}
                    className="pl-10"
                    placeholder="How many people need evacuation"
                    required
                  />
                </div>
              </div>
              
              <div className="flex items-center justify-between space-x-2">
                <Label htmlFor="needs-assistance" className="text-sm font-medium flex items-center gap-2">
                  <Accessibility className="h-4 w-4 text-muted-foreground" />
                  Needs Medical/Mobility Assistance
                </Label>
                <Switch
                  id="needs-assistance"
                  checked={formState.needsAssistance}
                  onCheckedChange={handleSwitchChange}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="message" className="text-sm font-medium">
                  Additional Information
                </Label>
                <div className="relative">
                  <MessageSquare className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Textarea
                    id="message"
                    name="message"
                    value={formState.message}
                    onChange={handleChange}
                    className="pl-10 min-h-[100px]"
                    placeholder="Add any details that emergency services should know"
                  />
                </div>
              </div>
              
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-danger hover:bg-danger/90 text-white py-6 gap-2"
              >
                {isSubmitting ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    <span>Submitting...</span>
                  </div>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>Send Emergency Request</span>
                  </>
                )}
              </Button>
            </form>
          </>
        ) : (
          <div className="p-6 flex flex-col items-center text-center">
            <div className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mb-6 animate-fade-in">
              <CheckCircle2 className="h-10 w-10 text-success" />
            </div>
            
            <h2 className="text-xl font-semibold mb-2">Request Submitted</h2>
            <p className="text-muted-foreground mb-6">
              Your evacuation request has been received. Emergency services have been notified and will contact you shortly.
            </p>
            
            <div className="bg-muted/50 p-4 rounded-lg w-full mb-6">
              <p className="text-sm font-medium">Important:</p>
              <ul className="text-sm text-muted-foreground text-left list-disc pl-5 mt-2 space-y-1">
                <li>Keep your phone charged and nearby</li>
                <li>Gather essential items and documents</li>
                <li>Stay indoors and await instructions</li>
                <li>If conditions worsen, call 911 immediately</li>
              </ul>
            </div>
            
            <Button 
              variant="outline" 
              onClick={onClose}
              className="w-full"
            >
              Close
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default EmergencyPanel;
