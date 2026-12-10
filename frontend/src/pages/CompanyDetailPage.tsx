import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, Card, CardContent, Grid, TextField, Chip, CircularProgress
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import MapIcon from '@mui/icons-material/Map';
import ChatIcon from '@mui/icons-material/Chat';
import { getCompany, updateCompany } from '../services/api';
import { Company } from '../types';

const CompanyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [company, setCompany] = useState<Company | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });

  useEffect(() => {
    if (!id) return;
    getCompany(parseInt(id)).then(({ data }: any) => {
      setCompany(data);
      setForm({ name: data.name, description: data.description || '' });
    });
  }, [id]);

  const handleSave = async () => {
    if (!company) return;
    await updateCompany(company.id, form);
    setCompany({ ...company, ...form });
    setEditMode(false);
  };

  if (!company) return <Box sx={{ p: 3, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box>
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/companies')} sx={{ mb: 2 }}>
        Назад к списку
      </Button>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h5">{company.name}</Typography>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<MapIcon />} onClick={() => navigate(`/network/${company.id}`)}>
            Карта сети
          </Button>
          <Button variant="outlined" startIcon={<ChatIcon />} onClick={() => navigate(`/chat/${company.id}`)}>
            Чат
          </Button>
        </Box>
      </Box>

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Информация</Typography>
              {editMode ? (
                <Box>
                  <TextField fullWidth label="Название" value={form.name} onChange={(e: any) => setForm({ ...form, name: e.target.value })} margin="dense" />
                  <TextField fullWidth multiline rows={3} label="Описание" value={form.description} onChange={(e: any) => setForm({ ...form, description: e.target.value })} margin="dense" />
                  <Box sx={{ mt: 1, display: 'flex', gap: 1 }}>
                    <Button variant="contained" onClick={handleSave}>Сохранить</Button>
                    <Button onClick={() => setEditMode(false)}>Отмена</Button>
                  </Box>
                </Box>
              ) : (
                <Box>
                  <Typography variant="body2" color="text.secondary" gutterBottom>
                    {company.description || 'Нет описания'}
                  </Typography>
                  <Typography variant="body2">
                    Ответственный: <strong>{company.responsible_name}</strong>
                  </Typography>
                  <Typography variant="body2">
                    Пользователь: <strong>{company.company_username}</strong>
                  </Typography>
                  <Chip label={company.is_active ? 'Активна' : 'Неактивна'} color={company.is_active ? 'success' : 'default'} size="small" sx={{ mt: 1 }} />
                  <Box sx={{ mt: 1 }}>
                    <Button size="small" onClick={() => setEditMode(true)}>Редактировать</Button>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Заметки</Typography>
              <Typography variant="body2">{company.notes || 'Нет заметок'}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default CompanyDetailPage;
