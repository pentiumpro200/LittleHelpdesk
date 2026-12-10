from rest_framework import serializers
from .models import Company, CompanyFolder
from apps.accounts.models import User
from apps.accounts.serializers import UserSerializer
from apps.chat.models import ChatRoom


class CompanyListSerializer(serializers.ModelSerializer):
    responsible_name = serializers.CharField(source='responsible_employee.full_name', read_only=True)
    company_username = serializers.CharField(source='company_user.username', read_only=True, default='')
    chat_room_id = serializers.SerializerMethodField()

    class Meta:
        model = Company
        fields = [
            'id', 'name', 'responsible_employee', 'responsible_name',
            'company_user', 'company_username', 'chat_room_id',
            'is_active', 'created_at'
        ]

    def get_chat_room_id(self, obj):
        if hasattr(obj, 'chat_room') and obj.chat_room:
            return obj.chat_room.id
        return None


class CompanyDetailSerializer(serializers.ModelSerializer):
    responsible_employee = UserSerializer(read_only=True)
    company_user = UserSerializer(read_only=True)

    class Meta:
        model = Company
        fields = [
            'id', 'name', 'responsible_employee', 'company_user',
            'description', 'notes', 'is_active', 'created_at', 'updated_at'
        ]


class CompanyCreateSerializer(serializers.ModelSerializer):
    company_username = serializers.CharField(write_only=True)
    company_password = serializers.CharField(write_only=True, min_length=6, required=False)
    company_email = serializers.EmailField(write_only=True, required=False, allow_blank=True)
    company_phone = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Company
        fields = [
            'name', 'description', 'company_username',
            'company_password', 'company_email', 'company_phone'
        ]

    def create(self, validated_data):
        username = validated_data.pop('company_username')
        password = validated_data.pop('company_password', 'changeme123')
        email = validated_data.pop('company_email', '')
        phone = validated_data.pop('company_phone', '')
        request = self.context.get('request')

        company_user = User.objects.create_user(
            username=username,
            password=password,
            email=email,
            phone=phone,
            role=User.Role.COMPANY
        )

        company = Company.objects.create(
            company_user=company_user,
            responsible_employee=request.user if request and request.user.is_employee else None,
            **validated_data
        )

        if request and request.user.is_employee:
            CompanyFolder.objects.get_or_create(employee=request.user)

        # Auto-create chat room for the new company
        ChatRoom.objects.get_or_create(company=company)

        return company


class CompanyUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ['name', 'description', 'notes', 'is_active', 'responsible_employee']


class CompanyFolderSerializer(serializers.ModelSerializer):
    employee_name = serializers.CharField(source='employee.full_name', read_only=True)
    companies = serializers.SerializerMethodField()

    class Meta:
        model = CompanyFolder
        fields = ['id', 'employee', 'employee_name', 'companies']

    def get_companies(self, obj):
        companies = Company.objects.filter(
            responsible_employee=obj.employee,
            is_active=True
        )
        return CompanyListSerializer(companies, many=True).data
