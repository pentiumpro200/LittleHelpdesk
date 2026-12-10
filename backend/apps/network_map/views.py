from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import NetworkTopology, NetworkNode, NetworkEdge
from .serializers import (
    NetworkTopologySerializer, NetworkTopologySaveSerializer,
    NetworkNodeSerializer, NetworkEdgeSerializer
)
from apps.accounts.models import User
from apps.companies.models import Company


class CanEditTopology(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_employee


class NetworkTopologyViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.action in ('save_data',):
            return NetworkTopologySaveSerializer
        return NetworkTopologySerializer

    def get_permissions(self):
        if self.action in ('save_data', 'create', 'update', 'partial_update',
                           'add_node', 'update_node', 'delete_node',
                           'add_edge', 'delete_edge'):
            return [CanEditTopology()]
        return super().get_permissions()

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.SUPERADMIN:
            return NetworkTopology.objects.all()
        if user.is_employee:
            return NetworkTopology.objects.filter(company__responsible_employee=user)
        # Company user
        return NetworkTopology.objects.filter(company__company_user=user)

    @action(detail=False, methods=['get', 'patch'])
    def by_company(self, request):
        """Get or create topology by company_id"""
        company_id = request.query_params.get('company_id')
        if not company_id:
            return Response({'error': 'company_id required'}, status=400)
        try:
            if request.user.role == User.Role.SUPERADMIN:
                company = Company.objects.get(id=company_id)
            elif request.user.is_employee:
                company = Company.objects.get(id=company_id, responsible_employee=request.user)
            else:
                company = Company.objects.get(id=company_id, company_user=request.user)
        except Company.DoesNotExist:
            return Response({'error': 'Company not found'}, status=404)

        topology, _ = NetworkTopology.objects.get_or_create(company=company)

        if request.method == 'PATCH' and request.user.is_employee:
            serializer = NetworkTopologySaveSerializer(topology, data=request.data, partial=True)
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(serializer.data)

        serializer = NetworkTopologySerializer(topology)
        return Response(serializer.data)

    @action(detail=True, methods=['patch'])
    def save_data(self, request, pk=None):
        """Save full topology JSON data"""
        topology = self.get_object()
        topology.data = request.data.get('data', {})
        topology.save()
        return Response(NetworkTopologySerializer(topology).data)

    @action(detail=True, methods=['post'])
    def add_node(self, request, pk=None):
        topology = self.get_object()
        node_data = {
            'label': request.data.get('label', 'New Node'),
            'node_type': request.data.get('node_type', 'server'),
            'ip_address': request.data.get('ip_address', ''),
            'position_x': request.data.get('position_x', 0),
            'position_y': request.data.get('position_y', 0),
            'notes': request.data.get('notes', ''),
            'properties': request.data.get('properties', {}),
        }
        node = NetworkNode.objects.create(topology=topology, **node_data)
        return Response(NetworkNodeSerializer(node).data, status=201)

    @action(detail=True, methods=['patch'])
    def update_node(self, request, pk=None):
        node_id = request.data.get('node_id')
        try:
            node = NetworkNode.objects.get(id=node_id, topology_id=pk)
        except NetworkNode.DoesNotExist:
            return Response({'error': 'Node not found'}, status=404)
        for field in ('label', 'node_type', 'ip_address', 'position_x', 'position_y', 'notes', 'properties'):
            if field in request.data:
                setattr(node, field, request.data[field])
        node.save()
        return Response(NetworkNodeSerializer(node).data)

    @action(detail=True, methods=['delete'])
    def delete_node(self, request, pk=None):
        node_id = request.query_params.get('node_id')
        NetworkNode.objects.filter(id=node_id, topology_id=pk).delete()
        return Response(status=204)

    @action(detail=True, methods=['post'])
    def add_edge(self, request, pk=None):
        topology = self.get_object()
        edge = NetworkEdge.objects.create(
            topology=topology,
            source_id=request.data['source'],
            target_id=request.data['target'],
            label=request.data.get('label', ''),
            edge_type=request.data.get('edge_type', ''),
        )
        return Response(NetworkEdgeSerializer(edge).data, status=201)

    @action(detail=True, methods=['delete'])
    def delete_edge(self, request, pk=None):
        edge_id = request.query_params.get('edge_id')
        NetworkEdge.objects.filter(id=edge_id, topology_id=pk).delete()
        return Response(status=204)
