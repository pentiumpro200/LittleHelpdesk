from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import CompanyViewSet, CompanyFolderViewSet

router = DefaultRouter()
router.register('', CompanyViewSet, basename='company')
router.register('folders', CompanyFolderViewSet, basename='folder')

urlpatterns = [
    path('', include(router.urls)),
]
