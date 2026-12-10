from django.utils import timezone
from django.db.models import Q
from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import Ticket, TicketMessage, TicketHistory
from apps.notifications.signals import notify_ticket_created, notify_status_changed
from .serializers import (
    TicketListSerializer, TicketDetailSerializer, TicketCreateSerializer,
    TicketMessageSerializer, TicketStatusSerializer, TicketAssignSerializer
)
from apps.accounts.models import User
from apps.companies.models import Company


class IsEmployeePermission(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_employee


class TicketViewSet(viewsets.ModelViewSet):
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['status', 'ticket_type', 'priority', 'company', 'assigned_to']
    search_fields = ['number', 'title', 'description']
    ordering_fields = ['created_at', 'updated_at', 'priority']
    ordering = ['-created_at']

    def get_serializer_class(self):
        if self.action == 'create':
            return TicketCreateSerializer
        if self.action in ('retrieve', 'messages'):
            return TicketDetailSerializer
        if self.action == 'status':
            return TicketStatusSerializer
        if self.action == 'assign':
            return TicketAssignSerializer
        return TicketListSerializer

    def get_permissions(self):
        if self.action in ('create',):
            return [permissions.IsAuthenticated()]
        if self.action in ('status', 'assign', 'add_message'):
            return [IsEmployeePermission()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.SUPERADMIN:
            return Ticket.objects.all()
        if user.is_employee:
            return Ticket.objects.filter(
                Q(company__responsible_employee=user) | Q(assigned_to=user)
            )
        # Company user
        company = Company.objects.filter(company_user=user).first()
        if company:
            return Ticket.objects.filter(company=company)
        return Ticket.objects.none()

    def perform_create(self, serializer):
        user = self.request.user
        company = None
        if user.is_company:
            company = Company.objects.filter(company_user=user).first()
            if not company:
                from rest_framework.exceptions import ValidationError
                raise ValidationError('Company profile not found')
        elif serializer.validated_data.get('company'):
            company = serializer.validated_data['company']
        ticket = serializer.save(
            author=user,
            company=company,
            assigned_to=company.responsible_employee if company else None
        )
        TicketHistory.objects.create(
            ticket=ticket,
            changed_by=user,
            field_name='status',
            old_value='',
            new_value=ticket.status
        )
        notify_ticket_created(ticket)

    @action(detail=True, methods=['patch'])
    def status(self, request, pk=None):
        ticket = self.get_object()
        old_status = ticket.get_status_display()
        new_status = request.data.get('status')
        serializer = TicketStatusSerializer(ticket, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        ticket = serializer.save()
        now = timezone.now()
        if new_status == 'resolved':
            ticket.resolved_at = now
            ticket.save(update_fields=['resolved_at'])
        elif new_status == 'closed':
            ticket.closed_at = now
            ticket.save(update_fields=['closed_at'])
        TicketHistory.objects.create(
            ticket=ticket,
            changed_by=request.user,
            field_name='status',
            old_value=old_status,
            new_value=ticket.get_status_display()
        )
        notify_status_changed(ticket, request.user, old_status, ticket.get_status_display())
        return Response(TicketDetailSerializer(ticket).data)

    @action(detail=True, methods=['patch'])
    def assign(self, request, pk=None):
        ticket = self.get_object()
        serializer = TicketAssignSerializer(ticket, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        ticket = serializer.save()
        TicketHistory.objects.create(
            ticket=ticket,
            changed_by=request.user,
            field_name='assigned_to',
            old_value='',
            new_value=ticket.assigned_to.full_name if ticket.assigned_to else ''
        )
        return Response(TicketDetailSerializer(ticket).data)

    @action(detail=True, methods=['post'])
    def messages(self, request, pk=None):
        """Add a message to the ticket"""
        ticket = self.get_object()
        body = request.data.get('body', '')
        is_internal = request.data.get('is_internal', False)
        if not body.strip():
            return Response({'error': 'Сообщение не может быть пустым'}, status=400)
        msg = TicketMessage.objects.create(
            ticket=ticket,
            author=request.user,
            body=body,
            is_internal=is_internal
        )
        ticket.save()  # update updated_at
        return Response(TicketMessageSerializer(msg).data, status=201)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Статистика заявок для панели"""
        qs = self.get_queryset()
        statuses = dict(Ticket.Status.choices)
        stats = []
        for key, label in statuses.items():
            stats.append({
                'status': key,
                'label': label,
                'count': qs.filter(status=key).count()
            })
        return Response(stats)
