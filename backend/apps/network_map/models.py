import json
from django.db import models
from apps.companies.models import Company


class NetworkTopology(models.Model):
    """Хранит JSON-представление полной топологии сети для компании"""
    company = models.OneToOneField(
        Company,
        on_delete=models.CASCADE,
        related_name='network_topology',
        verbose_name='Компания'
    )
    _data = models.TextField(default='{}', verbose_name='Данные топологии (JSON)')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Обновлено')

    @property
    def data(self):
        try:
            return json.loads(self._data)
        except (json.JSONDecodeError, TypeError):
            return {}

    @data.setter
    def data(self, value):
        self._data = json.dumps(value, ensure_ascii=False) if value else '{}'

    class Meta:
        verbose_name = 'Топология сети'
        verbose_name_plural = 'Топологии сетей'

    def __str__(self):
        return f'Топология: {self.company.name}'


class NetworkNode(models.Model):
    """Отдельное устройство в сети (узел)"""
    class NodeType(models.TextChoices):
        SERVER = 'server', 'Сервер'
        SWITCH = 'switch', 'Коммутатор'
        ROUTER = 'router', 'Маршрутизатор'
        WORKSTATION = 'workstation', 'Рабочая станция'
        PRINTER = 'printer', 'Принтер'
        FIREWALL = 'firewall', 'Межсетевой экран'
        CLOUD = 'cloud', 'Облако'
        OTHER = 'other', 'Другое'

    topology = models.ForeignKey(
        NetworkTopology,
        on_delete=models.CASCADE,
        related_name='nodes',
        verbose_name='Топология'
    )
    label = models.CharField(max_length=200, verbose_name='Название')
    node_type = models.CharField(
        max_length=20,
        choices=NodeType.choices,
        default=NodeType.SERVER,
        verbose_name='Тип'
    )
    ip_address = models.CharField(max_length=45, blank=True, verbose_name='IP-адрес')
    position_x = models.FloatField(default=0, verbose_name='X')
    position_y = models.FloatField(default=0, verbose_name='Y')
    notes = models.TextField(blank=True, verbose_name='Заметки')
    _properties = models.TextField(default='{}', verbose_name='Характеристики (JSON)')

    @property
    def properties(self):
        try:
            return json.loads(self._properties)
        except (json.JSONDecodeError, TypeError):
            return {}

    @properties.setter
    def properties(self, value):
        self._properties = json.dumps(value, ensure_ascii=False) if value else '{}'
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Создан')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Обновлён')

    class Meta:
        verbose_name = 'Узел сети'
        verbose_name_plural = 'Узлы сети'
        ordering = ['label']

    def __str__(self):
        return f'{self.label} ({self.get_node_type_display()})'


class NetworkEdge(models.Model):
    """Связь между двумя узлами сети"""
    topology = models.ForeignKey(
        NetworkTopology,
        on_delete=models.CASCADE,
        related_name='edges',
        verbose_name='Топология'
    )
    source = models.ForeignKey(
        NetworkNode,
        on_delete=models.CASCADE,
        related_name='outgoing_edges',
        verbose_name='Исходящий узел'
    )
    target = models.ForeignKey(
        NetworkNode,
        on_delete=models.CASCADE,
        related_name='incoming_edges',
        verbose_name='Входящий узел'
    )
    label = models.CharField(max_length=200, blank=True, verbose_name='Подпись связи')
    edge_type = models.CharField(max_length=50, blank=True, verbose_name='Тип связи')

    class Meta:
        verbose_name = 'Связь'
        verbose_name_plural = 'Связи'

    def __str__(self):
        return f'{self.source.label} → {self.target.label}'
