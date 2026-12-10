import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from apps.accounts.models import User


class ChatConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_id = self.scope['url_route']['kwargs']['room_id']
        self.room_group_name = f'chat_{self.room_id}'
        user = self.scope.get('user')

        if not user or not user.is_authenticated:
            await self.close()
            return

        # Check user has access to this room
        has_access = await self.check_access(user, self.room_id)
        if not has_access:
            await self.close()
            return

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

        # Send recent messages
        messages = await self.get_recent_messages(self.room_id)
        await self.send(text_data=json.dumps({
            'type': 'history',
            'messages': messages
        }))

    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        user = self.scope.get('user')
        body = data.get('message', '').strip()

        if not body:
            return

        message = await self.save_message(user, self.room_id, body)

        await self.channel_layer.group_send(self.room_group_name, {
            'type': 'chat_message',
            'message': message
        })

    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            'type': 'message',
            'message': event['message']
        }))

    @database_sync_to_async
    def check_access(self, user, room_id):
        from .models import ChatRoom
        try:
            room = ChatRoom.objects.select_related('company', 'company__responsible_employee', 'company__company_user').get(id=room_id)
        except ChatRoom.DoesNotExist:
            return False
        if user.role == User.Role.SUPERADMIN:
            return True
        if user.is_employee:
            return room.company.responsible_employee_id == user.id
        return room.company.company_user_id == user.id

    @database_sync_to_async
    def save_message(self, user, room_id, body):
        from .models import ChatRoom, ChatMessage
        from apps.notifications.models import Notification
        room = ChatRoom.objects.get(id=room_id)
        msg = ChatMessage.objects.create(room=room, sender=user, body=body)

        # Create notification for the other participant
        if user.role == 'company':
            # Notify the responsible employee (and superadmins)
            if room.company.responsible_employee:
                Notification.objects.create(
                    user=room.company.responsible_employee,
                    type=Notification.Type.CHAT_MESSAGE,
                    title=f'Новое сообщение от {room.company.name}',
                    body=body[:200],
                    link=f'/chat/{room.id}',
                    affected_company_name=room.company.name,
                    affected_employee_name=user.full_name,
                )
                # Superadmins also get notified
                from apps.accounts.models import User
                for admin in User.objects.filter(role=User.Role.SUPERADMIN):
                    if admin.id != room.company.responsible_employee_id:
                        Notification.objects.create(
                            user=admin,
                            type=Notification.Type.CHAT_MESSAGE,
                            title=f'Новое сообщение от {room.company.name}',
                            body=body[:200],
                            link=f'/chat/{room.id}',
                            affected_company_name=room.company.name,
                            affected_employee_name=user.full_name,
                        )
        else:
            # Notify the company user
            if room.company.company_user:
                Notification.objects.create(
                    user=room.company.company_user,
                    type=Notification.Type.CHAT_MESSAGE,
                    title='Новое сообщение в чате',
                    body=body[:200],
                    link=f'/chat/{room.id}',
                    affected_company_name=room.company.name,
                    affected_employee_name=user.full_name,
                )

        return {
            'id': msg.id,
            'room_id': room_id,
            'sender_id': user.id,
            'sender_name': user.full_name,
            'sender_role': user.role,
            'body': msg.body,
            'created_at': msg.created_at.isoformat(),
            'is_read': msg.is_read,
        }

    @database_sync_to_async
    def get_recent_messages(self, room_id, limit=50):
        from .models import ChatMessage
        msgs = ChatMessage.objects.filter(room_id=room_id).select_related('sender').order_by('created_at')[:limit]
        return [{
            'id': m.id,
            'room_id': room_id,
            'sender_id': m.sender_id,
            'sender_name': m.sender.full_name,
            'sender_role': m.sender.role,
            'body': m.body,
            'created_at': m.created_at.isoformat(),
            'is_read': m.is_read,
        } for m in msgs]
