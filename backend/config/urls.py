from django.urls import path, include
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns = [
    path('api/auth/', include('apps.accounts.urls')),
    path('api/companies/', include('apps.companies.urls')),
    path('api/tickets/', include('apps.tickets.urls')),
    path('api/chat/', include('apps.chat.urls')),
    path('api/network/', include('apps.network_map.urls')),
    path('api/notifications/', include('apps.notifications.urls')),
    path('api/knowledge/', include('apps.knowledge.urls')),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
]
