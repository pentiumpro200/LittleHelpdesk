import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Button, TextField, MenuItem, Card, CardContent,
  CardActions, Dialog, DialogTitle, DialogContent, DialogActions,
  IconButton, Snackbar, Alert, Chip, InputAdornment, Tooltip, Grid
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useAuth } from '../store/AuthContext';
import {
  getArticles, createArticle, updateArticle, deleteArticle, getArticle
} from '../services/api';
import { KnowledgeArticle } from '../types';

const KnowledgeBasePage: React.FC = () => {
  const { user } = useAuth();
  const [articles, setArticles] = useState<KnowledgeArticle[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ title: '', content: '', category: '', is_published: true });
  const [detail, setDetail] = useState<KnowledgeArticle | null>(null);
  const [snackbar, setSnackbar] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const isEmployee = user?.is_employee;

  const fetchArticles = () => {
    const params: any = { page };
    if (search) params.search = search;
    if (categoryFilter) params.category = categoryFilter;
    getArticles(params).then(({ data }: any) => {
      setArticles(data.results || data);
      setTotal(data.count || 0);
    }).catch(() => {});
  };

  useEffect(() => { fetchArticles(); }, [page, search, categoryFilter]);

  const categories = Array.from(new Set(articles.map(a => a.category).filter(Boolean)));

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm({ title: '', content: '', category: '', is_published: true });
    setDialogOpen(true);
  };

  const handleOpenEdit = (article: KnowledgeArticle) => {
    setEditingId(article.id);
    setForm({
      title: article.title,
      content: article.content,
      category: article.category || '',
      is_published: article.is_published
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingId) {
        await updateArticle(editingId, form);
        setSnackbar('Статья обновлена');
      } else {
        await createArticle(form);
        setSnackbar('Статья создана');
      }
      setDialogOpen(false);
      fetchArticles();
    } catch (e: any) {
      const data = e?.response?.data;
      const msg = data
        ? Object.entries(data).map(([k, v]: any) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('; ')
        : 'Ошибка сохранения';
      setSnackbar('Ошибка: ' + msg);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Удалить статью?')) return;
    try {
      await deleteArticle(id);
      fetchArticles();
      setSnackbar('Статья удалена');
    } catch (e: any) {
      setSnackbar('Ошибка: ' + (e?.response?.data?.detail || 'Не удалось удалить'));
    }
  };

  const handleOpenDetail = async (id: number) => {
    try {
      const { data } = await getArticle(id);
      setDetail(data);
      setDetailOpen(true);
    } catch {
      setSnackbar('Ошибка загрузки статьи');
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleString('ru-RU');

  const totalPages = Math.ceil(total / 25);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 1 }}>
        <Typography variant="h5">База знаний</Typography>
        {isEmployee && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={handleOpenCreate}>
            Добавить статью
          </Button>
        )}
      </Box>

      <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
        <TextField
          size="small"
          placeholder="Поиск по статьям..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          InputProps={{
            startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
          }}
          sx={{ minWidth: 280 }}
        />
        <TextField
          select
          size="small"
          label="Категория"
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          sx={{ minWidth: 200 }}
        >
          <MenuItem value="">Все категории</MenuItem>
          {categories.map(c => (
            <MenuItem key={c} value={c}>{c}</MenuItem>
          ))}
        </TextField>
      </Box>

      <Grid container spacing={2}>
        {articles.map((article) => (
          <Grid item xs={12} sm={6} md={4} key={article.id}>
            <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                  <Typography variant="h6" sx={{ fontSize: '1rem', flex: 1, mr: 1 }}>
                    {article.title}
                  </Typography>
                  {!article.is_published && (
                    <Chip label="Черновик" size="small" color="default" variant="outlined" />
                  )}
                </Box>
                {article.category && (
                  <Chip label={article.category} size="small" color="primary" variant="outlined" sx={{ mb: 1 }} />
                )}
                <Typography variant="body2" color="text.secondary" sx={{
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  mb: 1,
                  whiteSpace: 'pre-wrap',
                }}>
                  {article.content}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  {article.author_name} • {formatDate(article.updated_at)}
                </Typography>
              </CardContent>
              <CardActions>
                <Tooltip title="Просмотр">
                  <IconButton size="small" onClick={() => handleOpenDetail(article.id)}>
                    <VisibilityIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                {isEmployee && (
                  <>
                    <Tooltip title="Редактировать">
                      <IconButton size="small" onClick={() => handleOpenEdit(article)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Удалить">
                      <IconButton size="small" onClick={() => handleDelete(article.id)}>
                        <DeleteIcon fontSize="small" color="error" />
                      </IconButton>
                    </Tooltip>
                  </>
                )}
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3, gap: 1 }}>
          <Button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Назад</Button>
          <Typography sx={{ alignSelf: 'center' }}>{page} / {totalPages}</Typography>
          <Button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Вперёд</Button>
        </Box>
      )}

      {articles.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <Typography color="text.secondary">Статьи не найдены</Typography>
        </Box>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>{editingId ? 'Редактировать статью' : 'Новая статья'}</DialogTitle>
        <DialogContent>
          <TextField
            label="Заголовок"
            fullWidth
            margin="normal"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <TextField
            label="Содержание"
            fullWidth
            multiline
            rows={8}
            margin="normal"
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
          />
          <TextField
            label="Категория"
            fullWidth
            margin="normal"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            helperText="Например: Сеть, Безопасность, ПО, Инструкции"
          />
          <TextField
            select
            label="Статус"
            fullWidth
            margin="normal"
            value={form.is_published}
            onChange={(e) => setForm({ ...form, is_published: e.target.value === 'true' })}
          >
            <MenuItem value="true">Опубликовано</MenuItem>
            <MenuItem value="false">Черновик</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Отмена</Button>
          <Button variant="contained" onClick={handleSave} disabled={!form.title || !form.content}>
            Сохранить
          </Button>
        </DialogActions>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onClose={() => setDetailOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {detail?.title}
          {detail && !detail.is_published && (
            <Chip label="Черновик" size="small" sx={{ ml: 1 }} variant="outlined" />
          )}
        </DialogTitle>
        <DialogContent>
          {detail?.category && (
            <Chip label={detail.category} size="small" color="primary" variant="outlined" sx={{ mb: 2 }} />
          )}
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', mt: 1 }}>
            {detail?.content}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
            Автор: {detail?.author_name} • Обновлено: {detail && formatDate(detail.updated_at)}
          </Typography>
        </DialogContent>
        <DialogActions>
          {isEmployee && detail && (
            <Button
              onClick={() => { setDetailOpen(false); handleOpenEdit(detail); }}
              startIcon={<EditIcon />}
            >
              Редактировать
            </Button>
          )}
          <Button onClick={() => setDetailOpen(false)}>Закрыть</Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={!!snackbar}
        autoHideDuration={4000}
        onClose={() => setSnackbar('')}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.startsWith('Ошибка') ? 'error' : 'success'} onClose={() => setSnackbar('')}>
          {snackbar}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default KnowledgeBasePage;