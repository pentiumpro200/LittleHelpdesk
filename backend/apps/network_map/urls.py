from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import NetworkTopologyViewSet

router = DefaultRouter()
router.register('topologies', NetworkTopologyViewSet, basename='topology')

urlpatterns = [
    path('', include(router.urls)),
]
