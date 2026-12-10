import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid, Card, CardContent, Typography, Box, Chip, CircularProgress
} from '@mui/material';
import { getTicketStats, getTickets } from '../services/api';
import { Stats, Ticket } from '../types';

const statusColors: Record<string, string> = {
  new: '#2196f3', open: '#ff9800', pending: '#9c27b0', resolved: '#4caf50', closed: '#9e9e9e'
};

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats[]>([]);
  const [recentTickets, setRecentTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getTicketStats(),
      getTickets({ ordering: '-created_at', page_size: 10 }),
    ]).then(([statsRes, ticketsRes]) => {
      setStats(statsRes.data);
      setRecentTickets(ticketsRes.data.results || ticketsRes.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <Box sx={{ textAlign: 'center', py: 5 }}><CircularProgress /></Box>;

  const total = stats.reduce((sum, s) => sum + s.count, 0);

  return (
    <Box>
      <Typography variant="h5" gutterBottom>Панель управления</Typography>

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={2.4}>
          <Card sx={{ textAlign: 'center', bgcolor: '#e3f2fd' }}>
            <CardContent>
              <Typography variant="h3">{total}</Typography>
              <Typography variant="body2" color="text.secondary">Всего заявок</Typography>
            </CardContent>
          </Card>
        </Grid>
        {stats.map((s) => (
          <Grid item xs={12} sm={2.4} key={s.status}>
            <Card
              sx={{ textAlign: 'center', bgcolor: `${statusColors[s.status]}15`, cursor: 'pointer' }}
              onClick={() => navigate(`/tickets?status=${s.status}`)}
            >
              <CardContent>
                <Typography variant="h3">{s.count}</Typography>
                <Typography variant="body2" color="text.secondary">{s.label}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Typography variant="h6" gutterBottom>Последние заявки</Typography>
      {recentTickets.length === 0 ? (
        <Typography color="text.secondary">Нет заявок</Typography>
      ) : (
        recentTickets.map((ticket: any) => (
          <Card key={ticket.id} sx={{ mb: 1, cursor: 'pointer' }} onClick={() => navigate(`/tickets/${ticket.id}`)}>
            <CardContent sx={{ py: 1.5, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, minWidth: 120 }}>{ticket.number}</Typography>
              <Typography variant="body2" sx={{ flexGrow: 1 }}>{ticket.title}</Typography>
              <Chip
                label={ticket.status_display}
                size="small"
                sx={{ bgcolor: statusColors[ticket.status], color: '#fff' }}
              />
              <Chip label={ticket.priority_display} size="small" variant="outlined" />
              <Typography variant="caption" color="text.secondary">{ticket.company_name}</Typography>
            </CardContent>
          </Card>
        ))
      )}
    </Box>
  );
};

export default DashboardPage;
