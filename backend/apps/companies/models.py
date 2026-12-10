from django.db import models
from apps.accounts.models import User


class Company(models.Model):
    name = models.CharField(max_length=300, verbose_name='Название компании')
    responsible_employee = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='responsible_companies',
        verbose_name='Ответственный сотрудник'
    )
    company_user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='company_profile',
        null=True,
        blank=True,
        verbose_name='Пользователь компании'
    )
    description = models.TextField(blank=True, verbose_name='Описание')
    notes = models.TextField(blank=True, verbose_name='Общие заметки')
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='Дата создания')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='Дата обновления')
    is_active = models.BooleanField(default=True, verbose_name='Активна')

    class Meta:
        verbose_name = 'Компания'
        verbose_name_plural = 'Компании'
        ordering = ['name']

    def __str__(self):
        return self.name


class CompanyFolder(models.Model):
    """Группировка компаний по ответственному сотруднику (папка с ФИО)"""
    employee = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='company_folder',
        verbose_name='Сотрудник'
    )

    class Meta:
        verbose_name = 'Папка компаний'
        verbose_name_plural = 'Папки компаний'

    def __str__(self):
        return f'Папка: {self.employee.full_name}'
