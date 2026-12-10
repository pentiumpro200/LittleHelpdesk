from django.db import models
from apps.accounts.models import User


class Article(models.Model):
    """Knowledge base article."""
    title = models.CharField(max_length=500, verbose_name='Заголовок')
    content = models.TextField(verbose_name='Содержание')
    category = models.CharField(
        max_length=100,
        blank=True,
        verbose_name='Категория'
    )
    author = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='knowledge_articles',
        verbose_name='Автор'
    )
    is_published = models.BooleanField(default=True, verbose_name='Опубликовано')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Создано')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Обновлено')

    class Meta:
        verbose_name = 'Статья базы знаний'
        verbose_name_plural = 'Статьи базы знаний'
        ordering = ['-updated_at']

    def __str__(self):
        return self.title