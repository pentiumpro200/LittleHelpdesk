import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Chip, Table, TableHead,
  TableRow, TableCell, TableBody, Dialog, DialogTitle, DialogContent,
  DialogActions, IconButton, Snackbar, Alert
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { useAuth } from '../store/AuthContext';
import { getUsers, createUser, updateUser } from '../services/api';
import api from '../services/api';
import { User } from '../types';

const UsersPage: React.FC = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    username: '', password: '', first_name: '', last_name: '', middle_name: '',
    email: '', phone: '', role: 'employee'
  });
  const [snackbar, setSnackbar] = useState('');

  const fetchUsers = () => {
    getUsers().then(({ data }: any) => setUsers(data.results || data));
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async () => {
    try {
      await createUser(form);
      setDialogOpen(false);
      setForm({ username: '', password: '', first_name: '', last_name: '', middle_name: '', email: '', phone: '', role: 'employee' });
      fetchUsers();
      setSnackbar('Пользователь создан');
    } catch (e: any) {
      const data = e?.response?.data;
      const msg = data
        ? Object.entries(data).map(([k, v]: any) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('; ')
        : 'Не удалось создать пользователя';
      setSnackbar('Ошибка: ' + msg);
    }
  };

  const handleDelete = async (id: number, username: string) => {
    if (!window.confirm(`Удалить пользователя ${username}?`)) return;
    try {
      await api.delete(`/auth/users/${id}/`);
      fetchUsers();
      setSnackbar('Пользователь удалён');
    } catch (e: any) {
      setSnackbar('Ошибка: ' + (e?.response?.data?.detail || 'Не удалось удалить'));
    }
  };

  const roleLabels: Record<string, string> = { superadmin: 'Суперадмин', employee: 'Сотрудник', company: 'Компания' };
  const roleColors: Record<string, string> = { superadmin: '#d32f2f', employee: '#1976d2', company: '#388e3c' };
  const isSuperadmin = user?.role === 'superadmin';

  const getDisplayName = (u: any): string => {
    if (u.role === 'company' && u.company_name) return u.company_name;
    return u.full_name || u.username;
  };

  if (!isSuperadmin) {
    return <Box sx={{ p: 3 }}><Typography color="error">Доступ запрещён. Только для суперадминистратора.</Typography></Box>;
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h5">Пользователи</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
          Добавить пользователя
        </Button>
      </Box>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>ФИО / Компания</TableCell>
            <TableCell>Логин</TableCell>
            <TableCell>Email</TableCell>
            <TableCell>Роль</TableCell>
            <TableCell>Активен</TableCell>
            <TableCell align="right">Действия</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.map((u: any) => (
            <TableRow key={u.id} hover>
              <TableCell>{getDisplayName(u)}</TableCell>
              <TableCell>{u.username}</TableCell>
              <TableCell>{u.email}</TableCell>
              <TableCell><Chip label={roleLabels[u.role] || u.role} size="small" sx={{ bgcolor: roleColors[u.role] || '#999', color: '#fff' }} /></TableCell>
              <TableCell>{u.is_active ? 'Да' : 'Нет'}</TableCell>
              <TableCell align="right">
                {u.id !== user?.id && (
                  <IconButton size="small" color="error" onClick={() => handleDelete(u.id, u.username)}>
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Создать пользователя</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Логин" value={form.username} onChange={(e: any) => setForm({ ...form, username: e.target.value })} margin="dense" required />
          <TextField fullWidth label="Пароль" type="password" value={form.password} onChange={(e: any) => setForm({ ...form, password: e.target.value })} margin="dense" required />
          <TextField fullWidth label="Фамилия" value={form.last_name} onChange={(e: any) => setForm({ ...form, last_name: e.target.value })} margin="dense" />
          <TextField fullWidth label="Имя" value={form.first_name} onChange={(e: any) => setForm({ ...form, first_name: e.target.value })} margin="dense" />
          <TextField fullWidth label="Отчество" value={form.middle_name} onChange={(e: any) => setForm({ ...form, middle_name: e.target.value })} margin="dense" />
          <TextField fullWidth label="Email" value={form.email} onChange={(e: any) => setForm({ ...form, email: e.target.value })} margin="dense" />
          <TextField fullWidth label="Телефон" value={form.phone} onChange={(e: any) => setForm({ ...form, phone: e.target.value })} margin="dense" />
          <TextField select fullWidth label="Роль" value={form.role} onChange={(e: any) => setForm({ ...form, role: e.target.value })} margin="dense">
            <MenuItem value="employee">Сотрудник</MenuItem>
            <MenuItem value="company">Компания</MenuItem>
            <MenuItem value="superadmin">Суперадмин</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Отмена</Button>
          <Button variant="contained" onClick={handleCreate} disabled={!form.username || !form.password}>Создать</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snackbar} autoHideDuration={3000} onClose={() => setSnackbar('')}>
        <Alert severity="info" onClose={() => setSnackbar('')}>{snackbar}</Alert>
      </Snackbar>
    </Box>
  );
};

export default UsersPage;
