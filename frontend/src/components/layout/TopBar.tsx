import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  AppBar, Toolbar, Button, Badge, Box, Typography, IconButton
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import ChatIcon from '@mui/icons-material/Chat';
import NotificationsIcon from '@mui/icons-material/Notifications';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../../store/AuthContext';
import { unreadCount } from '../../services/api';

const TopBar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [notifCount, setNotifCount] = useState(0);

  useEffect(() => {
    unreadCount().then(({ data }) => setNotifCount(data.count)).catch(() => {});
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Панель', icon: <DashboardIcon />, path: '/dashboard' },
    { label: 'Заявки', icon: <ConfirmationNumberIcon />, path: '/tickets' },
    { label: 'Чат', icon: <ChatIcon />, path: '/chat' },
    { label: 'Уведомления', icon: <NotificationsIcon />, path: '/notifications', badge: notifCount },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <Box sx={{ width: '100%' }}>
      {/* Main AppBar */}
      <AppBar position="static" sx={{ zIndex: 1 }}>
        <Toolbar>
          <Typography variant="h6" noWrap sx={{ flexGrow: 1 }}>
            MSP Helpdesk
          </Typography>
          <Typography variant="body2" sx={{ mr: 1 }}>
            {user?.full_name || user?.username}
          </Typography>
          <IconButton color="inherit" onClick={handleLogout} size="small">
            <LogoutIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      {/* Navigation TopBar */}
      <AppBar position="static" color="default" sx={{ zIndex: 0, boxShadow: 1 }}>
        <Toolbar variant="dense" sx={{ gap: 0.5, justifyContent: 'center', flexWrap: 'wrap' }}>
          {navItems.map((item) => (
            <Button
              key={item.path}
              color="inherit"
              startIcon={item.icon}
              onClick={() => navigate(item.path)}
              sx={{
                textTransform: 'none',
                fontWeight: isActive(item.path) ? 700 : 400,
                borderBottom: isActive(item.path) ? '3px solid #1976d2' : '3px solid transparent',
                borderRadius: 0,
                px: 2,
              }}
            >
              {item.label}
              {item.badge ? (
                <Badge badgeContent={item.badge} color="error" sx={{ ml: 1 }} />
              ) : null}
            </Button>
          ))}
        </Toolbar>
      </AppBar>
    </Box>
  );
};

export default TopBar;
