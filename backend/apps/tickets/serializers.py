from rest_framework import serializers
from .models import Ticket, TicketMessage, TicketHistory
from apps.accounts.serializers import UserSerializer
from apps.companies.models import Company


class TicketMessageSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)

    class Meta:
        model = TicketMessage
        fields = ['id', 'ticket', 'author', 'body', 'is_internal', 'created_at']
        read_only_fields = ['author', 'created_at']


class TicketHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(source='changed_by.full_name', read_only=True, default='')

    class Meta:
        model = TicketHistory
        fields = ['id', 'field_name', 'old_value', 'new_value', 'changed_by_name', 'created_at']


class TicketListSerializer(serializers.ModelSerializer):
    author_name = serializers.CharField(source='author.full_name', read_only=True)
    company_name = serializers.CharField(source='company.name', read_only=True)
    assigned_name = serializers.CharField(source='assigned_to.full_name', read_only=True, default='')
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    ticket_type_display = serializers.CharField(source='get_ticket_type_display', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    messages_count = serializers.IntegerField(source='messages.count', read_only=True)

    class Meta:
        model = Ticket
        fields = [
            'id', 'number', 'title', 'ticket_type', 'ticket_type_display',
            'status', 'status_display', 'priority', 'priority_display',
            'author', 'author_name', 'company', 'company_name',
            'assigned_to', 'assigned_name', 'messages_count',
            'created_at', 'updated_at', 'resolved_at'
        ]


class TicketDetailSerializer(serializers.ModelSerializer):
    author = UserSerializer(read_only=True)
    company_name = serializers.CharField(source='company.name', read_only=True)
    assigned_to = UserSerializer(read_only=True)
    messages = TicketMessageSerializer(many=True, read_only=True)
    history = TicketHistorySerializer(many=True, read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    ticket_type_display = serializers.CharField(source='get_ticket_type_display', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)

    class Meta:
        model = Ticket
        fields = [
            'id', 'number', 'title', 'description', 'ticket_type',
            'ticket_type_display', 'status', 'status_display',
            'priority', 'priority_display', 'author', 'company',
            'company_name', 'assigned_to', 'messages', 'history',
            'created_at', 'updated_at', 'resolved_at', 'closed_at'
        ]
        read_only_fields = ['number', 'author']


class TicketCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ticket
        fields = ['id', 'number', 'title', 'description', 'ticket_type', 'priority', 'company']
        read_only_fields = ['id', 'number']
        extra_kwargs = {'company': {'required': False}}


class TicketStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ticket
        fields = ['status']


class TicketAssignSerializer(serializers.ModelSerializer):
    class Meta:
        model = Ticket
        fields = ['assigned_to']
