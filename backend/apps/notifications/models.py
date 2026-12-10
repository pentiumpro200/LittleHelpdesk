from django.db import models
from apps.accounts.models import User


class Notification(models.Model):
    class Type(models.TextChoices):
        TICKET_CREATED = 'ticket_created', 'Новая заявка'
        TICKET_UPDATED = 'ticket_updated', 'Обновление заявки'
        TICKET_MESSAGE = 'ticket_message', 'Сообщение в заявке'
        CHAT_MESSAGE = 'chat_message', 'Сообщение в чате'
        STATUS_CHANGED = 'status_changed', 'Изменение статуса'
        ASSIGNED = 'assigned', 'Назначение заявки'
        COMPANY_REASSIGNED = 'company_reassigned', 'Компания переназначена'

    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name='notifications',
        verbose_name='Получатель'
    )
    type = models.CharField(max_length=30, choices=Type.choices, verbose_name='Тип')
    title = models.CharField(max_length=300, verbose_name='Заголовок')
    body = models.TextField(blank=True, verbose_name='Текст')
    link = models.CharField(max_length=500, blank=True, verbose_name='Ссылка')
    affected_company_name = models.CharField(max_length=300, blank=True, verbose_name='Компания')
    affected_employee_name = models.CharField(max_length=300, blank=True, verbose_name='Сотрудник')
    is_read = models.BooleanField(default=False, verbose_name='Прочитано')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Создано')

    class Meta:
        verbose_name = 'Уведомление'
        verbose_name_plural = 'Уведомления'
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.title} ({self.get_type_display()})'
