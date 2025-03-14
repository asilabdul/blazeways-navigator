
import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Users, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

// Types for our chat functionality
interface ChatMessage {
  id: string;
  sender: string;
  content: string;
  timestamp: number;
  isCarpool?: boolean;
  isMedical?: boolean;
  isEmergency?: boolean;
  location?: {
    lat: number;
    lng: number;
  };
}

interface ChatUser {
  id: string;
  name: string;
  avatar?: string;
  isEvacTeam?: boolean;
  isNearby?: boolean;
  status?: 'online' | 'away' | 'offline';
}

interface ChatPanelProps {
  open: boolean;
  onClose: () => void;
  username: string;
  userLocation: {
    lat: number;
    lng: number;
  };
}

const ChatPanel = ({ open, onClose, username, userLocation }: ChatPanelProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [selectedUser, setSelectedUser] = useState<ChatUser | null>(null);
  const [globalChat, setGlobalChat] = useState(true);
  const [offerCarpool, setOfferCarpool] = useState(false);
  const [carpoolDetails, setCarpoolDetails] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    // Generate some fake users & messages when component mounts
    generateFakeUsers();
    generateFakeMessages();
  }, []);
  
  useEffect(() => {
    // Scroll to bottom when messages change
    scrollToBottom();
  }, [messages]);
  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };
  
  const generateFakeUsers = () => {
    const fakeUsers: ChatUser[] = [
      { 
        id: 'evac-team-1', 
        name: 'Evac Team Alpha', 
        isEvacTeam: true, 
        isNearby: true,
        status: 'online'
      },
      { 
        id: 'evac-team-2', 
        name: 'Medical Response Team', 
        isEvacTeam: true, 
        isNearby: true,
        status: 'online'
      },
      { 
        id: 'user-1', 
        name: 'Sarah Chen', 
        isNearby: true,
        status: 'online'
      },
      { 
        id: 'user-2', 
        name: 'Miguel Rodriguez', 
        isNearby: true,
        status: 'online'
      },
      { 
        id: 'user-3', 
        name: 'Aisha Williams', 
        isNearby: true,
        status: 'away'
      },
      { 
        id: 'user-4', 
        name: 'David Park', 
        isNearby: true,
        status: 'online'
      }
    ];
    
    setUsers(fakeUsers);
  };
  
  const generateFakeMessages = () => {
    const fakeMessages: ChatMessage[] = [
      {
        id: '1',
        sender: 'Evac Team Alpha',
        content: 'Attention everyone in the Mountain View area: We are organizing pickup points at Central Park and Community Center. If you need evacuation assistance, please reply here.',
        timestamp: Date.now() - 1000 * 60 * 25,
        isEmergency: true,
        location: {
          lat: userLocation.lat + 0.01,
          lng: userLocation.lng - 0.01
        }
      },
      {
        id: '2',
        sender: 'Sarah Chen',
        content: 'I have a minivan with space for 6 people. I can help transport people from the Oak Hill neighborhood to the shelter. Reply if you need a ride.',
        timestamp: Date.now() - 1000 * 60 * 15,
        isCarpool: true
      },
      {
        id: '3',
        sender: 'Medical Response Team',
        content: 'We have medical staff stationed at all evacuation centers. If you require medical assistance but cannot travel, please share your location and we will try to reach you.',
        timestamp: Date.now() - 1000 * 60 * 10,
        isMedical: true
      }
    ];
    
    setMessages(fakeMessages);
  };
  
  const handleSendMessage = () => {
    if (!messageInput.trim()) return;
    
    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: username,
      content: messageInput,
      timestamp: Date.now(),
      location: userLocation,
      isCarpool: offerCarpool
    };
    
    setMessages([...messages, newMessage]);
    setMessageInput('');
    
    if (offerCarpool) {
      toast.success("Carpool offer posted! Others in your area will see it.");
      setOfferCarpool(false);
    }
  };
  
  const handleSendCarpool = () => {
    if (!carpoolDetails.trim()) return;
    
    const newMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: username,
      content: `🚗 CARPOOL OFFER: ${carpoolDetails}`,
      timestamp: Date.now(),
      location: userLocation,
      isCarpool: true
    };
    
    setMessages([...messages, newMessage]);
    setCarpoolDetails('');
    setOfferCarpool(false);
    
    toast.success("Carpool offer posted! Others in your area will see it.");
  };
  
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent className="sm:max-w-md md:max-w-lg p-0 flex flex-col h-full">
        <SheetHeader className="px-6 py-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            BlazeWays Chat
          </SheetTitle>
        </SheetHeader>
        
        <div className="flex flex-1 overflow-hidden">
          {/* Users sidebar */}
          <div className="w-1/3 border-r overflow-y-auto p-3 flex flex-col">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-medium text-muted-foreground">Nearby Users</h3>
              <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                {users.length}
              </span>
            </div>
            
            <div 
              className={`flex items-center gap-2 p-2 rounded-md mb-1 cursor-pointer ${globalChat ? 'bg-accent' : 'hover:bg-accent/50'}`}
              onClick={() => {
                setGlobalChat(true);
                setSelectedUser(null);
              }}
            >
              <Users className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Area Chat</span>
            </div>
            
            <div className="space-y-1 mt-2">
              {users.map(user => (
                <div 
                  key={user.id}
                  className={`flex items-center gap-2 p-2 rounded-md cursor-pointer ${selectedUser?.id === user.id ? 'bg-accent' : 'hover:bg-accent/50'}`}
                  onClick={() => {
                    setSelectedUser(user);
                    setGlobalChat(false);
                  }}
                >
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className={`${user.isEvacTeam ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'} text-xs`}>
                      {user.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {user.name}
                      {user.isEvacTeam && <span className="ml-1 text-xs text-green-600">• Team</span>}
                    </p>
                  </div>
                  <span className={`h-2 w-2 rounded-full ${
                    user.status === 'online' ? 'bg-green-500' : 
                    user.status === 'away' ? 'bg-yellow-500' : 'bg-gray-400'
                  }`}></span>
                </div>
              ))}
            </div>
          </div>
          
          {/* Chat area */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map(message => (
                <div 
                  key={message.id} 
                  className={`flex flex-col ${message.sender === username ? 'items-end' : 'items-start'}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-muted-foreground">{message.sender}</span>
                    <span className="text-xs text-muted-foreground">{formatTime(message.timestamp)}</span>
                  </div>
                  <div 
                    className={`rounded-lg px-4 py-2 max-w-[80%] ${
                      message.sender === username 
                        ? 'bg-primary text-primary-foreground' 
                        : message.isEmergency 
                          ? 'bg-destructive/10 text-destructive border border-destructive/20' 
                          : message.isCarpool
                            ? 'bg-green-100 text-green-800 border border-green-200'
                            : message.isMedical
                              ? 'bg-blue-100 text-blue-800 border border-blue-200'
                              : 'bg-muted'
                    }`}
                  >
                    {message.content}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
            
            {/* Carpool offer form */}
            {offerCarpool && (
              <div className="p-3 border-t">
                <h4 className="text-sm font-medium mb-2">Post Carpool Details</h4>
                <Textarea 
                  placeholder="Describe your carpool offer (vehicle, seats available, pickup location, etc.)"
                  value={carpoolDetails}
                  onChange={e => setCarpoolDetails(e.target.value)}
                  className="mb-2"
                  rows={3}
                />
                <div className="flex gap-2">
                  <Button 
                    onClick={handleSendCarpool}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    Post Carpool Offer
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => setOfferCarpool(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
            
            {/* Message input */}
            {!offerCarpool && (
              <div className="p-3 border-t flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={messageInput}
                  onChange={e => setMessageInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                  className="flex-1"
                />
                <Button 
                  size="icon"
                  onClick={handleSendMessage}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            )}
            
            {/* Action buttons */}
            <div className="p-3 border-t flex justify-between">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => setOfferCarpool(true)}
              >
                Offer Carpool
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => {
                  toast.info("Message sent to emergency services");
                }}
              >
                Request Help
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default ChatPanel;
