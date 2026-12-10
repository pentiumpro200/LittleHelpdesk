import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconButton, Badge, Menu, MenuItem, Typography, Box } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import { useAuth } from '../../store/AuthContext';

const HeaderMenu: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <IconButton color="inherit" onClick={() => navigate('/notifications')}>
        <Badge color="error" variant="dot">
          <NotificationsIcon />
        </Badge>
      </IconButton>
      <IconButton color="inherit" onClick={(e) => setAnchorEl(e.currentTarget)}>
        <AccountCircleIcon />
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
      >
        <MenuItem disabled>
          <Typography variant="body2">{user?.full_name}</Typography>
        </MenuItem>
        <MenuItem onClick={() => { setAnchorEl(null); logout(); navigate('/login'); }}>
          Выйти
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default HeaderMenu;