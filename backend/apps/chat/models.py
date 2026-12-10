from django.db import models
from apps.accounts.models import User
from apps.companies.models import Company


class ChatRoom(models.Model):
    """Чат-комната между компанией и её ответственным сотрудником"""
    company = models.OneToOneField(
        Company,
        on_delete=models.CASCADE,
        related_name='chat_room',
        verbose_name='Компания'
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Создана')

    class Meta:
        verbose_name = 'Чат-комната'
        verbose_name_plural = 'Чат-комнаты'

    def __str__(self):
        return f'Чат: {self.company.name}'


class ChatMessage(models.Model):
    room = models.ForeignKey(
        ChatRoom,
        on_delete=models.CASCADE,
        related_name='messages',
        verbose_name='Комната'
    )
    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        verbose_name='Отправитель'
    )
    body = models.TextField(verbose_name='Сообщение')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Отправлено')
    is_read = models.BooleanField(default=False, verbose_name='Прочитано')

    class Meta:
        verbose_name = 'Сообщение чата'
        verbose_name_plural = 'Сообщения чатов'
        ordering = ['created_at']

    def __str__(self):
        return f'[{self.created_at:%H:%M}] {self.sender}: {self.body[:50]}'
