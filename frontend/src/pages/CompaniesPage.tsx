import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Card, CardContent, Grid, TextField, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton,
  MenuItem, Snackbar, Alert
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import BusinessIcon from '@mui/icons-material/Business';
import { useAuth } from '../store/AuthContext';
import { getCompanies, createCompany, getEmployees, getSidebar, updateCompany } from '../services/api';
import api from '../services/api';
import { Company } from '../types';

const CompaniesPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [companies, setCompanies] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [folders, setFolders] = useState<any[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', company_username: '', company_password: '', company_email: '', company_phone: '' });
  const [reassignOpen, setReassignOpen] = useState(false);
  const [reassignCompany, setReassignCompany] = useState<any>(null);
  const [reassignEmployee, setReassignEmployee] = useState('');
  const [snackbar, setSnackbar] = useState('');

  const fetchData = () => {
    getCompanies().then(({ data }: any) => setCompanies(data.results || data));
    getEmployees().then(({ data }: any) => setEmployees(data));
    getSidebar().then(({ data }: any) => setFolders(data));
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreate = async () => {
    try {
      await createCompany(form);
      setDialogOpen(false);
      setForm({ name: '', description: '', company_username: '', company_password: '', company_email: '', company_phone: '' });
      fetchData();
      setSnackbar('Компания создана');
    } catch (e: any) {
      const data = e?.response?.data;
      const msg = data
        ? Object.entries(data).map(([k, v]: any) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('; ')
        : 'Не удалось создать компанию';
      setSnackbar('Ошибка: ' + msg);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Удалить компанию "${name}"? Все заявки и данные будут удалены.`)) return;
    try {
      await api.delete(`/companies/${id}/`);
      fetchData();
      setSnackbar('Компания удалена');
    } catch (e: any) {
      setSnackbar('Ошибка: ' + (e?.response?.data?.detail || 'Не удалось удалить'));
    }
  };

  const handleReassign = async () => {
    if (!reassignCompany || !reassignEmployee) return;
    try {
      await updateCompany(reassignCompany.id, { responsible_employee: parseInt(reassignEmployee) });
      setReassignOpen(false);
      fetchData();
      setSnackbar('Ответственный изменён');
    } catch (e: any) {
      setSnackbar('Ошибка при переназначении');
    }
  };

  const isSuperadmin = user?.role === 'superadmin';

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h5">Компании</Typography>
        {isSuperadmin && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
            Добавить компанию
          </Button>
        )}
      </Box>

      {folders.map((folder: any) => (
        <Box key={folder.id} sx={{ mb: 3 }}>
          <Typography variant="h6" sx={{ mb: 1, color: 'primary.main' }}>
            📁 {folder.employee_name}
          </Typography>
          <Grid container spacing={2}>
            {folder.companies.map((company: any) => (
              <Grid item xs={12} sm={6} md={4} key={company.id}>
                <Card sx={{ '&:hover': { boxShadow: 4 } }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer' }} onClick={() => navigate(`/network/${company.id}`)}>
                        <BusinessIcon color="primary" />
                        <Typography variant="subtitle1">{company.name}</Typography>
                      </Box>
                      {isSuperadmin && (
                        <Box>
                          <IconButton size="small" onClick={() => { setReassignCompany(company); setReassignEmployee(folder.employee?.toString() || ''); setReassignOpen(true); }}>
                            <SwapHorizIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" color="error" onClick={() => handleDelete(company.id, company.name)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Box>
                      )}
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      Логин: {company.company_username}
                    </Typography>
                    <Chip label={company.is_active ? 'Активна' : 'Неактивна'} size="small" color={company.is_active ? 'success' : 'default'} sx={{ ml: 1 }} />
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      ))}

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Создать компанию</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Название компании" value={form.name} onChange={(e: any) => setForm({ ...form, name: e.target.value })} margin="dense" required />
          <TextField fullWidth label="Описание" value={form.description} onChange={(e: any) => setForm({ ...form, description: e.target.value })} margin="dense" multiline rows={2} />
          <TextField fullWidth label="Логин для компании" value={form.company_username} onChange={(e: any) => setForm({ ...form, company_username: e.target.value })} margin="dense" required />
          <TextField fullWidth label="Пароль" type="password" value={form.company_password} onChange={(e: any) => setForm({ ...form, company_password: e.target.value })} margin="dense" />
          <TextField fullWidth label="Email" value={form.company_email} onChange={(e: any) => setForm({ ...form, company_email: e.target.value })} margin="dense" />
          <TextField fullWidth label="Телефон" value={form.company_phone} onChange={(e: any) => setForm({ ...form, company_phone: e.target.value })} margin="dense" />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Отмена</Button>
          <Button variant="contained" onClick={handleCreate} disabled={!form.name || !form.company_username}>Создать</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={reassignOpen} onClose={() => setReassignOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Переназначить: {reassignCompany?.name}</DialogTitle>
        <DialogContent>
          <TextField select fullWidth label="Ответственный сотрудник" value={reassignEmployee} onChange={(e: any) => setReassignEmployee(e.target.value)} margin="dense">
            {employees.map((emp: any) => (
              <MenuItem key={emp.id} value={emp.id}>{emp.full_name}</MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReassignOpen(false)}>Отмена</Button>
          <Button variant="contained" onClick={handleReassign}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snackbar} autoHideDuration={3000} onClose={() => setSnackbar('')}>
        <Alert severity="info" onClose={() => setSnackbar('')}>{snackbar}</Alert>
      </Snackbar>
    </Box>
  );
};

export default CompaniesPage;
