from django.contrib.auth import get_user_model
from rest_framework import status, viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .models import User
from .serializers import (
    UserSerializer, UserCreateSerializer, ChangePasswordSerializer
)


class IsSuperadminOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == User.Role.SUPERADMIN


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.action == 'create':
            return UserCreateSerializer
        return UserSerializer

    def get_permissions(self):
        if self.action in ('create', 'update', 'partial_update', 'destroy'):
            return [permissions.IsAuthenticated(), IsSuperadminOnly()]
        return super().get_permissions()

    def perform_destroy(self, instance):
        if instance == self.request.user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('Cannot delete yourself')
        instance.delete()

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.SUPERADMIN:
            return User.objects.all()
        if user.is_employee:
            return User.objects.filter(
                role=User.Role.COMPANY
            ) | User.objects.filter(id=user.id)
        return User.objects.filter(id=user.id)

    @action(detail=False, methods=['get', 'patch'])
    def me(self, request):
        if request.method == 'PATCH':
            serializer = UserSerializer(request.user, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)
        serializer = UserSerializer(request.user)
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def change_password(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user
        if not user.check_password(serializer.data['old_password']):
            return Response({'error': 'Неверный старый пароль'}, status=400)
        user.set_password(serializer.data['new_password'])
        user.save()
        return Response({'message': 'Пароль изменён'})

    @action(detail=False, methods=['get'])
    def employees(self, request):
        if not request.user.is_employee:
            return Response(status=403)
        qs = User.objects.filter(role__in=[User.Role.EMPLOYEE, User.Role.SUPERADMIN])
        serializer = UserSerializer(qs, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def company_users(self, request):
        qs = self.get_queryset().filter(role=User.Role.COMPANY)
        serializer = UserSerializer(qs, many=True)
        return Response(serializer.data)


class LoginView(TokenObtainPairView):
    permission_classes = [permissions.AllowAny]


class LoginRefreshView(TokenRefreshView):
    permission_classes = [permissions.AllowAny]
