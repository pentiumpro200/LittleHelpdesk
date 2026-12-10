import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import {
  Box, Typography, TextField, Button, Card, CardContent, CircularProgress, List, ListItemButton, ListItemText, Divider
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { useAuth } from '../store/AuthContext';
import { getChatRooms, getChatRoom, getMyChatRoom, markChatRead } from '../services/api';
import { ChatRoom, ChatMessage as ChatMsgType } from '../types';

const WS_URL = 'ws://localhost:8000/ws';

const ChatPage: React.FC = () => {
  const { roomId: paramRoomId } = useParams<{ roomId: string }>();
  const { user } = useAuth();
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [activeRoom, setActiveRoom] = useState<ChatRoom | null>(null);
  const [messages, setMessages] = useState<ChatMsgType[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (user?.is_company ? getMyChatRoom().then(({ data }) => {
      setRooms([data]);
      setActiveRoom(data);
      const roomId = data.id || data.company;
      if (roomId) {
        connectWS(roomId);
        markChatRead(roomId).catch(() => {});
      }
    }) : getChatRooms().then(({ data }) => {
      setRooms(data.results || data);
      if (paramRoomId) {
        const found = (data.results || data).find((r: ChatRoom) => r.id === parseInt(paramRoomId));
        if (found) { setActiveRoom(found); loadMessages(found.id); }
      }
    })).catch(() => {}).finally(() => setLoading(false));

    return () => { wsRef.current?.close(); };
  }, []);

  const connectWS = (roomId: number) => {
    wsRef.current?.close();
    const token = localStorage.getItem('access_token');
    const ws = new WebSocket(`${WS_URL}/chat/${roomId}/?token=${token}`);
    ws.onopen = () => {
      console.log('WebSocket connected to room', roomId);
    };
    ws.onmessage = (e) => {
      const data = JSON.parse(e.data);
      if (data.type === 'history') setMessages(data.messages);
      else if (data.type === 'message') setMessages((prev) => [...prev, data.message]);
    };
    ws.onerror = (e) => {
      console.error('WebSocket error', e);
    };
    ws.onclose = (e) => {
      console.log('WebSocket closed', e.code, e.reason);
    };
    wsRef.current = ws;
  };

  const loadMessages = async (roomId: number) => {
    try {
      const { data } = await getChatRoom(roomId);
      setMessages(data.messages || []);
      setActiveRoom(data);
      connectWS(roomId);
    } catch {}
  };

  const selectRoom = (room: ChatRoom) => {
    setActiveRoom(room);
    setMessages([]);
    markChatRead(room.id).catch(() => {});
    loadMessages(room.id);
  };

  const send = () => {
    if (!text.trim() || !wsRef.current) return;
    if (wsRef.current.readyState !== WebSocket.OPEN) {
      console.warn('WebSocket not open, readyState=', wsRef.current.readyState);
      return;
    }
    wsRef.current.send(JSON.stringify({ message: text }));
    setText('');
  };

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  if (loading) return <Box sx={{ textAlign: 'center', py: 5 }}><CircularProgress /></Box>;

  return (
    <Box sx={{ display: 'flex', height: 'calc(100vh - 130px)', gap: 2 }}>
      {user?.is_employee && !paramRoomId && (
        <Card sx={{ width: 280, flexShrink: 0, overflow: 'auto' }}>
          <Typography variant="subtitle1" sx={{ p: 2 }}>Чаты</Typography>
          <Divider />
          <List dense>
            {rooms.map((room: any) => (
              <ListItemButton
                key={room.id}
                selected={activeRoom?.id === room.id}
                onClick={() => selectRoom(room)}
              >
                <ListItemText
                  primary={room.company_name}
                  secondary={room.last_message?.body?.substring(0, 40) || 'Нет сообщений'}
                />
                {room.unread_count > 0 && (
                  <Box sx={{ bgcolor: 'primary.main', color: '#fff', borderRadius: '50%', px: 1, fontSize: 12 }}>
                    {room.unread_count}
                  </Box>
                )}
              </ListItemButton>
            ))}
          </List>
        </Card>
      )}

      <Card sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {activeRoom ? (
          <>
            <Box sx={{ p: 2, borderBottom: '1px solid #eee' }}>
              <Typography variant="subtitle1">{activeRoom.company_name}</Typography>
            </Box>
            <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
              {messages.map((msg: any) => (
                <Box
                  key={msg.id}
                  sx={{
                    mb: 1.5,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: msg.sender_id === user?.id ? 'flex-end' : 'flex-start',
                  }}
                >
                  <Typography variant="caption" color="text.secondary">
                    {msg.sender_name} • {new Date(msg.created_at).toLocaleTimeString('ru')}
                  </Typography>
                  <Box
                    sx={{
                      maxWidth: '70%',
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: msg.sender_id === user?.id ? 'primary.main' : 'grey.200',
                      color: msg.sender_id === user?.id ? '#fff' : 'text.primary',
                    }}
                  >
                    <Typography variant="body2">{msg.body}</Typography>
                  </Box>
                </Box>
              ))}
              <div ref={messagesEndRef} />
            </Box>
            <Box sx={{ p: 2, borderTop: '1px solid #eee', display: 'flex', gap: 1 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Сообщение..."
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
              />
              <Button variant="contained" onClick={send} disabled={!text.trim()}>
                <SendIcon />
              </Button>
            </Box>
          </>
        ) : (
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Typography color="text.secondary">Выберите чат слева</Typography>
          </Box>
        )}
      </Card>
    </Box>
  );
};

export default ChatPage;
