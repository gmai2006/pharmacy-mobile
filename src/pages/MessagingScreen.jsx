import React, { useState, useEffect, useRef } from 'react';
import { Send, Plus, Search, Phone, Info, X } from 'lucide-react';

const MessagingScreen = ({ showNotification, setUnreadMessages }) => {
  const [conversations, setConversations] = useState([
    {
      id: 1,
      pharmacist: 'Sarah Johnson',
      role: 'Pharmacist',
      lastMessage: 'Your prescription is ready for pickup!',
      lastMessageTime: '2 mins ago',
      unread: true,
      avatar: '👩‍⚕️',
      messages: [
        {
          id: 1,
          sender: 'pharmacist',
          text: 'Hello! Your Lisinopril prescription is ready.',
          timestamp: '10:15 AM'
        },
        {
          id: 2,
          sender: 'patient',
          text: 'Great! I can pick it up today?',
          timestamp: '10:16 AM'
        },
        {
          id: 3,
          sender: 'pharmacist',
          text: 'Yes! We\'re open until 9 PM today. See you soon!',
          timestamp: '10:17 AM'
        },
        {
          id: 4,
          sender: 'pharmacist',
          text: 'Your prescription is ready for pickup!',
          timestamp: '2 mins ago'
        }
      ]
    },
    {
      id: 2,
      pharmacist: 'Mike Chen',
      role: 'Head Pharmacist',
      lastMessage: 'Do you have any questions about the new medication?',
      lastMessageTime: '1 hour ago',
      unread: true,
      avatar: '👨‍⚕️',
      messages: [
        {
          id: 1,
          sender: 'pharmacist',
          text: 'Hi, I see you picked up your new allergy medication.',
          timestamp: '12:00 PM'
        },
        {
          id: 2,
          sender: 'patient',
          text: 'Yes, thanks for the recommendation!',
          timestamp: '12:01 PM'
        },
        {
          id: 3,
          sender: 'pharmacist',
          text: 'Do you have any questions about the new medication?',
          timestamp: '1 hour ago'
        }
      ]
    },
    {
      id: 3,
      pharmacist: 'Pharmacy Support',
      role: 'Support Team',
      lastMessage: 'Your order has been confirmed.',
      lastMessageTime: 'Yesterday',
      unread: false,
      avatar: '🏥',
      messages: [
        {
          id: 1,
          sender: 'pharmacist',
          text: 'Thank you for your order!',
          timestamp: 'Yesterday 3:45 PM'
        },
        {
          id: 2,
          sender: 'pharmacist',
          text: 'Your order has been confirmed.',
          timestamp: 'Yesterday 3:45 PM'
        }
      ]
    }
  ]);

  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [selectedConversation?.messages]);

  const filteredConversations = conversations.filter(conv =>
    conv.pharmacist.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedConversation) return;

    const updatedConversations = conversations.map(conv => {
      if (conv.id === selectedConversation.id) {
        const newMessage = {
          id: conv.messages.length + 1,
          sender: 'patient',
          text: messageInput,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        return {
          ...conv,
          messages: [...conv.messages, newMessage],
          lastMessage: messageInput,
          lastMessageTime: 'now'
        };
      }
      return conv;
    });

    setConversations(updatedConversations);
    setSelectedConversation({
      ...selectedConversation,
      messages: [...selectedConversation.messages, {
        id: selectedConversation.messages.length + 1,
        sender: 'patient',
        text: messageInput,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]
    });
    setMessageInput('');
    showNotification('Message sent', 'success');
  };

  const handleStartConversation = () => {
    const newConversation = {
      id: conversations.length + 1,
      pharmacist: 'New Pharmacist',
      role: 'Pharmacist',
      lastMessage: '',
      lastMessageTime: 'now',
      unread: false,
      avatar: '👤',
      messages: []
    };
    setConversations([newConversation, ...conversations]);
    setSelectedConversation(newConversation);
  };

  if (selectedConversation) {
    return (
      <div className="fixed inset-0 bg-white z-50 flex flex-col max-w-md mx-auto">
        {/* Chat Header */}
        <div className="bg-blue-600 text-white p-4 flex justify-between items-center sticky top-0">
          <div>
            <h2 className="font-bold">{selectedConversation.pharmacist}</h2>
            <p className="text-xs text-blue-100">{selectedConversation.role}</p>
          </div>
          <div className="flex gap-3">
            <button className="p-2 hover:bg-blue-500 rounded-full transition">
              <Phone size={20} />
            </button>
            <button
              onClick={() => setSelectedConversation(null)}
              className="p-2 hover:bg-blue-500 rounded-full transition"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
          {selectedConversation.messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'patient' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs px-4 py-2 rounded-lg ${
                  msg.sender === 'patient'
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-white text-gray-900 border border-gray-200 rounded-bl-none'
                }`}
              >
                <p className="text-sm">{msg.text}</p>
                <p
                  className={`text-xs mt-1 ${
                    msg.sender === 'patient' ? 'text-blue-100' : 'text-gray-500'
                  }`}
                >
                  {msg.timestamp}
                </p>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        <div className="bg-white border-t border-gray-200 p-3 sticky bottom-0">
          <div className="flex gap-2">
            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Type a message..."
              className="flex-1 bg-gray-100 text-gray-900 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSendMessage}
              disabled={!messageInput.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white rounded-full p-2 transition"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 pb-8">
      {/* Header */}
      <div className="mb-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Messages</h1>
          <p className="text-gray-600 text-sm">Chat with our pharmacists</p>
        </div>
        <button
          onClick={handleStartConversation}
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-full p-2 transition"
        >
          <Plus size={20} />
        </button>
      </div>

      {/* Search */}
      <div className="mb-4 relative">
        <Search size={18} className="absolute left-3 top-3 text-gray-400" />
        <input
          type="text"
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-gray-100 text-gray-900 rounded-full pl-10 pr-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Conversations List */}
      <div className="space-y-2">
        {filteredConversations.length > 0 ? (
          filteredConversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => {
                setSelectedConversation(conv);
                setUnreadMessages(0);
              }}
              className={`w-full text-left p-3 rounded-lg transition border ${
                conv.unread
                  ? 'bg-blue-50 border-blue-200 hover:bg-blue-100'
                  : 'bg-white border-gray-200 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="text-2xl flex-shrink-0">{conv.avatar}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <h3 className={`font-semibold text-gray-900 ${conv.unread ? 'font-bold' : ''}`}>
                      {conv.pharmacist}
                    </h3>
                    <span className="text-xs text-gray-500">{conv.lastMessageTime}</span>
                  </div>
                  <p className="text-gray-600 text-xs mb-1">{conv.role}</p>
                  <p className={`text-sm truncate ${conv.unread ? 'text-gray-900 font-semibold' : 'text-gray-600'}`}>
                    {conv.lastMessage}
                  </p>
                </div>
                {conv.unread && (
                  <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 mt-2"></div>
                )}
              </div>
            </button>
          ))
        ) : (
          <div className="text-center py-8">
            <MessageSquare size={40} className="mx-auto text-gray-300 mb-2" />
            <p className="text-gray-600">No conversations yet</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagingScreen;