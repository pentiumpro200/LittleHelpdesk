import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, List, ListItemButton, ListItemIcon, ListItemText,
  Button, Chip, CircularProgress, Divider
} from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import ChatIcon from '@mui/icons-material/Chat';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { getNotifications, markAllRead, markRead } from '../services/api';
import { Notification } from '../types';

const typeIcons: Record<string, React.ReactNode> = {
  ticket_created: <ConfirmationNumberIcon color="primary" />,
  status_changed: <ConfirmationNumberIcon color="warning" />,
  ticket_updated: <ConfirmationNumberIcon color="info" />,
  ticket_message: <ChatIcon color="success" />,
  chat_message: <ChatIcon color="action" />,
  company_reassigned: <SwapHorizIcon color="secondary" />,
};

const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = () => {
    setLoading(true);
    getNotifications().then(({ data }: any) => setNotifications(data.results || data))
      .catch(() => {}).finally(() => setLoading(false));
  };

  useEffect(() => { fetch(); }, []);

  const handleMarkAll = async () => {
    await markAllRead();
    fetch();
  };

  const handleClick = async (n: Notification) => {
    if (!n.is_read) {
      await markRead(n.id);
      fetch();
    }
    if (n.link) navigate(n.link);
  };

  if (loading) return <Box sx={{ textAlign: 'center', py: 5 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h5">Уведомления</Typography>
        <Button onClick={handleMarkAll}>Прочитать все</Button>
      </Box>
      <List>
        {notifications.length === 0 && (
          <Typography color="text.secondary" sx={{ p: 2 }}>Нет уведомлений</Typography>
        )}
        {notifications.map((n: any) => (
          <React.Fragment key={n.id}>
            <ListItemButton
              onClick={() => handleClick(n)}
              sx={{ bgcolor: n.is_read ? 'transparent' : '#e3f2fd', py: 1.5 }}
            >
              <ListItemIcon>
                {n.is_read ? <NotificationsNoneIcon /> : <NotificationsIcon color="primary" />}
              </ListItemIcon>
              <ListItemText
                primary={n.title}
                secondary={
                  <Box component="span">
                    <Typography variant="caption" component="span" color="text.secondary">
                      {n.type_display} • {new Date(n.created_at).toLocaleString('ru')}
                    </Typography>
                    {n.affected_company_name && (
                      <Chip label={n.affected_company_name} size="small" variant="outlined" sx={{ ml: 1 }} />
                    )}
                    {n.affected_employee_name && (
                      <Chip label={n.affected_employee_name} size="small" color="primary" variant="outlined" sx={{ ml: 0.5 }} />
                    )}
                  </Box>
                }
              />
            </ListItemButton>
            <Divider />
          </React.Fragment>
        ))}
      </List>
    </Box>
  );
};

export default NotificationsPage;
