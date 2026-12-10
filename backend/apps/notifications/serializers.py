from rest_framework import serializers
from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    type_display = serializers.CharField(source='get_type_display', read_only=True)

    class Meta:
        model = Notification
        fields = ['id', 'type', 'type_display', 'title', 'body', 'link',
                  'affected_company_name', 'affected_employee_name',
                  'is_read', 'created_at']
        read_only_fields = ['id', 'type', 'title', 'body', 'link',
                           'affected_company_name', 'affected_employee_name', 'created_at']
