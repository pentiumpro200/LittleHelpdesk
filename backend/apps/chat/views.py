from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import ChatRoom, ChatMessage
from .serializers import ChatRoomListSerializer, ChatRoomDetailSerializer, ChatMessageSerializer
from apps.accounts.models import User
from apps.companies.models import Company


class IsChatParticipant(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        user = request.user
        if user.is_employee:
            return obj.company.responsible_employee_id == user.id or user.role == User.Role.SUPERADMIN
        return obj.company.company_user_id == user.id


class ChatRoomViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.IsAuthenticated, IsChatParticipant]

    def get_serializer_class(self):
        if self.action in ('history',):
            return ChatRoomDetailSerializer
        return ChatRoomListSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.SUPERADMIN:
            return ChatRoom.objects.all()
        if user.is_employee:
            return ChatRoom.objects.filter(company__responsible_employee=user)
        # Company user
        return ChatRoom.objects.filter(company__company_user=user)

    @action(detail=False, methods=['get'])
    def my(self, request):
        """Get the chat room for the current company user"""
        user = request.user
        if not user.is_company:
            return Response({'error': 'Not a company user'}, status=403)
        company = Company.objects.filter(company_user=user).first()
        if not company:
            return Response({'error': 'Company not found'}, status=404)
        room, _ = ChatRoom.objects.get_or_create(company=company)
        serializer = ChatRoomDetailSerializer(room)
        return Response(serializer.data)

    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):
        room = self.get_object()
        serializer = ChatRoomDetailSerializer(room)
        return Response(serializer.data)

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        from apps.notifications.models import Notification
        room = self.get_object()
        ChatMessage.objects.filter(room=room, is_read=False).exclude(sender=request.user).update(is_read=True)
        # Also mark chat notifications as read
        Notification.objects.filter(
            user=request.user,
            type=Notification.Type.CHAT_MESSAGE,
            link=f'/chat/{room.id}',
            is_read=False,
        ).update(is_read=True)
        return Response({'message': 'Marked as read'})
