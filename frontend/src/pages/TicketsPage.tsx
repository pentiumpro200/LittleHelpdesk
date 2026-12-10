import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box, Typography, Button, Table, TableHead, TableBody, TableRow, TableCell,
  TablePagination, Chip, TextField, MenuItem, IconButton, Tooltip,
  Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useAuth } from '../store/AuthContext';
import { getTickets, createTicket, getMyCompany, getCompanies } from '../services/api';
import { Ticket } from '../types';

const statusColors: Record<string, string> = {
  new: '#2196f3', open: '#ff9800', pending: '#9c27b0', resolved: '#4caf50', closed: '#9e9e9e'
};

const TicketsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || '');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Create dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [companies, setCompanies] = useState<any[]>([]);
  const [ticketForm, setTicketForm] = useState({
    title: '', description: '', ticket_type: 'incident', priority: 'medium', company: ''
  });

  const fetchTickets = useCallback(() => {
    setLoading(true);
    const params: any = { page: page + 1, page_size: rowsPerPage };
    if (statusFilter) params.status = statusFilter;
    if (typeFilter) params.ticket_type = typeFilter;
    if (search) params.search = search;
    getTickets(params)
      .then(({ data }: any) => {
        setTickets(data.results || data);
        setTotal(data.count || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, rowsPerPage, statusFilter, typeFilter, search]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const handleOpenCreate = async () => {
    if (user?.is_company) {
      setDialogOpen(true);
    } else {
      try {
        const { data } = await getCompanies();
        setCompanies(data.results || data);
      } catch {}
      setDialogOpen(true);
    }
  };

  const handleCreate = async () => {
    try {
      const payload: any = { ...ticketForm };
      if (!user?.is_company) {
        payload.company = parseInt(ticketForm.company);
      } else {
        delete payload.company;
      }
      const { data } = await createTicket(payload);
      setDialogOpen(false);
      setTicketForm({ title: '', description: '', ticket_type: 'incident', priority: 'medium', company: '' });
      navigate(`/tickets/${data.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5">Заявки</Typography>
        <Box>
          <Tooltip title="Обновить"><IconButton onClick={fetchTickets}><RefreshIcon /></IconButton></Tooltip>
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}>
            Создать заявку
          </Button>
        </Box>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
        <TextField size="small" label="Поиск" value={search} onChange={(e: any) => setSearch(e.target.value)} sx={{ minWidth: 200 }} />
        <TextField select size="small" label="Статус" value={statusFilter} onChange={(e: any) => setStatusFilter(e.target.value)} sx={{ minWidth: 150 }}>
          <MenuItem value="">Все</MenuItem>
          <MenuItem value="new">Новая</MenuItem>
          <MenuItem value="open">В работе</MenuItem>
          <MenuItem value="pending">Ожидает</MenuItem>
          <MenuItem value="resolved">Решена</MenuItem>
          <MenuItem value="closed">Закрыта</MenuItem>
        </TextField>
        <TextField select size="small" label="Тип" value={typeFilter} onChange={(e: any) => setTypeFilter(e.target.value)} sx={{ minWidth: 200 }}>
          <MenuItem value="">Все</MenuItem>
          <MenuItem value="recurring">Повторяющаяся проблема</MenuItem>
          <MenuItem value="incident">Инцидент</MenuItem>
          <MenuItem value="service_request">Запрос на обслуживание</MenuItem>
          <MenuItem value="question">Вопрос по работе</MenuItem>
        </TextField>
      </Box>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Номер</TableCell>
            <TableCell>Тема</TableCell>
            <TableCell>Компания</TableCell>
            <TableCell>Тип</TableCell>
            <TableCell>Статус</TableCell>
            <TableCell>Приоритет</TableCell>
            <TableCell>Дата</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {tickets.map((ticket: any) => (
            <TableRow key={ticket.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/tickets/${ticket.id}`)}>
              <TableCell>{ticket.number}</TableCell>
              <TableCell>{ticket.title}{ticket.messages_count > 0 && <Chip label={ticket.messages_count} size="small" sx={{ ml: 1 }} />}</TableCell>
              <TableCell>{ticket.company_name}</TableCell>
              <TableCell><Chip label={ticket.ticket_type_display} size="small" variant="outlined" /></TableCell>
              <TableCell><Chip label={ticket.status_display} size="small" sx={{ bgcolor: statusColors[ticket.status], color: '#fff' }} /></TableCell>
              <TableCell><Chip label={ticket.priority_display} size="small" /></TableCell>
              <TableCell>{new Date(ticket.created_at).toLocaleDateString('ru')}</TableCell>
            </TableRow>
          ))}
          {tickets.length === 0 && !loading && (
            <TableRow><TableCell colSpan={7} align="center">Нет заявок</TableCell></TableRow>
          )}
        </TableBody>
      </Table>
      <TablePagination
        component="div"
        count={total}
        page={page}
        onPageChange={(_, p) => setPage(p)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(e: any) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
        labelRowsPerPage="Строк:"
      />

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Создать заявку</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Тема" value={ticketForm.title} onChange={(e: any) => setTicketForm({ ...ticketForm, title: e.target.value })} margin="dense" required />
          <TextField fullWidth multiline rows={3} label="Описание" value={ticketForm.description} onChange={(e: any) => setTicketForm({ ...ticketForm, description: e.target.value })} margin="dense" />
          <TextField select fullWidth label="Тип" value={ticketForm.ticket_type} onChange={(e: any) => setTicketForm({ ...ticketForm, ticket_type: e.target.value })} margin="dense">
            <MenuItem value="recurring">Повторяющаяся проблема</MenuItem>
            <MenuItem value="incident">Инцидент</MenuItem>
            <MenuItem value="service_request">Запрос на обслуживание</MenuItem>
            <MenuItem value="question">Вопрос по работе</MenuItem>
          </TextField>
          <TextField select fullWidth label="Приоритет" value={ticketForm.priority} onChange={(e: any) => setTicketForm({ ...ticketForm, priority: e.target.value })} margin="dense">
            <MenuItem value="low">Низкий</MenuItem>
            <MenuItem value="medium">Средний</MenuItem>
            <MenuItem value="high">Высокий</MenuItem>
            <MenuItem value="critical">Критический</MenuItem>
          </TextField>
          {!user?.is_company && (
            <TextField select fullWidth label="Компания" value={ticketForm.company} onChange={(e: any) => setTicketForm({ ...ticketForm, company: e.target.value })} margin="dense" required>
              {companies.map((c: any) => (
                <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
              ))}
            </TextField>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Отмена</Button>
          <Button variant="contained" onClick={handleCreate} disabled={!ticketForm.title || (!user?.is_company && !ticketForm.company)}>
            Создать
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TicketsPage;
