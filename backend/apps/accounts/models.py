from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        SUPERADMIN = 'superadmin', 'Суперадминистратор'
        EMPLOYEE = 'employee', 'Сотрудник'
        COMPANY = 'company', 'Компания'

    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.EMPLOYEE,
        verbose_name='Роль'
    )
    middle_name = models.CharField(max_length=100, blank=True, verbose_name='Отчество')
    phone = models.CharField(max_length=20, blank=True, verbose_name='Телефон')
    is_active = models.BooleanField(default=True, verbose_name='Активен')

    class Meta:
        verbose_name = 'Пользователь'
        verbose_name_plural = 'Пользователи'
        ordering = ['last_name', 'first_name']

    @property
    def full_name(self):
        parts = [self.last_name, self.first_name, self.middle_name]
        return ' '.join(filter(None, parts))

    @property
    def is_employee(self):
        return self.role in (self.Role.EMPLOYEE, self.Role.SUPERADMIN)

    @property
    def is_company(self):
        return self.role == self.Role.COMPANY

    def __str__(self):
        return self.full_name or self.username
