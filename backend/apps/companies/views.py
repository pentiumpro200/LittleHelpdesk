from rest_framework import viewsets, permissions, status, mixins
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Company, CompanyFolder
from .serializers import (
    CompanyListSerializer, CompanyDetailSerializer,
    CompanyCreateSerializer, CompanyUpdateSerializer,
    CompanyFolderSerializer
)
from apps.accounts.models import User


class IsEmployee(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_employee


class CompanyViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.action == 'create':
            return CompanyCreateSerializer
        if self.action in ('update', 'partial_update'):
            return CompanyUpdateSerializer
        if self.action == 'retrieve':
            return CompanyDetailSerializer
        return CompanyListSerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [IsEmployee()]
        return super().get_permissions()

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.SUPERADMIN:
            return Company.objects.all()
        if user.is_employee:
            return Company.objects.filter(responsible_employee=user)
        # company user sees only their own company
        return Company.objects.filter(company_user=user)

    def perform_update(self, serializer):
        from apps.notifications.signals import notify_company_reassigned
        from apps.chat.models import ChatRoom
        old_employee = self.get_object().responsible_employee
        company = serializer.save()
        new_employee = company.responsible_employee
        if new_employee and new_employee != old_employee:
            CompanyFolder.objects.get_or_create(employee=new_employee)
            notify_company_reassigned(company, old_employee, new_employee, self.request.user)
        # Ensure chat room exists
        ChatRoom.objects.get_or_create(company=company)
        return company

    @action(detail=False, methods=['get'])
    def my(self, request):
        """Company user gets their own company"""
        if not request.user.is_company:
            return Response({'error': 'Not a company user'}, status=403)
        company = Company.objects.filter(company_user=request.user).first()
        if not company:
            return Response({'error': 'Company profile not found'}, status=404)
        serializer = CompanyDetailSerializer(company)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def sidebar(self, request):
        """Сайдбар для сотрудника: папки с компаниями, сгруппированные по ответственным"""
        if not request.user.is_employee:
            return Response({'error': 'Forbidden'}, status=403)
        if request.user.role == User.Role.SUPERADMIN:
            folders = CompanyFolder.objects.all()
        else:
            folders = CompanyFolder.objects.filter(employee=request.user)
        serializer = CompanyFolderSerializer(folders, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['patch'], permission_classes=[IsEmployee])
    def notes(self, request, pk=None):
        company = self.get_object()
        company.notes = request.data.get('notes', '')
        company.save()
        return Response(CompanyDetailSerializer(company).data)


class CompanyFolderViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsEmployee]
    serializer_class = CompanyFolderSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.SUPERADMIN:
            return CompanyFolder.objects.all()
        return CompanyFolder.objects.filter(employee=user)
