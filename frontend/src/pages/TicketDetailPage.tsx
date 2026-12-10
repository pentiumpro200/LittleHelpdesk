import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, TextField, Button, Chip, Grid,
  MenuItem, CircularProgress, Divider, FormControlLabel, Checkbox
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useAuth } from '../store/AuthContext';
import { getTicket, addTicketMessage, updateTicketStatus, assignTicket } from '../services/api';
import { Ticket } from '../types';

const statusColors: Record<string, string> = {
  new: '#2196f3', open: '#ff9800', pending: '#9c27b0', resolved: '#4caf50', closed: '#9e9e9e'
};

const TicketDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [message, setMessage] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchTicket = useCallback(() => {
    if (!id) return;
    setLoading(true);
    getTicket(parseInt(id))
      .then(({ data }) => setTicket(data))
      .catch(() => navigate('/tickets'))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  useEffect(() => { fetchTicket(); }, [fetchTicket]);

  const handleSendMessage = async () => {
    if (!message.trim() || !ticket) return;
    await addTicketMessage(ticket.id, message, isInternal);
    setMessage('');
    fetchTicket();
  };

  const handleStatusChange = async (status: string) => {
    if (!ticket) return;
    await updateTicketStatus(ticket.id, status);
    fetchTicket();
  };

  if (loading) return <Box sx={{ textAlign: 'center', py: 5 }}><CircularProgress /></Box>;
  if (!ticket) return null;

  return (
    <Box>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/tickets')} sx={{ mb: 2 }}>
        Назад к списку
      </Button>

      <Card sx={{ mb: 2 }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
            <Box>
              <Typography variant="caption" color="text.secondary">{ticket.number}</Typography>
              <Typography variant="h5">{ticket.title}</Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Chip label={ticket.status_display} sx={{ bgcolor: statusColors[ticket.status], color: '#fff' }} />
              <Chip label={ticket.priority_display} variant="outlined" />
              <Chip label={ticket.ticket_type_display} variant="outlined" />
            </Box>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Компания: {ticket.company_name} | Автор: {ticket.author_name} |
            Создано: {new Date(ticket.created_at).toLocaleString('ru')}
          </Typography>
          {ticket.description && (
            <Typography sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
              {ticket.description}
            </Typography>
          )}

          {user?.is_employee && (
            <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
              <TextField
                select
                size="small"
                label="Статус"
                value={ticket.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                sx={{ minWidth: 150 }}
              >
                <MenuItem value="new">Новая</MenuItem>
                <MenuItem value="open">В работе</MenuItem>
                <MenuItem value="pending">Ожидает</MenuItem>
                <MenuItem value="resolved">Решена</MenuItem>
                <MenuItem value="closed">Закрыта</MenuItem>
              </TextField>
            </Box>
          )}
        </CardContent>
      </Card>

      <Typography variant="h6" gutterBottom>Сообщения ({ticket.messages?.length || 0})</Typography>

      {ticket.messages?.map((msg: any) => (
        <Card key={msg.id} sx={{ mb: 1, bgcolor: msg.is_internal ? '#fff3e0' : 'white' }}>
          <CardContent sx={{ py: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="body2" fontWeight={600}>
                {msg.author?.full_name || msg.author?.username}
                {msg.is_internal && <Chip label="Внутренняя" size="small" sx={{ ml: 1, bgcolor: '#ff9800', color: '#fff' }} />}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {new Date(msg.created_at).toLocaleString('ru')}
              </Typography>
            </Box>
            <Typography variant="body1">{msg.body}</Typography>
          </CardContent>
        </Card>
      ))}

      <Divider sx={{ my: 2 }} />

      <Card>
        <CardContent>
          <TextField
            fullWidth
            multiline
            rows={3}
            placeholder="Введите сообщение..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            sx={{ mb: 1 }}
          />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {user?.is_employee && (
              <FormControlLabel
                control={<Checkbox checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} size="small" />}
                label="Внутренняя заметка"
              />
            )}
            <Button
              variant="contained"
              onClick={handleSendMessage}
              disabled={!message.trim()}
            >
              Отправить
            </Button>
          </Box>
        </CardContent>
      </Card>

      {ticket.history && ticket.history.length > 0 && (
        <>
          <Typography variant="h6" sx={{ mt: 3 }} gutterBottom>История изменений</Typography>
          {ticket.history.map((entry: any) => (
            <Card key={entry.id} sx={{ mb: 0.5 }} variant="outlined">
              <CardContent sx={{ py: 1 }}>
                <Typography variant="body2">
                  <strong>{entry.field_name}</strong>: {entry.old_value || '(пусто)'} → {entry.new_value}
                  {' | '}
                  <Typography variant="caption" color="text.secondary" component="span">
                    {entry.changed_by_name}, {new Date(entry.created_at).toLocaleString('ru')}
                  </Typography>
                </Typography>
              </CardContent>
            </Card>
          ))}
        </>
      )}
    </Box>
  );
};

export default TicketDetailPage;
