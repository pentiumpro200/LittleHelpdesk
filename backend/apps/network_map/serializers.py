from rest_framework import serializers
from .models import NetworkTopology, NetworkNode, NetworkEdge


class NetworkNodeSerializer(serializers.ModelSerializer):
    node_type_display = serializers.CharField(source='get_node_type_display', read_only=True)

    class Meta:
        model = NetworkNode
        fields = [
            'id', 'label', 'node_type', 'node_type_display',
            'ip_address', 'position_x', 'position_y',
            'notes', 'properties', 'created_at', 'updated_at'
        ]


class NetworkEdgeSerializer(serializers.ModelSerializer):
    source_label = serializers.CharField(source='source.label', read_only=True)
    target_label = serializers.CharField(source='target.label', read_only=True)

    class Meta:
        model = NetworkEdge
        fields = [
            'id', 'source', 'target', 'label', 'edge_type',
            'source_label', 'target_label'
        ]


class NetworkTopologySerializer(serializers.ModelSerializer):
    nodes = NetworkNodeSerializer(many=True, read_only=True)
    edges = NetworkEdgeSerializer(many=True, read_only=True)
    company_name = serializers.CharField(source='company.name', read_only=True)

    class Meta:
        model = NetworkTopology
        fields = ['id', 'company', 'company_name', 'data', 'nodes', 'edges', 'updated_at']


class NetworkTopologySaveSerializer(serializers.ModelSerializer):
    class Meta:
        model = NetworkTopology
        fields = ['data']
