import os
from django.core.management.base import BaseCommand
from apps.accounts.models import User
from apps.companies.models import Company, CompanyFolder
from apps.chat.models import ChatRoom
from apps.network_map.models import NetworkTopology


class Command(BaseCommand):
    help = 'Инициализация начальных данных: суперадмин, тестовые компании'

    def handle(self, *args, **options):
        self.create_superadmin()
        self.create_demo_employee()
        self.create_demo_companies()
        self.stdout.write(self.style.SUCCESS('Начальные данные успешно созданы'))

    def create_superadmin(self):
        email = os.environ.get('DJANGO_SUPERUSER_EMAIL', 'admin@helpdesk.local')
        password = os.environ.get('DJANGO_SUPERUSER_PASSWORD', 'Admin123!')

        if not User.objects.filter(username='admin').exists():
            User.objects.create_superuser(
                username='admin',
                email=email,
                password=password,
                first_name='Администратор',
                last_name='Системы',
                role=User.Role.SUPERADMIN,
            )
            self.stdout.write(f'Суперадмин создан: admin / {password}')
        else:
            self.stdout.write('Суперадмин уже существует')

    def create_demo_employee(self):
        if not User.objects.filter(username='ivanov').exists():
            emp = User.objects.create_user(
                username='ivanov',
                password='Emp123!',
                email='ivanov@helpdesk.local',
                first_name='Иван',
                last_name='Иванов',
                middle_name='Петрович',
                role=User.Role.EMPLOYEE,
            )
            CompanyFolder.objects.get_or_create(employee=emp)
            self.stdout.write('Сотрудник создан: ivanov / Emp123!')

    def create_demo_companies(self):
        admin = User.objects.filter(username='admin').first()
        ivanov = User.objects.filter(username='ivanov').first()

        demo_companies = [
            {
                'name': 'ООО "Альфа-Трейд"',
                'username': 'alfa',
                'password': 'Comp123!',
                'email': 'alfa@demo.local',
                'desc': 'Торговая компания, 50 сотрудников, офис в центре города. Обслуживаются с 2024 года.',
                'responsible': admin,
            },
            {
                'name': 'ЗАО "Бета-Софт"',
                'username': 'beta',
                'password': 'Comp123!',
                'email': 'beta@demo.local',
                'desc': 'IT-компания, разработка ПО. 120 сотрудников, 2 офиса. Активный контракт.',
                'responsible': ivanov or admin,
            },
        ]

        for data in demo_companies:
            if not User.objects.filter(username=data['username']).exists():
                company_user = User.objects.create_user(
                    username=data['username'],
                    password=data['password'],
                    email=data['email'],
                    role=User.Role.COMPANY,
                )
                responsible = data['responsible']
                if not responsible:
                    continue
                company = Company.objects.create(
                    name=data['name'],
                    responsible_employee=responsible,
                    company_user=company_user,
                    description=data['desc'],
                    notes='',
                )
                CompanyFolder.objects.get_or_create(employee=responsible)
                ChatRoom.objects.get_or_create(company=company)
                NetworkTopology.objects.get_or_create(company=company, defaults={
                    'data': {'nodes': [], 'edges': []}
                })
                self.stdout.write(f'Компания создана: {data["name"]} ({data["username"]} / {data["password"]})')
