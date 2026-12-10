import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  List, ListItemButton, ListItemIcon, ListItemText, Collapse,
  Typography, Box, Divider, Badge
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ConfirmationNumberIcon from '@mui/icons-material/ConfirmationNumber';
import ChatIcon from '@mui/icons-material/Chat';
import BusinessIcon from '@mui/icons-material/Business';
import PeopleIcon from '@mui/icons-material/People';
import NotificationsIcon from '@mui/icons-material/Notifications';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import FolderIcon from '@mui/icons-material/Folder';
import LanIcon from '@mui/icons-material/Lan';
import MenuBookIcon from '@mui/icons-material/MenuBook';
import { useAuth } from '../../store/AuthContext';
import { getSidebar, unreadCount } from '../../services/api';
import { CompanyFolder } from '../../types';

interface SidebarProps {
  onClose?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [folders, setFolders] = useState<CompanyFolder[]>([]);
  const [openFolders, setOpenFolders] = useState<Record<number, boolean>>({});
  const [notifCount, setNotifCount] = useState(0);

  useEffect(() => {
    if (user?.is_employee) {
      getSidebar().then(({ data }) => setFolders(data)).catch(() => {});
      unreadCount().then(({ data }) => setNotifCount(data.count)).catch(() => {});
    }
  }, [user]);

  const isEmployee = user?.is_employee;
  const isAdmin = user?.role === 'superadmin';

  const menuItems = [
    { label: 'Панель управления', icon: <DashboardIcon />, path: '/dashboard', always: true },
    { label: 'Заявки', icon: <ConfirmationNumberIcon />, path: '/tickets', always: true },
    { label: 'Чат', icon: <ChatIcon />, path: '/chat', always: true },
    { label: 'Компании', icon: <BusinessIcon />, path: '/companies', employee: true },
    { label: 'База знаний', icon: <MenuBookIcon />, path: '/knowledge', employee: true },
    { label: 'Пользователи', icon: <PeopleIcon />, path: '/users', superadmin: true },
    { label: 'Уведомления', icon: <NotificationsIcon />, path: '/notifications', always: true, badge: notifCount },
  ];

  const isSuperadmin = user?.role === 'superadmin';

  const handleNav = (path: string) => {
    navigate(path);
    onClose?.();
  };

  const toggleFolder = (id: number) => {
    setOpenFolders((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <Box sx={{ pt: 8 }}>
      <Box sx={{ p: 2, textAlign: 'center' }}>
        <Typography variant="subtitle2" color="text.secondary">
          {user?.full_name || user?.username}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {user?.role === 'superadmin' ? 'Суперадмин' : user?.role === 'employee' ? 'Сотрудник' : 'Клиент'}
        </Typography>
      </Box>
      <Divider />

      <List dense>
        {menuItems.map((item: any) => {
          if (item.superadmin && !isSuperadmin) return null;
          if (item.employee && !isEmployee) return null;
          if (!item.always && !item.employee && !item.superadmin) return null;
          return (
            <ListItemButton
              key={item.path}
              selected={location.pathname === item.path}
              onClick={() => handleNav(item.path)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
              {item.badge ? <Badge badgeContent={item.badge} color="error" /> : null}
            </ListItemButton>
          );
        })}
      </List>

      {isEmployee && folders.length > 0 && (
        <>
          <Divider />
          <Box sx={{ px: 2, py: 1 }}>
            <Typography variant="overline" color="text.secondary">
              Компании
            </Typography>
          </Box>
          <List dense>
            {folders.map((folder) => (
              <Box key={folder.id}>
                <ListItemButton onClick={() => toggleFolder(folder.id)}>
                  <ListItemIcon><FolderIcon color="warning" /></ListItemIcon>
                  <ListItemText
                    primary={folder.employee_name}
                    primaryTypographyProps={{ variant: 'body2', fontWeight: 500 }}
                  />
                  {openFolders[folder.id] ? <ExpandLess /> : <ExpandMore />}
                </ListItemButton>
                <Collapse in={openFolders[folder.id]} timeout="auto">
                  <List dense disablePadding>
                    {folder.companies.map((company) => (
                      <ListItemButton
                        key={company.id}
                        sx={{ pl: 4 }}
                        selected={location.pathname === `/companies/${company.id}` || location.pathname === `/network/${company.id}`}
                        onClick={() => handleNav(`/network/${company.id}`)}
                      >
                        <ListItemIcon><LanIcon fontSize="small" /></ListItemIcon>
                        <ListItemText
                          primary={company.name}
                          primaryTypographyProps={{ variant: 'body2' }}
                        />
                        <ListItemIcon sx={{ minWidth: 32 }}>
                          {company.chat_room_id && (
                            <ChatIcon
                              fontSize="small"
                              color="primary"
                              onClick={(e) => { e.stopPropagation(); handleNav(`/chat/${company.chat_room_id}`); }}
                            />
                          )}
                        </ListItemIcon>
                      </ListItemButton>
                    ))}
                  </List>
                </Collapse>
              </Box>
            ))}
          </List>
        </>
      )}
    </Box>
  );
};

export default Sidebar;
