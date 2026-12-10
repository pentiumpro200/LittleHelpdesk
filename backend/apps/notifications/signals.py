from django.db.models.signals import post_save
from django.dispatch import receiver
from apps.tickets.models import Ticket, TicketHistory
from apps.companies.models import Company
from apps.accounts.models import User
from .models import Notification


def notify_ticket_created(ticket):
    """Notify responsible employee + superadmins about new ticket"""
    if ticket.assigned_to:
        Notification.objects.create(
            user=ticket.assigned_to,
            type=Notification.Type.TICKET_CREATED,
            title=f'Новая заявка: {ticket.title}',
            body=f'Компания: {ticket.company.name}. Приоритет: {ticket.get_priority_display()}',
            link=f'/tickets/{ticket.id}',
            affected_company_name=ticket.company.name,
            affected_employee_name=ticket.author.full_name,
        )
    # Notify superadmins
    for admin in User.objects.filter(role=User.Role.SUPERADMIN):
        Notification.objects.create(
            user=admin,
            type=Notification.Type.TICKET_CREATED,
            title=f'Новая заявка: {ticket.title}',
            body=f'Компания: {ticket.company.name}. Сотрудник: {ticket.assigned_to.full_name if ticket.assigned_to else "—"}',
            link=f'/tickets/{ticket.id}',
            affected_company_name=ticket.company.name,
            affected_employee_name=ticket.assigned_to.full_name if ticket.assigned_to else '',
        )


def notify_status_changed(ticket, changed_by, old_status, new_status):
    """Notify ticket author + superadmins about status change"""
    title = f'Статус заявки {ticket.number}: {new_status}'
    body = f'Компания: {ticket.company.name}. Изменено: {changed_by.full_name}'
    # Notify ticket author
    if ticket.author_id:
        Notification.objects.create(
            user=ticket.author,
            type=Notification.Type.STATUS_CHANGED,
            title=title,
            body=body,
            link=f'/tickets/{ticket.id}',
            affected_company_name=ticket.company.name,
            affected_employee_name=changed_by.full_name,
        )
    # Notify superadmins
    for admin in User.objects.filter(role=User.Role.SUPERADMIN):
        if admin.id != changed_by.id:
            Notification.objects.create(
                user=admin,
                type=Notification.Type.STATUS_CHANGED,
                title=title,
                body=body,
                link=f'/tickets/{ticket.id}',
                affected_company_name=ticket.company.name,
                affected_employee_name=changed_by.full_name,
            )


def notify_company_reassigned(company, old_employee, new_employee, changed_by):
    """Notify old and new employees + superadmins about company reassignment"""
    title = f'Компания переназначена: {company.name}'
    body = f'{old_employee.full_name if old_employee else "—"} → {new_employee.full_name if new_employee else "—"}. Изменил: {changed_by.full_name}'
    # Notify old employee
    if old_employee and old_employee.id != changed_by.id:
        Notification.objects.create(
            user=old_employee,
            type=Notification.Type.COMPANY_REASSIGNED,
            title=title,
            body=body,
            link=f'/network/{company.id}',
            affected_company_name=company.name,
            affected_employee_name=new_employee.full_name if new_employee else '',
        )
    # Notify new employee
    if new_employee and new_employee.id != changed_by.id:
        Notification.objects.create(
            user=new_employee,
            type=Notification.Type.COMPANY_REASSIGNED,
            title=title,
            body=body,
            link=f'/network/{company.id}',
            affected_company_name=company.name,
            affected_employee_name=changed_by.full_name,
        )
    # Notify superadmins
    for admin in User.objects.filter(role=User.Role.SUPERADMIN):
        if admin.id != changed_by.id:
            Notification.objects.create(
                user=admin,
                type=Notification.Type.COMPANY_REASSIGNED,
                title=title,
                body=body,
                link=f'/network/{company.id}',
                affected_company_name=company.name,
                affected_employee_name=changed_by.full_name,
            )
