from django.db import models
from apps.accounts.models import User
from apps.companies.models import Company


class Ticket(models.Model):
    class TicketType(models.TextChoices):
        RECURRING = 'recurring', 'Повторяющаяся проблема'
        INCIDENT = 'incident', 'Инцидент'
        SERVICE_REQUEST = 'service_request', 'Запрос на обслуживание'
        QUESTION = 'question', 'Вопрос по работе'

    class Status(models.TextChoices):
        NEW = 'new', 'Новая'
        OPEN = 'open', 'В работе'
        PENDING = 'pending', 'Ожидает ответа'
        RESOLVED = 'resolved', 'Решена'
        CLOSED = 'closed', 'Закрыта'

    class Priority(models.TextChoices):
        LOW = 'low', 'Низкий'
        MEDIUM = 'medium', 'Средний'
        HIGH = 'high', 'Высокий'
        CRITICAL = 'critical', 'Критический'

    number = models.CharField(max_length=20, unique=True, verbose_name='Номер заявки')
    title = models.CharField(max_length=500, verbose_name='Тема')
    description = models.TextField(blank=True, default='', verbose_name='Описание')
    ticket_type = models.CharField(
        max_length=20,
        choices=TicketType.choices,
        default=TicketType.INCIDENT,
        verbose_name='Тип'
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.NEW,
        verbose_name='Статус'
    )
    priority = models.CharField(
        max_length=20,
        choices=Priority.choices,
        default=Priority.MEDIUM,
        verbose_name='Приоритет'
    )
    company = models.ForeignKey(
        Company,
        on_delete=models.CASCADE,
        related_name='tickets',
        verbose_name='Компания'
    )
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_tickets',
        verbose_name='Автор'
    )
    assigned_to = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_tickets',
        verbose_name='Исполнитель'
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Создано')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Обновлено')
    resolved_at = models.DateTimeField(null=True, blank=True, verbose_name='Решено')
    closed_at = models.DateTimeField(null=True, blank=True, verbose_name='Закрыто')

    class Meta:
        verbose_name = 'Заявка'
        verbose_name_plural = 'Заявки'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['company', 'status']),
            models.Index(fields=['assigned_to', 'status']),
            models.Index(fields=['ticket_type']),
        ]

    def __str__(self):
        return f'[{self.number}] {self.title}'

    def save(self, *args, **kwargs):
        if not self.number:
            from django.utils import timezone
            last = Ticket.objects.order_by('-id').first()
            num = (last.pk + 1) if last else 1
            self.number = f'TKT-{timezone.now().strftime("%Y%m%d")}-{num:04d}'
        super().save(*args, **kwargs)


class TicketMessage(models.Model):
    """Сообщения внутри заявки (переписка)"""
    ticket = models.ForeignKey(
        Ticket,
        on_delete=models.CASCADE,
        related_name='messages',
        verbose_name='Заявка'
    )
    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        verbose_name='Автор'
    )
    body = models.TextField(verbose_name='Текст сообщения')
    is_internal = models.BooleanField(
        default=False,
        verbose_name='Внутренняя заметка (только для сотрудников)'
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Отправлено')

    class Meta:
        verbose_name = 'Сообщение заявки'
        verbose_name_plural = 'Сообщения заявок'
        ordering = ['created_at']

    def __str__(self):
        return f'Сообщение от {self.author} в {self.ticket.number}'


class TicketHistory(models.Model):
    """История изменений заявки"""
    ticket = models.ForeignKey(
        Ticket,
        on_delete=models.CASCADE,
        related_name='history',
        verbose_name='Заявка'
    )
    changed_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        verbose_name='Кто изменил'
    )
    field_name = models.CharField(max_length=100, verbose_name='Поле')
    old_value = models.CharField(max_length=500, blank=True, verbose_name='Старое значение')
    new_value = models.CharField(max_length=500, blank=True, verbose_name='Новое значение')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Дата')

    class Meta:
        verbose_name = 'История изменения'
        verbose_name_plural = 'История изменений'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.field_name}: {self.old_value} -> {self.new_value}'
