import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Button, TextField, Dialog, DialogTitle, DialogContent,
  DialogActions, MenuItem, Card, CardContent, Grid, Snackbar, Alert
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import SaveIcon from '@mui/icons-material/Save';
import LinkIcon from '@mui/icons-material/Link';
import { getTopologyByCompany, addNode, updateNode, deleteNode, addEdge, deleteEdge, getCompany, updateCompanyNotes } from '../services/api';
import { NetworkTopology } from '../types';

declare var cytoscape: any;

const nodeTypeColors: Record<string, string> = {
  server: '#4caf50', switch: '#ff9800', router: '#f44336',
  workstation: '#2196f3', printer: '#9c27b0', firewall: '#e91e63',
  cloud: '#00bcd4', other: '#607d8b'
};

const NetworkMapPage: React.FC = () => {
  const { companyId } = useParams<{ companyId: string }>();
  const navigate = useNavigate();
  const cyRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const edgeSourceRef = useRef<any>(null);
  const edgeModeRef = useRef(false);
  const [topology, setTopology] = useState<NetworkTopology | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [notes, setNotes] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [nodeForm, setNodeForm] = useState({ label: '', node_type: 'server', ip_address: '', notes: '', properties: '' });
  const [edgeMode, setEdgeMode] = useState(false);
  const [snackbar, setSnackbar] = useState('');

  const saveNodePosition = useCallback(async (nodeId: number, x: number, y: number) => {
    if (!topology) return;
    try {
      await updateNode(topology.id, { node_id: nodeId, position_x: Math.round(x), position_y: Math.round(y) });
    } catch {}
  }, [topology]);

  const handleAddEdge = useCallback(async (sourceNode: any, targetNode: any) => {
    if (!topology) return;
    const sourceId = sourceNode.data('dbId');
    const targetId = targetNode.data('dbId');
    if (!sourceId || !targetId) return;
    try {
      const { data } = await addEdge(topology.id, { source: sourceId, target: targetId, label: '', edge_type: '' });
      if (cyRef.current) {
        cyRef.current.add({
          data: { id: `e${data.id}`, dbId: data.id, source: `n${sourceId}`, target: `n${targetId}`, label: '' },
        });
      }
      setSnackbar('Связь создана');
    } catch (e: any) {
      setSnackbar('Ошибка: ' + (e?.response?.data?.detail || e?.message || ''));
    }
  }, [topology]);

  useEffect(() => {
    if (!companyId) return;
    getCompany(parseInt(companyId)).then(({ data }: any) => {
      setCompanyName(data.name);
      setNotes(data.notes || '');
    });
    getTopologyByCompany(parseInt(companyId)).then(({ data }: any) => {
      setTopology(data);
    });
  }, [companyId]);

  useEffect(() => {
    if (!topology || !containerRef.current) return;
    if (cyRef.current) cyRef.current.destroy();

    const cy = cytoscape({
      container: containerRef.current,
      elements: [
        ...(topology.nodes || []).map((n: any) => ({
          data: { id: `n${n.id}`, dbId: n.id, label: n.label, nodeType: n.node_type, ip: n.ip_address, notes: n.notes, properties: n.properties },
          position: { x: n.position_x || 100 + Math.random() * 400, y: n.position_y || 100 + Math.random() * 200 },
          style: { 'background-color': nodeTypeColors[n.node_type] || '#607d8b', 'width': 50, 'height': 50 },
        })),
        ...(topology.edges || []).map((e: any) => ({
          data: { id: `e${e.id}`, dbId: e.id, source: `n${e.source}`, target: `n${e.target}`, label: e.label || '' },
        })),
      ],
      style: [
        { selector: 'node', style: { 'label': 'data(label)', 'text-valign': 'bottom', 'text-halign': 'center', 'font-size': 11, 'color': '#333' } },
        { selector: 'edge', style: { 'width': 3, 'line-color': '#999', 'target-arrow-color': '#999', 'target-arrow-shape': 'triangle', 'curve-style': 'bezier', 'label': 'data(label)', 'font-size': 10 } },
      ],
      layout: { name: 'preset' },
      userZoomingEnabled: true,
      userPanningEnabled: true,
      wheelSensitivity: 0.3,
    });

    // Save position on drag end
    cy.on('dragfree', 'node', (evt: any) => {
      const node = evt.target;
      const dbId = node.data('dbId');
      const pos = node.position();
      if (dbId) saveNodePosition(dbId, pos.x, pos.y);
    });

    // Click on node
    cy.on('tap', 'node', (evt: any) => {
      const node = evt.target;
      if (edgeModeRef.current) {
        if (!edgeSourceRef.current) {
          edgeSourceRef.current = node;
          node.style('border-width', 3);
          node.style('border-color', '#f44336');
          setSnackbar('Выберите второй узел для соединения');
        } else if (edgeSourceRef.current.id() !== node.id()) {
          const src = edgeSourceRef.current;
          src.style('border-width', 0);
          handleAddEdge(src, node);
          edgeSourceRef.current = null;
          edgeModeRef.current = false;
          setEdgeMode(false);
          setSnackbar('');
        }
        return;
      }
      setSelectedNode(node);
      const data = node.data();
      const props = typeof data.properties === 'string' ? data.properties : JSON.stringify(data.properties || {}, null, 2);
      setNodeForm({ label: data.label, node_type: data.nodeType || 'server', ip_address: data.ip || '', notes: data.notes || '', properties: props });
      setDialogOpen(true);
    });

    // Click on background
    cy.on('tap', (evt: any) => {
      if (evt.target === cy) {
        setSelectedNode(null);
        setDialogOpen(false);
        if (edgeModeRef.current) {
          if (edgeSourceRef.current) {
            edgeSourceRef.current.style('border-width', 0);
            edgeSourceRef.current = null;
          }
          edgeModeRef.current = false;
          setEdgeMode(false);
        }
      }
    });

    cyRef.current = cy;
  }, [topology, saveNodePosition, handleAddEdge]);

  const handleSaveNode = async () => {
    if (!topology || !selectedNode) return;
    const nodeId = selectedNode.data('dbId');
    let props = {};
    try { props = JSON.parse(nodeForm.properties); } catch {}
    await updateNode(topology.id, { node_id: nodeId, label: nodeForm.label, node_type: nodeForm.node_type, ip_address: nodeForm.ip_address, notes: nodeForm.notes, properties: props });
    selectedNode.data('label', nodeForm.label);
    selectedNode.style('background-color', nodeTypeColors[nodeForm.node_type]);
    setDialogOpen(false);
  };

  const handleDeleteNode = async () => {
    if (!topology || !selectedNode) return;
    const nodeId = selectedNode.data('dbId');
    await deleteNode(topology.id, nodeId);
    selectedNode.remove();
    setDialogOpen(false);
  };

  const handleAddNode = async () => {
    if (!topology) return;
    const { data } = await addNode(topology.id, { label: 'Новое устройство', node_type: 'server', position_x: 250, position_y: 150, ip_address: '', notes: '', properties: {} });
    if (cyRef.current) {
      cyRef.current.add({
        data: { id: `n${data.id}`, dbId: data.id, label: data.label, nodeType: data.node_type, ip: data.ip_address },
        position: { x: 250, y: 150 },
        style: { 'background-color': nodeTypeColors[data.node_type], 'width': 50, 'height': 50 },
      });
    }
  };

  const handleSaveNotes = async () => {
    if (!companyId) return;
    await updateCompanyNotes(parseInt(companyId), notes);
    setSnackbar('Заметки сохранены');
  };

  const handleDeleteEdges = async () => {
    if (!topology || !selectedNode) return;
    const nodeId = selectedNode.id();
    const edges = cyRef.current?.edges().filter((e: any) => {
      return e.data('source') === nodeId || e.data('target') === nodeId;
    });
    if (edges) {
      for (const edge of edges) {
        const dbId = edge.data('dbId');
        if (dbId) await deleteEdge(topology.id, dbId);
        edge.remove();
      }
    }
  };

  const toggleEdgeMode = () => {
    if (edgeMode) {
      edgeModeRef.current = false;
      if (edgeSourceRef.current) {
        edgeSourceRef.current.style('border-width', 0);
        edgeSourceRef.current = null;
      }
      setEdgeMode(false);
      setSnackbar('');
    } else {
      edgeModeRef.current = true;
      edgeSourceRef.current = null;
      setEdgeMode(true);
      setSnackbar('Режим соединения: кликните первый узел, затем второй');
    }
  };

  if (!topology) return <Box sx={{ p: 3 }}><Typography>Загрузка...</Typography></Box>;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 180px)', minHeight: 500 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1, flexShrink: 0 }}>
        <Box>
          <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/dashboard')} size="small">Назад</Button>
          <Typography variant="h5">{companyName} — Карта сети</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="contained" size="large" startIcon={<AddIcon />} onClick={handleAddNode}>Добавить узел</Button>
          <Button
            variant={edgeMode ? 'contained' : 'contained'}
            color={edgeMode ? 'error' : 'primary'}
            size="large"
            startIcon={<LinkIcon />}
            onClick={toggleEdgeMode}
          >
            {edgeMode ? 'Отменить соединение' : 'Соединить узлы'}
          </Button>
        </Box>
      </Box>

      <Grid container spacing={2} sx={{ flexGrow: 1 }}>
        <Grid item xs={12} md={8} sx={{ display: 'flex' }}>
          <Card sx={{ flexGrow: 1, position: 'relative', border: edgeMode ? '2px solid #f44336' : 'none' }}>
            <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
          </Card>
        </Grid>
        <Grid item xs={12} md={4} sx={{ display: 'flex', flexDirection: 'column' }}>
          <Card sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
              <Typography variant="subtitle1" gutterBottom>Заметки по компании</Typography>
              <TextField fullWidth multiline rows={6} value={notes} onChange={(e: any) => setNotes(e.target.value)} placeholder="Общие заметки..." sx={{ flexGrow: 1 }} />
              <Button variant="contained" startIcon={<SaveIcon />} onClick={handleSaveNotes} sx={{ mt: 1 }} size="small">Сохранить</Button>
            </CardContent>
          </Card>
          <Card sx={{ mt: 2, flexShrink: 0 }}>
            <CardContent>
              <Typography variant="subtitle2">Управление</Typography>
              <Typography variant="caption" color="text.secondary">
                Перетаскивайте узлы. «Соединить узлы» — кликните первый, затем второй узел. Клик на узел — редактирование.
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Свойства узла</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="Название" value={nodeForm.label} onChange={(e: any) => setNodeForm({ ...nodeForm, label: e.target.value })} margin="dense" />
          <TextField select fullWidth label="Тип" value={nodeForm.node_type} onChange={(e: any) => setNodeForm({ ...nodeForm, node_type: e.target.value })} margin="dense">
            <MenuItem value="server">Сервер</MenuItem>
            <MenuItem value="switch">Коммутатор</MenuItem>
            <MenuItem value="router">Маршрутизатор</MenuItem>
            <MenuItem value="workstation">Рабочая станция</MenuItem>
            <MenuItem value="printer">Принтер</MenuItem>
            <MenuItem value="firewall">Межсетевой экран</MenuItem>
            <MenuItem value="cloud">Облако</MenuItem>
            <MenuItem value="other">Другое</MenuItem>
          </TextField>
          <TextField fullWidth label="IP-адрес" value={nodeForm.ip_address} onChange={(e: any) => setNodeForm({ ...nodeForm, ip_address: e.target.value })} margin="dense" />
          <TextField fullWidth multiline rows={2} label="Заметки" value={nodeForm.notes} onChange={(e: any) => setNodeForm({ ...nodeForm, notes: e.target.value })} margin="dense" />
          <TextField fullWidth multiline rows={3} label="Характеристики (JSON)" value={nodeForm.properties} onChange={(e: any) => setNodeForm({ ...nodeForm, properties: e.target.value })} margin="dense" />
        </DialogContent>
        <DialogActions>
          <Button color="error" onClick={handleDeleteNode} startIcon={<DeleteIcon />}>Удалить</Button>
          <Button color="warning" onClick={handleDeleteEdges}>Удалить связи</Button>
          <Button onClick={() => setDialogOpen(false)}>Отмена</Button>
          <Button variant="contained" onClick={handleSaveNode}>Сохранить</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!snackbar} autoHideDuration={3000} onClose={() => setSnackbar('')} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity="info" onClose={() => setSnackbar('')}>{snackbar}</Alert>
      </Snackbar>
    </Box>
  );
};

export default NetworkMapPage;
